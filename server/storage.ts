import {
  hoodieVariants,
  inventory,
  orders,
  orderItems,
  closers,
  orderClosers,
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
  type InventoryWithVariant,
  type OrderWithDetails,
  SIZES,
  CLOSER_NAMES,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, sql, gte, desc } from "drizzle-orm";

export interface IStorage {
  // Hoodie Variants
  getHoodieVariants(): Promise<HoodieVariant[]>;
  getHoodieVariant(id: number): Promise<HoodieVariant | undefined>;
  createHoodieVariant(variant: InsertHoodieVariant): Promise<HoodieVariant>;

  // Inventory
  getInventory(): Promise<InventoryWithVariant[]>;
  getInventoryItem(variantId: number, size: string): Promise<Inventory | undefined>;
  createInventory(inv: InsertInventory): Promise<Inventory>;
  updateInventoryQuantity(id: number, quantity: number): Promise<Inventory | undefined>;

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

  // Order with Transaction
  createOrderWithTransaction(data: {
    title: string;
    totalAmountQar: string;
    orderDate: Date;
    notes: string | null;
    items: { hoodieVariantId: number; size: string; quantity: number; isEmbroidered: boolean }[];
    closerIds: number[];
  }): Promise<OrderWithDetails>;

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

  async updateInventoryQuantity(id: number, quantity: number): Promise<Inventory | undefined> {
    const [updated] = await db
      .update(inventory)
      .set({ quantityInStock: quantity })
      .where(eq(inventory.id, id))
      .returning();
    return updated;
  }

  // Orders
  async getOrders(): Promise<OrderWithDetails[]> {
    const allOrders = await db.select().from(orders).orderBy(desc(orders.orderDate));

    const result: OrderWithDetails[] = [];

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

      result.push({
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

    return result;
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

  // Order with Transaction - ensures atomic order creation with inventory updates
  async createOrderWithTransaction(data: {
    title: string;
    totalAmountQar: string;
    orderDate: Date;
    notes: string | null;
    items: { hoodieVariantId: number; size: string; quantity: number; isEmbroidered: boolean }[];
    closerIds: number[];
  }): Promise<OrderWithDetails> {
    return await db.transaction(async (tx) => {
      // Create order
      const [order] = await tx.insert(orders).values({
        title: data.title,
        totalAmountQar: data.totalAmountQar,
        orderDate: data.orderDate,
        notes: data.notes,
      }).returning();

      // Aggregate items by variant+size for inventory updates using nested Map
      const aggregatedInventory = new Map<number, Map<string, number>>();
      for (const item of data.items) {
        if (!aggregatedInventory.has(item.hoodieVariantId)) {
          aggregatedInventory.set(item.hoodieVariantId, new Map());
        }
        const sizeMap = aggregatedInventory.get(item.hoodieVariantId)!;
        sizeMap.set(item.size, (sizeMap.get(item.size) || 0) + item.quantity);
      }

      // Create order items
      for (const item of data.items) {
        await tx.insert(orderItems).values({
          orderId: order.id,
          hoodieVariantId: item.hoodieVariantId,
          size: item.size,
          quantity: item.quantity,
          isEmbroidered: item.isEmbroidered,
        });
      }

      // Update inventory for each aggregated variant+size using nested Map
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
        .innerJoin(hoodieVariants, eq(orderItems.hoodieVariantId, hoodieVariants.id))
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
          hoodieVariant: i.hoodie_variants,
        })),
        orderClosers: closerLinks.map((c) => ({
          ...c.order_closers,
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

    // Closer stats
    const closerStats = allClosers.map((closer) => {
      let totalRevenue = 0;
      let totalHoodies = 0;
      let orderCount = 0;

      for (const order of allOrders) {
        const isCloserOnOrder = order.orderClosers.some((oc) => oc.closerId === closer.id);
        if (isCloserOnOrder) {
          orderCount++;
          totalRevenue += parseFloat(order.totalAmountQar);
          for (const item of order.orderItems) {
            totalHoodies += item.quantity;
          }
        }
      }

      return {
        closerId: closer.id,
        closerName: closer.name,
        totalRevenue,
        totalHoodies,
        orderCount,
      };
    });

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
        const quantity = Math.floor(Math.random() * 15) + 5; // 5-20 pieces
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
        totalAmountQar: "2500.00",
        notes: "Bulk order for boutique",
        items: [
          { variantIndex: 0, size: "M" as const, quantity: 3, isEmbroidered: false },
          { variantIndex: 1, size: "L" as const, quantity: 2, isEmbroidered: false },
        ],
        closerIndices: [0, 1],
        daysAgo: 5,
      },
      {
        title: "Custom Order #2",
        totalAmountQar: "900.00",
        notes: "With custom embroidery",
        items: [
          { variantIndex: 2, size: "XL" as const, quantity: 2, isEmbroidered: true },
          { variantIndex: 3, size: "M" as const, quantity: 1, isEmbroidered: true },
        ],
        closerIndices: [2],
        daysAgo: 15,
      },
      {
        title: "Retail Order #3",
        totalAmountQar: "500.00",
        notes: null,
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
        totalAmountQar: orderData.totalAmountQar,
        orderDate,
        notes: orderData.notes,
      });

      // Create order items and update inventory
      for (const item of orderData.items) {
        const variant = createdVariants[item.variantIndex];
        await this.createOrderItem({
          orderId: order.id,
          hoodieVariantId: variant.id,
          size: item.size,
          quantity: item.quantity,
          isEmbroidered: item.isEmbroidered,
        });

        // Update inventory
        const invItem = await this.getInventoryItem(variant.id, item.size);
        if (invItem) {
          await this.updateInventoryQuantity(
            invItem.id,
            Math.max(0, invItem.quantityInStock - item.quantity)
          );
        }
      }

      // Create order closers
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
