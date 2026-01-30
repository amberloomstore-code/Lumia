import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { createOrderFormSchema, createLeadFormSchema, SIZES } from "@shared/schema";
import { z } from "zod";
import { requireAuth } from "./auth";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Seed data on startup (disabled - already seeded via migrations)
  // await storage.seedData();

  // Apply auth middleware to all API routes
  app.use("/api", requireAuth);

  // Dashboard metrics
  app.get("/api/dashboard", async (req, res) => {
    try {
      const metrics = await storage.getDashboardMetrics();
      res.json(metrics);
    } catch (error) {
      console.error("Error fetching dashboard metrics:", error);
      res.status(500).json({ message: "Failed to fetch dashboard metrics" });
    }
  });

  // Hoodie Variants
  app.get("/api/hoodie-variants", async (req, res) => {
    try {
      const variants = await storage.getHoodieVariants();
      res.json(variants);
    } catch (error) {
      console.error("Error fetching variants:", error);
      res.status(500).json({ message: "Failed to fetch hoodie variants" });
    }
  });

  // Inventory
  app.get("/api/inventory", async (req, res) => {
    try {
      const inventory = await storage.getInventory();
      res.json(inventory);
    } catch (error) {
      console.error("Error fetching inventory:", error);
      res.status(500).json({ message: "Failed to fetch inventory" });
    }
  });

  app.patch("/api/inventory/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      const { quantityInStock } = req.body;

      if (typeof quantityInStock !== "number" || quantityInStock < 0) {
        return res.status(400).json({ message: "Invalid quantity" });
      }

      const updated = await storage.updateInventoryQuantity(id, quantityInStock, req.user?.id);
      if (!updated) {
        return res.status(404).json({ message: "Inventory item not found" });
      }

      res.json(updated);
    } catch (error) {
      console.error("Error updating inventory:", error);
      res.status(500).json({ message: "Failed to update inventory" });
    }
  });

  // Closers
  app.get("/api/closers", async (req, res) => {
    try {
      const closers = await storage.getClosers();
      res.json(closers);
    } catch (error) {
      console.error("Error fetching closers:", error);
      res.status(500).json({ message: "Failed to fetch closers" });
    }
  });

  // Orders
  app.get("/api/orders", async (req, res) => {
    try {
      const orders = await storage.getOrders();
      res.json(orders);
    } catch (error) {
      console.error("Error fetching orders:", error);
      res.status(500).json({ message: "Failed to fetch orders" });
    }
  });

  app.post("/api/orders", async (req, res) => {
    try {
      const parseResult = createOrderFormSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          message: "Invalid order data",
          errors: parseResult.error.flatten(),
        });
      }

      const data = parseResult.data;

      // Only validate stock for in-house orders
      if (data.manufacturerType === "in_house") {
        // Aggregate items by (variantId, size) to handle duplicate entries
        const aggregatedItems = new Map<number, Map<string, {
          hoodieVariantId: number;
          size: string;
          quantity: number;
        }>>();

        for (const item of data.items) {
          if (!item.hoodieVariantId) continue; // Skip if no variant ID (shouldn't happen for in-house)

          if (!aggregatedItems.has(item.hoodieVariantId)) {
            aggregatedItems.set(item.hoodieVariantId, new Map());
          }
          const variantMap = aggregatedItems.get(item.hoodieVariantId)!;
          const existing = variantMap.get(item.size);
          if (existing) {
            existing.quantity += item.quantity;
          } else {
            variantMap.set(item.size, {
              hoodieVariantId: item.hoodieVariantId,
              size: item.size,
              quantity: item.quantity
            });
          }
        }

        // Validate stock availability against aggregated totals
        const stockErrors: string[] = [];
        for (const [variantId, sizeMap] of aggregatedItems) {
          for (const [size, item] of sizeMap) {
            const inventoryItem = await storage.getInventoryItem(
              item.hoodieVariantId,
              item.size
            );
            const available = inventoryItem?.quantityInStock || 0;

            if (item.quantity > available) {
              const variant = await storage.getHoodieVariant(item.hoodieVariantId);
              stockErrors.push(
                `Not enough stock for ${variant?.name || "Unknown"}, size ${item.size}. Available: ${available}, requested: ${item.quantity}`
              );
            }
          }
        }

        if (stockErrors.length > 0) {
          return res.status(400).json({
            message: stockErrors.join("; "),
          });
        }
      }

      // Create order with transaction
      const result = await storage.createOrderWithTransaction({
        title: data.title,
        customerName: data.customerName,
        totalAmountQar: data.totalAmountQar,
        orderDate: new Date(data.orderDate),
        notes: data.notes || null,
        manufacturerType: data.manufacturerType,
        manufacturerName: data.manufacturerName || null,
        manufacturerPricePerPiece: data.manufacturerPricePerPiece || null,
        items: data.items,
        closerIds: data.closerIds,
        userId: req.user?.id,
      });

      res.status(201).json(result);
    } catch (error) {
      console.error("Error creating order:", error);
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  // Leads
  app.get("/api/leads", async (req, res) => {
    try {
      const leads = await storage.getLeads();
      res.json(leads);
    } catch (error) {
      console.error("Error fetching leads:", error);
      res.status(500).json({ message: "Failed to fetch leads" });
    }
  });

  app.post("/api/leads", async (req, res) => {
    try {
      const parseResult = createLeadFormSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          message: "Invalid lead data",
          errors: parseResult.error.flatten(),
        });
      }

      const data = parseResult.data;

      const result = await storage.createLeadWithTransaction({
        customerName: data.customerName,
        contactInfo: data.contactInfo || null,
        estimatedQuantity: data.estimatedQuantity || null,
        status: data.status,
        notes: data.notes || null,
        followUpDate: new Date(data.followUpDate),
        manufacturerType: data.manufacturerType,
        manufacturerName: data.manufacturerName || null,
        manufacturerPricePerPiece: data.manufacturerPricePerPiece || null,
        closerIds: data.closerIds,
        userId: req.user?.id,
      });

      res.status(201).json(result);
    } catch (error) {
      console.error("Error creating lead:", error);
      res.status(500).json({ message: "Failed to create lead" });
    }
  });

  // Partial update schema for leads
  const updateLeadSchema = z.object({
    customerName: z.string().min(1).optional(),
    contactInfo: z.string().optional().nullable(),
    estimatedQuantity: z.number().min(1).optional().nullable(),
    status: z.enum(["talking", "purchase_order", "fulfilling"]).optional(),
    notes: z.string().optional().nullable(),
    followUpDate: z.string().optional(),
    manufacturerType: z.enum(["in_house", "outside"]).optional(),
    manufacturerName: z.string().optional().nullable(),
    manufacturerPricePerPiece: z.string().optional().nullable(),
    closerIds: z.array(z.number()).optional(),
  });

  app.patch("/api/leads/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);

      const parseResult = updateLeadSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({
          message: "Invalid lead data",
          errors: parseResult.error.flatten(),
        });
      }

      const data = parseResult.data;

      const result = await storage.updateLeadWithTransaction(id, {
        customerName: data.customerName,
        contactInfo: data.contactInfo,
        estimatedQuantity: data.estimatedQuantity,
        status: data.status,
        notes: data.notes,
        followUpDate: data.followUpDate ? new Date(data.followUpDate) : undefined,
        manufacturerType: data.manufacturerType,
        manufacturerName: data.manufacturerName,
        manufacturerPricePerPiece: data.manufacturerPricePerPiece,
        closerIds: data.closerIds,
        userId: req.user?.id,
      });

      res.json(result);
    } catch (error) {
      console.error("Error updating lead:", error);
      res.status(500).json({ message: "Failed to update lead" });
    }
  });

  return httpServer;
}
