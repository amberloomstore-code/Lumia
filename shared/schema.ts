import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, numeric, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Size enum values
export const SIZES = ["XS", "S", "M", "L", "XL", "XXL"] as const;
export type Size = typeof SIZES[number];

// Closer names
export const CLOSER_NAMES = ["Ishaq", "Talha", "Tamim", "Yaqoob"] as const;
export type CloserName = typeof CLOSER_NAMES[number];

// Manufacturer type
export const MANUFACTURER_TYPES = ["in_house", "outside"] as const;
export type ManufacturerType = typeof MANUFACTURER_TYPES[number];

// Lead status (simplified pipeline)
export const LEAD_STATUSES = ["talking", "purchase_order", "fulfilling"] as const;
export type LeadStatus = typeof LEAD_STATUSES[number];

// Hoodie Variants table
export const hoodieVariants = pgTable("hoodie_variants", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  color: text("color").notNull(),
  isEmbroidered: boolean("is_embroidered").notNull().default(false),
  basePrice: numeric("base_price", { precision: 10, scale: 2 }),
});

export const hoodieVariantsRelations = relations(hoodieVariants, ({ many }) => ({
  inventory: many(inventory),
  orderItems: many(orderItems),
}));

// Inventory table
export const inventory = pgTable("inventory", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  hoodieVariantId: integer("hoodie_variant_id").notNull().references(() => hoodieVariants.id),
  size: text("size").notNull().$type<Size>(),
  quantityInStock: integer("quantity_in_stock").notNull().default(0),
});

export const inventoryRelations = relations(inventory, ({ one }) => ({
  hoodieVariant: one(hoodieVariants, {
    fields: [inventory.hoodieVariantId],
    references: [hoodieVariants.id],
  }),
}));

// Orders table
export const orders = pgTable("orders", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  title: text("title").notNull(),
  customerName: text("customer_name").notNull().default(""),
  totalAmountQar: numeric("total_amount_qar", { precision: 10, scale: 2 }).notNull(),
  orderDate: timestamp("order_date").notNull().defaultNow(),
  notes: text("notes"),
  manufacturerType: text("manufacturer_type").notNull().default("in_house").$type<ManufacturerType>(),
  manufacturerName: text("manufacturer_name"),
  manufacturerPricePerPiece: numeric("manufacturer_price_per_piece", { precision: 10, scale: 2 }),
});

export const ordersRelations = relations(orders, ({ many }) => ({
  orderItems: many(orderItems),
  orderClosers: many(orderClosers),
}));

// Order Items table
export const orderItems = pgTable("order_items", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  orderId: integer("order_id").notNull().references(() => orders.id),
  hoodieVariantId: integer("hoodie_variant_id").notNull().references(() => hoodieVariants.id),
  size: text("size").notNull().$type<Size>(),
  quantity: integer("quantity").notNull(),
  isEmbroidered: boolean("is_embroidered").notNull().default(false),
});

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  hoodieVariant: one(hoodieVariants, {
    fields: [orderItems.hoodieVariantId],
    references: [hoodieVariants.id],
  }),
}));

// Closers table
export const closers = pgTable("closers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull().$type<CloserName>(),
});

export const closersRelations = relations(closers, ({ many }) => ({
  orderClosers: many(orderClosers),
  leadClosers: many(leadClosers),
}));

// Order Closers (many-to-many) table
export const orderClosers = pgTable("order_closers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  orderId: integer("order_id").notNull().references(() => orders.id),
  closerId: integer("closer_id").notNull().references(() => closers.id),
  contributionShare: numeric("contribution_share", { precision: 5, scale: 2 }).default("1.0"),
});

export const orderClosersRelations = relations(orderClosers, ({ one }) => ({
  order: one(orders, {
    fields: [orderClosers.orderId],
    references: [orders.id],
  }),
  closer: one(closers, {
    fields: [orderClosers.closerId],
    references: [closers.id],
  }),
}));

// Leads table
export const leads = pgTable("leads", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  customerName: text("customer_name").notNull(),
  contactInfo: text("contact_info"),
  estimatedQuantity: integer("estimated_quantity"),
  status: text("status").notNull().default("talking").$type<LeadStatus>(),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  followUpDate: timestamp("follow_up_date").notNull(),
  manufacturerType: text("manufacturer_type").notNull().default("in_house").$type<ManufacturerType>(),
  manufacturerName: text("manufacturer_name"),
  manufacturerPricePerPiece: numeric("manufacturer_price_per_piece", { precision: 10, scale: 2 }),
});

export const leadsRelations = relations(leads, ({ many }) => ({
  leadClosers: many(leadClosers),
}));

// Lead Closers (many-to-many) table
export const leadClosers = pgTable("lead_closers", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  leadId: integer("lead_id").notNull().references(() => leads.id),
  closerId: integer("closer_id").notNull().references(() => closers.id),
});

export const leadClosersRelations = relations(leadClosers, ({ one }) => ({
  lead: one(leads, {
    fields: [leadClosers.leadId],
    references: [leads.id],
  }),
  closer: one(closers, {
    fields: [leadClosers.closerId],
    references: [closers.id],
  }),
}));

// Insert schemas
export const insertHoodieVariantSchema = createInsertSchema(hoodieVariants).omit({ id: true });
export const insertInventorySchema = createInsertSchema(inventory).omit({ id: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ id: true });
export const insertOrderItemSchema = createInsertSchema(orderItems).omit({ id: true });
export const insertCloserSchema = createInsertSchema(closers).omit({ id: true });
export const insertOrderCloserSchema = createInsertSchema(orderClosers).omit({ id: true });
export const insertLeadSchema = createInsertSchema(leads).omit({ id: true });
export const insertLeadCloserSchema = createInsertSchema(leadClosers).omit({ id: true });

// Types
export type HoodieVariant = typeof hoodieVariants.$inferSelect;
export type InsertHoodieVariant = z.infer<typeof insertHoodieVariantSchema>;

export type Inventory = typeof inventory.$inferSelect;
export type InsertInventory = z.infer<typeof insertInventorySchema>;

export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;

export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;

export type Closer = typeof closers.$inferSelect;
export type InsertCloser = z.infer<typeof insertCloserSchema>;

export type OrderCloser = typeof orderClosers.$inferSelect;
export type InsertOrderCloser = z.infer<typeof insertOrderCloserSchema>;

export type Lead = typeof leads.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;

export type LeadCloser = typeof leadClosers.$inferSelect;
export type InsertLeadCloser = z.infer<typeof insertLeadCloserSchema>;

// Extended types for API responses
export type InventoryWithVariant = Inventory & {
  hoodieVariant: HoodieVariant;
};

export type OrderWithDetails = Order & {
  orderItems: (OrderItem & { hoodieVariant: HoodieVariant })[];
  orderClosers: (OrderCloser & { closer: Closer })[];
};

export type LeadWithDetails = Lead & {
  leadClosers: (LeadCloser & { closer: Closer })[];
};

// Form schemas for validation
export const createOrderFormSchema = z.object({
  title: z.string().min(1, "Order title is required"),
  customerName: z.string().min(1, "Customer name is required"),
  orderDate: z.string(),
  totalAmountQar: z.string().min(1, "Total amount is required"),
  notes: z.string().optional(),
  manufacturerType: z.enum(MANUFACTURER_TYPES),
  manufacturerName: z.string().optional(),
  manufacturerPricePerPiece: z.string().optional(),
  closerIds: z.array(z.number()).min(1, "At least one closer must be selected"),
  items: z.array(z.object({
    hoodieVariantId: z.number(),
    size: z.enum(SIZES),
    quantity: z.number().min(1, "Quantity must be at least 1"),
    isEmbroidered: z.boolean(),
  })).min(1, "At least one item is required"),
});

export type CreateOrderForm = z.infer<typeof createOrderFormSchema>;

export const createLeadFormSchema = z.object({
  customerName: z.string().min(1, "Customer name is required"),
  contactInfo: z.string().optional(),
  estimatedQuantity: z.number().min(1, "Quantity is required"),
  status: z.enum(LEAD_STATUSES),
  notes: z.string().optional(),
  followUpDate: z.string().min(1, "Follow-up date is required"),
  manufacturerType: z.enum(MANUFACTURER_TYPES),
  manufacturerName: z.string().optional(),
  manufacturerPricePerPiece: z.string().optional(),
  closerIds: z.array(z.number()).min(1, "At least one team member must be assigned"),
});

export type CreateLeadForm = z.infer<typeof createLeadFormSchema>;
