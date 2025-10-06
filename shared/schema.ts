import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, numeric, uniqueIndex, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const userStatusEnum = pgEnum("user_status", ["activo", "bloqueado", "inactivo"]);

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  documentType: text("document_type").notNull(),
  documentNumber: text("document_number").notNull().unique(),
  fullName: text("full_name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").notNull().default("user"),
  status: userStatusEnum("status").notNull().default("activo"),
  emailVerified: boolean("email_verified").notNull().default(false),
  whatsappConsent: boolean("whatsapp_consent").notNull().default(false),
  emailConsent: boolean("email_consent").notNull().default(false),
  inactivityTimeout: integer("inactivity_timeout").default(30),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  emailVerified: true,
  createdAt: true,
}).extend({
  documentType: z.enum(["CC", "CE", "NIT", "PA"], {
    errorMap: () => ({ message: "Tipo de documento inválido" })
  }),
  documentNumber: z.string().min(5, "El número de documento debe tener al menos 5 caracteres"),
  fullName: z.string().min(3, "El nombre completo debe tener al menos 3 caracteres"),
  phone: z.string().min(10, "El teléfono debe tener al menos 10 dígitos"),
  email: z.string().email("Email inválido"),
  password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
  status: z.enum(["activo", "bloqueado", "inactivo"], {
    errorMap: () => ({ message: "Estado de usuario inválido" })
  }).default("activo"),
  whatsappConsent: z.boolean(),
  emailConsent: z.boolean(),
});

export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "La contraseña es requerida"),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type LoginCredentials = z.infer<typeof loginSchema>;
export type User = typeof users.$inferSelect;

export const services = pgTable("services", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  price: numeric("price", { precision: 12, scale: 2 }).notNull(),
  paymentFrequency: text("payment_frequency").notNull(),
  maxInstallments: integer("max_installments").notNull(),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date").notNull(),
  includes: text("includes").array().notNull().default(sql`ARRAY[]::text[]`),
  gracePeriodDays: integer("grace_period_days").notNull().default(3),
  consecutiveDigits: integer("consecutive_digits").notNull().default(4),
});

export const insertServiceSchema = createInsertSchema(services).omit({
  id: true,
});

export type InsertService = z.infer<typeof insertServiceSchema>;
export type Service = typeof services.$inferSelect;

export const subscriptions = pgTable("subscriptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  serviceId: varchar("service_id").notNull().references(() => services.id, { onDelete: "restrict" }),
  salespersonId: varchar("salesperson_id"),
  workCenterId: varchar("work_center_id"),
  subscriptionCode: text("subscription_code").notNull().unique(),
  consecutive: text("consecutive").notNull(),
  totalAmount: numeric("total_amount", { precision: 12, scale: 2 }).notNull(),
  paidAmount: numeric("paid_amount", { precision: 12, scale: 2 }).notNull().default("0"),
  totalInstallments: integer("total_installments").notNull(),
  paidInstallments: integer("paid_installments").notNull().default(0),
  nextPaymentDate: timestamp("next_payment_date").notNull(),
  frequency: text("frequency").notNull(),
  status: text("status").notNull().default("active"),
  suspendedAt: timestamp("suspended_at"),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  userConsecutiveIdx: uniqueIndex("user_consecutive_idx").on(table.userId, table.consecutive),
}));

export const insertSubscriptionSchema = createInsertSchema(subscriptions).omit({
  id: true,
  createdAt: true,
});

export const updateSubscriptionSchema = createInsertSchema(subscriptions).pick({
  paidAmount: true,
  paidInstallments: true,
  nextPaymentDate: true,
  status: true,
}).partial();

export type InsertSubscription = z.infer<typeof insertSubscriptionSchema>;
export type UpdateSubscription = z.infer<typeof updateSubscriptionSchema>;
export type Subscription = typeof subscriptions.$inferSelect;

export const payments = pgTable("payments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  subscriptionId: varchar("subscription_id").notNull().references(() => subscriptions.id, { onDelete: "cascade" }),
  amount: numeric("amount", { precision: 12, scale: 2 }).notNull(),
  paymentDate: timestamp("payment_date").notNull().default(sql`CURRENT_TIMESTAMP`),
  status: text("status").notNull().default("completed"),
  paymentMethod: text("payment_method"),
  transactionId: text("transaction_id"),
  notes: text("notes"),
});

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  paymentDate: true,
});

export const processPaymentSchema = z.object({
  subscriptionId: z.string().uuid(),
  amount: z.string().refine((val) => {
    const num = parseFloat(val);
    return !isNaN(num) && num > 0;
  }, { message: "Amount must be a positive number" }),
});

export const adminManualPaymentSchema = z.object({
  subscriptionId: z.string().uuid(),
  amount: z.string().refine((val) => {
    const num = parseFloat(val);
    return !isNaN(num) && num > 0;
  }, { message: "El monto debe ser un número positivo" }),
  paymentMethod: z.enum(["transferencia", "efectivo", "cheque", "consignacion"], {
    errorMap: () => ({ message: "Método de pago inválido" })
  }),
  paymentDate: z.string().optional(),
  transactionId: z.string().optional(),
  notes: z.string().optional(),
});

export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type ProcessPayment = z.infer<typeof processPaymentSchema>;
export type AdminManualPayment = z.infer<typeof adminManualPaymentSchema>;
export type Payment = typeof payments.$inferSelect;

export const paymentMethods = pgTable("payment_methods", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  type: text("type").notNull(),
  tokenWompi: text("token_wompi"),
  lastFour: text("last_four"),
  expiry: text("expiry"),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const insertPaymentMethodSchema = createInsertSchema(paymentMethods).omit({
  id: true,
  createdAt: true,
});

export type InsertPaymentMethod = z.infer<typeof insertPaymentMethodSchema>;
export type PaymentMethod = typeof paymentMethods.$inferSelect;

export const verificationTokens = pgTable("verification_tokens", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  type: text("type").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const insertVerificationTokenSchema = createInsertSchema(verificationTokens).omit({
  id: true,
  createdAt: true,
});

export type InsertVerificationToken = z.infer<typeof insertVerificationTokenSchema>;
export type VerificationToken = typeof verificationTokens.$inferSelect;

export const sessions = pgTable("sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
});

export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Session = typeof sessions.$inferSelect;

export const roles = pgTable("roles", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  description: text("description").notNull(),
  isSystemRole: boolean("is_system_role").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const insertRoleSchema = createInsertSchema(roles).omit({
  id: true,
  createdAt: true,
});

export type InsertRole = z.infer<typeof insertRoleSchema>;
export type Role = typeof roles.$inferSelect;

export const permissions = pgTable("permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull().unique(),
  resource: text("resource").notNull(),
  action: text("action").notNull(),
  description: text("description").notNull(),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const insertPermissionSchema = createInsertSchema(permissions).omit({
  id: true,
  createdAt: true,
});

export type InsertPermission = z.infer<typeof insertPermissionSchema>;
export type Permission = typeof permissions.$inferSelect;

export const rolePermissions = pgTable("role_permissions", {
  roleId: varchar("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
  permissionId: varchar("permission_id").notNull().references(() => permissions.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  pk: { columns: [table.roleId, table.permissionId] }
}));

export const insertRolePermissionSchema = createInsertSchema(rolePermissions).omit({
  createdAt: true,
});

export type InsertRolePermission = z.infer<typeof insertRolePermissionSchema>;
export type RolePermission = typeof rolePermissions.$inferSelect;

export const userRoles = pgTable("user_roles", {
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  roleId: varchar("role_id").notNull().references(() => roles.id, { onDelete: "cascade" }),
  assignedAt: timestamp("assigned_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  assignedBy: varchar("assigned_by").references(() => users.id),
}, (table) => ({
  pk: { columns: [table.userId, table.roleId] }
}));

export const insertUserRoleSchema = createInsertSchema(userRoles).omit({
  assignedAt: true,
});

export type InsertUserRole = z.infer<typeof insertUserRoleSchema>;
export type UserRole = typeof userRoles.$inferSelect;

export const workCenters = pgTable("work_centers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  address: text("address").notNull(),
  city: text("city").notNull(),
  department: text("department").notNull(),
  phone: text("phone").notNull(),
  responsibleId: varchar("responsible_id").references(() => users.id),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  createdBy: varchar("created_by").references(() => users.id),
});

export const insertWorkCenterSchema = createInsertSchema(workCenters).omit({
  id: true,
  createdAt: true,
});

export type InsertWorkCenter = z.infer<typeof insertWorkCenterSchema>;
export type WorkCenter = typeof workCenters.$inferSelect;

export const zones = pgTable("zones", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  createdBy: varchar("created_by").references(() => users.id),
});

export const insertZoneSchema = createInsertSchema(zones).omit({
  id: true,
  createdAt: true,
});

export type InsertZone = z.infer<typeof insertZoneSchema>;
export type Zone = typeof zones.$inferSelect;

export const zoneWorkCenterMap = pgTable("zone_work_center_map", {
  zoneId: varchar("zone_id").notNull().references(() => zones.id, { onDelete: "cascade" }),
  workCenterId: varchar("work_center_id").notNull().references(() => workCenters.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  pk: { columns: [table.zoneId, table.workCenterId] }
}));

export type ZoneWorkCenterMap = typeof zoneWorkCenterMap.$inferSelect;

export const zoneAdminAssignments = pgTable("zone_admin_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  zoneId: varchar("zone_id").notNull().references(() => zones.id, { onDelete: "cascade" }),
  assignedAt: timestamp("assigned_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  assignedBy: varchar("assigned_by").references(() => users.id),
  isActive: boolean("is_active").notNull().default(true),
});

export const insertZoneAdminAssignmentSchema = createInsertSchema(zoneAdminAssignments).omit({
  id: true,
  assignedAt: true,
});

export type InsertZoneAdminAssignment = z.infer<typeof insertZoneAdminAssignmentSchema>;
export type ZoneAdminAssignment = typeof zoneAdminAssignments.$inferSelect;

export const customerZones = pgTable("customer_zones", {
  customerId: varchar("customer_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  zoneId: varchar("zone_id").notNull().references(() => zones.id, { onDelete: "cascade" }),
  workCenterId: varchar("work_center_id").notNull().references(() => workCenters.id, { onDelete: "cascade" }),
  assignedAt: timestamp("assigned_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  assignedBy: varchar("assigned_by").references(() => users.id),
}, (table) => ({
  pk: { columns: [table.customerId, table.zoneId] }
}));

export const insertCustomerZoneSchema = createInsertSchema(customerZones).omit({
  assignedAt: true,
});

export type InsertCustomerZone = z.infer<typeof insertCustomerZoneSchema>;
export type CustomerZone = typeof customerZones.$inferSelect;

export const zoneAdminPermissions = pgTable("zone_admin_permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  permissionId: varchar("permission_id").notNull().references(() => permissions.id, { onDelete: "cascade" }),
  isGranted: boolean("is_granted").notNull().default(true),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const insertZoneAdminPermissionSchema = createInsertSchema(zoneAdminPermissions).omit({
  id: true,
  createdAt: true,
});

export type InsertZoneAdminPermission = z.infer<typeof insertZoneAdminPermissionSchema>;
export type ZoneAdminPermission = typeof zoneAdminPermissions.$inferSelect;

export const systemConfig = pgTable("system_config", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  updatedAt: timestamp("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedBy: varchar("updated_by").references(() => users.id),
});

export const insertSystemConfigSchema = createInsertSchema(systemConfig).omit({
  id: true,
  updatedAt: true,
});

export const updateSystemConfigSchema = createInsertSchema(systemConfig).pick({
  value: true,
  updatedBy: true,
}).partial();

export type InsertSystemConfig = z.infer<typeof insertSystemConfigSchema>;
export type UpdateSystemConfig = z.infer<typeof updateSystemConfigSchema>;
export type SystemConfig = typeof systemConfig.$inferSelect;

export const auditLogs = pgTable("audit_logs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id, { onDelete: "set null" }),
  action: text("action").notNull(),
  resource: text("resource").notNull(),
  resourceId: text("resource_id"),
  details: text("details"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  createdAtIdx: { name: "audit_logs_created_at_idx", columns: [table.createdAt] },
  userIdIdx: { name: "audit_logs_user_id_idx", columns: [table.userId] },
}));

export const insertAuditLogSchema = createInsertSchema(auditLogs).omit({
  id: true,
  createdAt: true,
});

export type InsertAuditLog = z.infer<typeof insertAuditLogSchema>;
export type AuditLog = typeof auditLogs.$inferSelect;

export const activeSessions = pgTable("active_sessions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  sessionToken: text("session_token").notNull().unique(),
  deviceFingerprint: text("device_fingerprint"),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  isValid: boolean("is_valid").notNull().default(true),
  lastActivity: timestamp("last_activity").notNull().default(sql`CURRENT_TIMESTAMP`),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  expiresAt: timestamp("expires_at").notNull(),
}, (table) => ({
  userIdIdx: { name: "active_sessions_user_id_idx", columns: [table.userId] },
  sessionTokenIdx: { name: "active_sessions_token_idx", columns: [table.sessionToken] },
}));

export const insertActiveSessionSchema = createInsertSchema(activeSessions).omit({
  id: true,
  createdAt: true,
  lastActivity: true,
});

export type InsertActiveSession = z.infer<typeof insertActiveSessionSchema>;
export type ActiveSession = typeof activeSessions.$inferSelect;

export const salespeople = pgTable("salespeople", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  workCenterId: varchar("work_center_id").notNull().references(() => workCenters.id, { onDelete: "restrict" }),
  role: text("role").notNull().default("Vendedor"),
  createdAt: timestamp("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => ({
  userIdIdx: uniqueIndex("salespeople_user_id_idx").on(table.userId),
}));

export const insertSalespersonSchema = createInsertSchema(salespeople).omit({
  id: true,
  createdAt: true,
}).extend({
  role: z.string().min(3, "El rol debe tener al menos 3 caracteres"),
});

export type InsertSalesperson = z.infer<typeof insertSalespersonSchema>;
export type Salesperson = typeof salespeople.$inferSelect;
