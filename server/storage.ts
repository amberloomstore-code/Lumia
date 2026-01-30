import {
  hoodieVariants,
  inventory,
  orders,
  orderItems,
  closers,
  orderClosers,
  leads,
  leadClosers,
  profiles,
  type HoodieVariant,
  type InsertHoodieVariant,
  type Inventory,
  type InsertInventory,
  type Order,
  type InsertOrder,
  type OrderItem,
  type InsertOrderItem,
  type Closer,
  type InsertCloser,
  type OrderCloser,
  type InsertOrderCloser,
  type Lead,
  type InsertLead,
  type LeadCloser,
  type InsertLeadCloser,
  type InventoryWithVariant,
  type OrderWithDetails,
  type LeadWithDetails,
  type Profile,
  SIZES,
  CLOSER_NAMES,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, sql, gte, desc, ilike, or } from "drizzle-orm";

export interface IStorage {
  // Hoodie Variants
  getHoodieVariants(): Promise<HoodieVariant[]>;
  getHoodieVariant(id: number): Promise<HoodieVariant | undefined>;
  createHoodieVariant(variant: InsertHoodieVariant): Promise<HoodieVariant>;

  // Inventory
  getInventory(): Promise<InventoryWithVariant[]>;
  getInventoryItem(variantId: number, size: string): Promise<Inventory | undefined>;
  createInventory(inv: InsertInventory): Promise<Inventory>;
  updateInventoryQuantity(id: number, quantity: number, userId?: string): Promise<InventoryWithVariant | undefined>;

  // Orders
  getOrders(): Promise<OrderWithDetails[]>;
  getOrder(id: number): Promise<OrderWithDetails | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  createOrderItem(item: InsertOrderItem): Promise<OrderItem>;

  // Closers
  getClosers(): Promise<Closer[]>;
  createCloser(closer: InsertCloser): Promise<Closer>;

  // Order Closers
  createOrderCloser(orderCloser: InsertOrderCloser): Promise<OrderCloser>;

  // Leads
  getLeads(): Promise<LeadWithDetails[]>;
  getLead(id: number): Promise<LeadWithDetails | undefined>;
  createLead(lead: InsertLead): Promise<Lead>;
  updateLead(id: number, lead: Partial<InsertLead>): Promise<Lead | undefined>;
  createLeadCloser(leadCloser: InsertLeadCloser): Promise<LeadCloser>;

  // Order with Transaction
  createOrderWithTransaction(data: {
    title: string;
    customerName: string;
    totalAmountQar: string;
    orderDate: Date;
    notes: string | null;
    manufacturerType: string;
    manufacturerName: string | null;
    manufacturerPricePerPiece: string | null;
    items: { hoodieVariantId: number; size: string; quantity: number; isEmbroidered: boolean }[];
    closerIds: number[];
    userId?: string;
  }): Promise<OrderWithDetails>;

  // Lead with Transaction
  createLeadWithTransaction(data: {
    customerName: string;
    contactInfo: string | null;
    estimatedQuantity: number | null;
    status: string;
    notes: string | null;
    followUpDate: Date;
    manufacturerType: string;
    manufacturerName: string | null;
    manufacturerPricePerPiece: string | null;
    closerIds: number[];
    userId?: string;
  }): Promise<LeadWithDetails>;

  updateLeadWithTransaction(id: number, data: {
    customerName?: string;
    contactInfo?: string | null;
    estimatedQuantity?: number | null;
    status?: string;
    notes?: string | null;
    followUpDate?: Date;
    manufacturerType?: string;
    manufacturerName?: string | null;
    manufacturerPricePerPiece?: string | null;
    closerIds?: number[];
    userId?: string;
  }): Promise<LeadWithDetails>;

  // Dashboard
  getDashboardMetrics(): Promise<{
    totalStock: number;
    embroideredStock: number;
    nonEmbroideredStock: number;
    orders30Days: number;
    orders6Months: number;
    orders12Months: number;
    revenue30Days: number;
    revenue6Months: number;
    revenue12Months: number;
    inventoryByVariant: {
      variantId: number;
      variantName: string;
      color: string;
      sizeBreakdown: Record<string, number>;
      total: number;
    }[];
    closerStats: {
      closerId: number;
      closerName: string;
      totalRevenue: number;
      totalHoodies: number;
      orderCount: number;
    }[];
    leadStats: {
      total: number;
      talking: number;
      purchaseOrder: number;
      fulfilling: number;
    };
  }>;

  // Seed
  seedData(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // Hoodie Variants
  async getHoodieVariants(): Promise<HoodieVariant[]> {
    return db.select().from(hoodieVariants);
  }

  async getHoodieVariant(id: number): Promise<HoodieVariant | undefined> {
    const [variant] = await db.select().from(hoodieVariants).where(eq(hoodieVariants.id, id));
    return variant;
  }

  async createHoodieVariant(variant: InsertHoodieVariant): Promise<HoodieVariant> {
    const [created] = await db.insert(hoodieVariants).values(variant).returning();
    return created;
  }

  // Inventory
  async getInventory(): Promise<InventoryWithVariant[]> {
    const results = await db
      .select()
      .from(inventory)
      .innerJoin(hoodieVariants, eq(inventory.hoodieVariantId, hoodieVariants.id));

    return results.map((r) => ({
      ...r.inventory,
      hoodieVariant: r.hoodie_variants,
    }));
  }

  async getInventoryItem(variantId: number, size: string): Promise<Inventory | undefined> {
    const [item] = await db
      .select()
      .from(inventory)
      .where(and(eq(inventory.hoodieVariantId, variantId), eq(inventory.size, size)));
    return item;
  }

  async createInventory(inv: InsertInventory): Promise<Inventory> {
    const [created] = await db.insert(inventory).values(inv).returning();
    return created;
  }

  async updateInventoryQuantity(id: number, quantity: number, userId?: string): Promise<InventoryWithVariant | undefined> {
    const [updated] = await db
      .update(inventory)
      .set({
        quantityInStock: quantity,
        lastEditedByUserId: userId || null,
      })
      .where(eq(inventory.id, id))
      .returning();

    if (!updated) return undefined;

    // Fetch the full inventory item with variant and editor info
    const [result] = await db
      .select()
      .from(inventory)
      .innerJoin(hoodieVariants, eq(inventory.hoodieVariantId, hoodieVariants.id))
      .leftJoin(profiles, eq(inventory.lastEditedByUserId, profiles.id))
      .where(eq(inventory.id, id));

    return {
      ...result.inventory,
      hoodieVariant: result.hoodie_variants,
      lastEditedBy: result.profiles || null,
    };
  }

  // Orders
  async getOrders(): Promise<OrderWithDetails[]> {
    const allOrders = await db.select().from(orders).orderBy(desc(orders.orderDate));

    const ordersWithDetails: OrderWithDetails[] = [];

    for (const order of allOrders) {
      const items = await db
        .select()
        .from(orderItems)
        .innerJoin(hoodieVariants, eq(orderItems.hoodieVariantId, hoodieVariants.id))
        .where(eq(orderItems.orderId, order.id));

      const closerLinks = await db
        .select()
        .from(orderClosers)
        .innerJoin(closers, eq(orderClosers.closerId, closers.id))
        .where(eq(orderClosers.orderId, order.id));

      ordersWithDetails.push({
        ...order,
        orderItems: items.map((i) => ({
          ...i.order_items,
          hoodieVariant: i.hoodie_variants,
        })),
        orderClosers: closerLinks.map((c) => ({
          ...c.order_closers,
          closer: c.closers,
        })),
      });
    }

    return ordersWithDetails;
  }

  async getOrder(id: number): Promise<OrderWithDetails | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    if (!order) return undefined;

    const items = await db
      .select()
      .from(orderItems)
      .innerJoin(hoodieVariants, eq(orderItems.hoodieVariantId, hoodieVariants.id))
      .where(eq(orderItems.orderId, order.id));

    const closerLinks = await db
      .select()
      .from(orderClosers)
      .innerJoin(closers, eq(orderClosers.closerId, closers.id))
      .where(eq(orderClosers.orderId, order.id));

    return {
      ...order,
      orderItems: items.map((i) => ({
        ...i.order_items,
        hoodieVariant: i.hoodie_variants,
      })),
      orderClosers: closerLinks.map((c) => ({
        ...c.order_closers,
        closer: c.closers,
      })),
    };
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [created] = await db.insert(orders).values(order).returning();
    return created;
  }

  async createOrderItem(item: InsertOrderItem): Promise<OrderItem> {
    const [created] = await db.insert(orderItems).values(item).returning();
    return created;
  }

  // Closers
  async getClosers(): Promise<Closer[]> {
    return db.select().from(closers);
  }

  async createCloser(closer: InsertCloser): Promise<Closer> {
    const [created] = await db.insert(closers).values(closer).returning();
    return created;
  }

  // Order Closers
  async createOrderCloser(orderCloser: InsertOrderCloser): Promise<OrderCloser> {
    const [created] = await db.insert(orderClosers).values(orderCloser).returning();
    return created;
  }

  // Leads
  async getLeads(): Promise<LeadWithDetails[]> {
    const allLeads = await db.select().from(leads).orderBy(desc(leads.createdAt));

    const leadsWithDetails: LeadWithDetails[] = [];

    for (const lead of allLeads) {
      const closerLinks = await db
        .select()
        .from(leadClosers)
        .innerJoin(closers, eq(leadClosers.closerId, closers.id))
        .where(eq(leadClosers.leadId, lead.id));

      leadsWithDetails.push({
        ...lead,
        leadClosers: closerLinks.map((c) => ({
          ...c.lead_closers,
          closer: c.closers,
        })),
      });
    }

    return leadsWithDetails;
  }

  async getLead(id: number): Promise<LeadWithDetails | undefined> {
    const [lead] = await db.select().from(leads).where(eq(leads.id, id));
    if (!lead) return undefined;

    const closerLinks = await db
      .select()
      .from(leadClosers)
      .innerJoin(closers, eq(leadClosers.closerId, closers.id))
      .where(eq(leadClosers.leadId, lead.id));

    return {
      ...lead,
      leadClosers: closerLinks.map((c) => ({
        ...c.lead_closers,
        closer: c.closers,
      })),
    };
  }

  async createLead(lead: InsertLead): Promise<Lead> {
    const [created] = await db.insert(leads).values(lead).returning();
    return created;
  }

  async updateLead(id: number, lead: Partial<InsertLead>): Promise<Lead | undefined> {
    const [updated] = await db.update(leads).set(lead).where(eq(leads.id, id)).returning();
    return updated;
  }

  async createLeadCloser(leadCloser: InsertLeadCloser): Promise<LeadCloser> {
    const [created] = await db.insert(leadClosers).values(leadCloser).returning();
    return created;
  }

  // Order with Transaction
  async createOrderWithTransaction(data: {
    title: string;
    customerName: string;
    totalAmountQar: string;
    orderDate: Date;
    notes: string | null;
    manufacturerType: string;
    manufacturerName: string | null;
    manufacturerPricePerPiece: string | null;
    items: { hoodieVariantId?: number; customVariantName?: string; size: string; quantity: number; isEmbroidered?: boolean }[];
    closerIds: number[];
    userId?: string;
  }): Promise<OrderWithDetails> {
    return await db.transaction(async (tx) => {
      const [order] = await tx.insert(orders).values({
        title: data.title,
        customerName: data.customerName,
        totalAmountQar: data.totalAmountQar,
        orderDate: data.orderDate,
        notes: data.notes,
        manufacturerType: data.manufacturerType as any,
        manufacturerName: data.manufacturerName,
        manufacturerPricePerPiece: data.manufacturerPricePerPiece,
        lastEditedByUserId: data.userId || null,
      }).returning();

      // Only update inventory for in-house orders
      if (data.manufacturerType === "in_house") {
        // Aggregate items by variant+size for inventory updates using nested Map
        const aggregatedInventory = new Map<number, Map<string, number>>();
        for (const item of data.items) {
          if (!item.hoodieVariantId) continue; // Skip if no variant ID
          if (!aggregatedInventory.has(item.hoodieVariantId)) {
            aggregatedInventory.set(item.hoodieVariantId, new Map());
          }
          const sizeMap = aggregatedInventory.get(item.hoodieVariantId)!;
          sizeMap.set(item.size, (sizeMap.get(item.size) || 0) + item.quantity);
        }

        // Update inventory for each aggregated variant+size
        for (const [variantId, sizeMap] of aggregatedInventory) {
          for (const [size, totalQuantity] of sizeMap) {
            const [invItem] = await tx
              .select()
              .from(inventory)
              .where(and(
                eq(inventory.hoodieVariantId, variantId),
                eq(inventory.size, size)
              ));

            if (invItem) {
              await tx
                .update(inventory)
                .set({ quantityInStock: invItem.quantityInStock - totalQuantity })
                .where(eq(inventory.id, invItem.id));
            }
          }
        }
      }

      // Create order items (with variant ID for in-house, custom name for outside)
      for (const item of data.items) {
        await tx.insert(orderItems).values({
          orderId: order.id,
          hoodieVariantId: item.hoodieVariantId || null,
          size: item.size,
          quantity: item.quantity,
          isEmbroidered: item.isEmbroidered || false,
        });
      }

      // Create order closers
      for (const closerId of data.closerIds) {
        await tx.insert(orderClosers).values({
          orderId: order.id,
          closerId,
        });
      }

      // Fetch complete order
      const items = await tx
        .select()
        .from(orderItems)
        .leftJoin(hoodieVariants, eq(orderItems.hoodieVariantId, hoodieVariants.id))
        .where(eq(orderItems.orderId, order.id));

      const closerLinks = await tx
        .select()
        .from(orderClosers)
        .innerJoin(closers, eq(orderClosers.closerId, closers.id))
        .where(eq(orderClosers.orderId, order.id));

      return {
        ...order,
        orderItems: items.map((i) => ({
          ...i.order_items,
          hoodieVariant: i.hoodie_variants || null,
        })),
        orderClosers: closerLinks.map((c) => ({
          ...c.order_closers,
          closer: c.closers,
        })),
      };
    });
  }

  // Lead with Transaction
  async createLeadWithTransaction(data: {
    customerName: string;
    contactInfo: string | null;
    estimatedQuantity: number | null;
    status: string;
    notes: string | null;
    followUpDate: Date;
    manufacturerType: string;
    manufacturerName: string | null;
    manufacturerPricePerPiece: string | null;
    closerIds: number[];
    userId?: string;
  }): Promise<LeadWithDetails> {
    return await db.transaction(async (tx) => {
      const [lead] = await tx.insert(leads).values({
        customerName: data.customerName,
        contactInfo: data.contactInfo,
        estimatedQuantity: data.estimatedQuantity,
        status: data.status as any,
        notes: data.notes,
        followUpDate: data.followUpDate,
        manufacturerType: data.manufacturerType as any,
        manufacturerName: data.manufacturerName,
        manufacturerPricePerPiece: data.manufacturerPricePerPiece,
        lastEditedByUserId: data.userId || null,
      }).returning();

      for (const closerId of data.closerIds) {
        await tx.insert(leadClosers).values({
          leadId: lead.id,
          closerId,
        });
      }

      const closerLinks = await tx
        .select()
        .from(leadClosers)
        .innerJoin(closers, eq(leadClosers.closerId, closers.id))
        .where(eq(leadClosers.leadId, lead.id));

      return {
        ...lead,
        leadClosers: closerLinks.map((c) => ({
          ...c.lead_closers,
          closer: c.closers,
        })),
      };
    });
  }

  async updateLeadWithTransaction(id: number, data: {
    customerName?: string;
    contactInfo?: string | null;
    estimatedQuantity?: number | null;
    status?: string;
    notes?: string | null;
    followUpDate?: Date;
    manufacturerType?: string;
    manufacturerName?: string | null;
    manufacturerPricePerPiece?: string | null;
    closerIds?: number[];
    userId?: string;
  }): Promise<LeadWithDetails> {
    return await db.transaction(async (tx) => {
      const updateData: any = {};
      if (data.customerName !== undefined) updateData.customerName = data.customerName;
      if (data.contactInfo !== undefined) updateData.contactInfo = data.contactInfo;
      if (data.estimatedQuantity !== undefined) updateData.estimatedQuantity = data.estimatedQuantity;
      if (data.status !== undefined) updateData.status = data.status;
      if (data.notes !== undefined) updateData.notes = data.notes;
      if (data.followUpDate !== undefined) updateData.followUpDate = data.followUpDate;
      if (data.manufacturerType !== undefined) updateData.manufacturerType = data.manufacturerType;
      if (data.manufacturerName !== undefined) updateData.manufacturerName = data.manufacturerName;
      if (data.manufacturerPricePerPiece !== undefined) updateData.manufacturerPricePerPiece = data.manufacturerPricePerPiece;
      if (data.userId !== undefined) updateData.lastEditedByUserId = data.userId;

      const [lead] = await tx.update(leads).set(updateData).where(eq(leads.id, id)).returning();

      if (data.closerIds !== undefined) {
        await tx.delete(leadClosers).where(eq(leadClosers.leadId, id));
        for (const closerId of data.closerIds) {
          await tx.insert(leadClosers).values({
            leadId: id,
            closerId,
          });
        }
      }

      const closerLinks = await tx
        .select()
        .from(leadClosers)
        .innerJoin(closers, eq(leadClosers.closerId, closers.id))
        .where(eq(leadClosers.leadId, lead.id));

      return {
        ...lead,
        leadClosers: closerLinks.map((c) => ({
          ...c.lead_closers,
          closer: c.closers,
        })),
      };
    });
  }

  // Dashboard
  async getDashboardMetrics() {
    const inv = await this.getInventory();
    const allOrders = await this.getOrders();
    const allClosers = await this.getClosers();
    const allLeads = await this.getLeads();

    // Calculate stock totals
    let totalStock = 0;
    let embroideredStock = 0;
    let nonEmbroideredStock = 0;

    for (const item of inv) {
      totalStock += item.quantityInStock;
      if (item.hoodieVariant.isEmbroidered) {
        embroideredStock += item.quantityInStock;
      } else {
        nonEmbroideredStock += item.quantityInStock;
      }
    }

    // Calculate order/revenue stats by time period
    const now = new Date();
    const days30Ago = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const months6Ago = new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
    const months12Ago = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

    let orders30Days = 0,
      orders6Months = 0,
      orders12Months = 0;
    let revenue30Days = 0,
      revenue6Months = 0,
      revenue12Months = 0;

    for (const order of allOrders) {
      const orderDate = new Date(order.orderDate);
      const amount = parseFloat(order.totalAmountQar);

      if (orderDate >= days30Ago) {
        orders30Days++;
        revenue30Days += amount;
      }
      if (orderDate >= months6Ago) {
        orders6Months++;
        revenue6Months += amount;
      }
      if (orderDate >= months12Ago) {
        orders12Months++;
        revenue12Months += amount;
      }
    }

    // Inventory by variant
    const variants = await this.getHoodieVariants();
    const inventoryByVariant = variants.map((variant) => {
      const variantInventory = inv.filter((i) => i.hoodieVariantId === variant.id);
      const sizeBreakdown: Record<string, number> = {};
      let total = 0;

      for (const size of SIZES) {
        const item = variantInventory.find((i) => i.size === size);
        sizeBreakdown[size] = item?.quantityInStock || 0;
        total += sizeBreakdown[size];
      }

      return {
        variantId: variant.id,
        variantName: variant.name,
        color: variant.color,
        sizeBreakdown,
        total,
      };
    });

    // Closer stats - distribute hoodies equally among closers
    const closerStats = allClosers.map((closer) => {
      let totalRevenue = 0;
      let totalHoodies = 0;
      let orderCount = 0;

      for (const order of allOrders) {
        const isCloserOnOrder = order.orderClosers.some((oc) => oc.closerId === closer.id);
        if (isCloserOnOrder) {
          orderCount++;
          const closerCount = order.orderClosers.length;
          // Distribute revenue and hoodies equally among closers
          totalRevenue += parseFloat(order.totalAmountQar) / closerCount;
          for (const item of order.orderItems) {
            totalHoodies += item.quantity / closerCount;
          }
        }
      }

      return {
        closerId: closer.id,
        closerName: closer.name,
        totalRevenue: Math.round(totalRevenue),
        totalHoodies: Math.round(totalHoodies),
        orderCount,
      };
    });

    // Lead stats (simplified 3-step pipeline)
    const leadStats = {
      total: allLeads.length,
      talking: allLeads.filter((l) => l.status === "talking").length,
      purchaseOrder: allLeads.filter((l) => l.status === "purchase_order").length,
      fulfilling: allLeads.filter((l) => l.status === "fulfilling").length,
    };

    return {
      totalStock,
      embroideredStock,
      nonEmbroideredStock,
      orders30Days,
      orders6Months,
      orders12Months,
      revenue30Days,
      revenue6Months,
      revenue12Months,
      inventoryByVariant,
      closerStats,
      leadStats,
    };
  }

  // Seed Data
  async seedData(): Promise<void> {
    // Check if already seeded
    const existingVariants = await this.getHoodieVariants();
    if (existingVariants.length > 0) return;

    // Create hoodie variants
    const variantsData: InsertHoodieVariant[] = [
      { name: "Black Noir", color: "#1a1a1a", isEmbroidered: false, basePrice: "250.00" },
      { name: "Alabaster White", color: "#f5f5f0", isEmbroidered: false, basePrice: "250.00" },
      { name: "Maroon", color: "#800020", isEmbroidered: true, basePrice: "300.00" },
      { name: "Navy Blue", color: "#000080", isEmbroidered: true, basePrice: "300.00" },
    ];

    const createdVariants: HoodieVariant[] = [];
    for (const v of variantsData) {
      const created = await this.createHoodieVariant(v);
      createdVariants.push(created);
    }

    // Create inventory for each variant and size
    for (const variant of createdVariants) {
      for (const size of SIZES) {
        const quantity = Math.floor(Math.random() * 15) + 5;
        await this.createInventory({
          hoodieVariantId: variant.id,
          size,
          quantityInStock: quantity,
        });
      }
    }

    // Create closers
    const createdClosers: Closer[] = [];
    for (const name of CLOSER_NAMES) {
      const closer = await this.createCloser({ name });
      createdClosers.push(closer);
    }

    // Create sample orders
    const sampleOrders = [
      {
        title: "Wholesale Order #1",
        customerName: "Ahmed Al-Thani",
        totalAmountQar: "2500.00",
        notes: "Bulk order for boutique",
        manufacturerType: "in_house",
        items: [
          { variantIndex: 0, size: "M" as const, quantity: 3, isEmbroidered: false },
          { variantIndex: 1, size: "L" as const, quantity: 2, isEmbroidered: false },
        ],
        closerIndices: [0, 1],
        daysAgo: 5,
      },
      {
        title: "Custom Order #2",
        customerName: "Fatima Hassan",
        totalAmountQar: "900.00",
        notes: "With custom embroidery",
        manufacturerType: "in_house",
        items: [
          { variantIndex: 2, size: "XL" as const, quantity: 2, isEmbroidered: true },
          { variantIndex: 3, size: "M" as const, quantity: 1, isEmbroidered: true },
        ],
        closerIndices: [2],
        daysAgo: 15,
      },
      {
        title: "Retail Order #3",
        customerName: "Mohammed Rashid",
        totalAmountQar: "500.00",
        notes: null,
        manufacturerType: "in_house",
        items: [
          { variantIndex: 0, size: "S" as const, quantity: 2, isEmbroidered: false },
        ],
        closerIndices: [3],
        daysAgo: 45,
      },
    ];

    for (const orderData of sampleOrders) {
      const orderDate = new Date();
      orderDate.setDate(orderDate.getDate() - orderData.daysAgo);

      const order = await this.createOrder({
        title: orderData.title,
        customerName: orderData.customerName,
        totalAmountQar: orderData.totalAmountQar,
        orderDate,
        notes: orderData.notes,
        manufacturerType: orderData.manufacturerType as any,
        manufacturerName: null,
        manufacturerPricePerPiece: null,
      });

      for (const item of orderData.items) {
        const variant = createdVariants[item.variantIndex];
        await this.createOrderItem({
          orderId: order.id,
          hoodieVariantId: variant.id,
          size: item.size,
          quantity: item.quantity,
          isEmbroidered: item.isEmbroidered,
        });

        const invItem = await this.getInventoryItem(variant.id, item.size);
        if (invItem) {
          await this.updateInventoryQuantity(
            invItem.id,
            Math.max(0, invItem.quantityInStock - item.quantity)
          );
        }
      }

      for (const closerIndex of orderData.closerIndices) {
        await this.createOrderCloser({
          orderId: order.id,
          closerId: createdClosers[closerIndex].id,
        });
      }
    }
  }
}

export const storage = new DatabaseStorage();
