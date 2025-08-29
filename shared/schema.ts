import { sql } from 'drizzle-orm';
import {
  index,
  jsonb,
  pgTable,
  timestamp,
  varchar,
  text,
  integer,
  decimal,
  boolean,
  uuid,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Session storage table for auth
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  email: varchar("email").unique(),
  firstName: varchar("first_name"),
  lastName: varchar("last_name"),
  profileImageUrl: varchar("profile_image_url"),
  phone: varchar("phone"),
  role: varchar("role").notNull().default('client'), // client, operator, admin
  stripeCustomerId: varchar("stripe_customer_id"),
  stripeSubscriptionId: varchar("stripe_subscription_id"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Legal cases/documents
export const legalCases = pgTable("legal_cases", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: varchar("title").notNull(),
  description: text("description"),
  documentType: varchar("document_type").notNull(), // payment_order, bailiff_notice, etc.
  status: varchar("status").notNull().default('pending'), // pending, in_progress, completed, cancelled
  priority: varchar("priority").default('normal'), // low, normal, high, urgent
  serviceType: varchar("service_type").notNull(), // basic_analysis, extended_analysis, response_letter
  price: decimal("price", { precision: 10, scale: 2 }),
  isPaid: boolean("is_paid").default(false),
  assignedOperatorId: varchar("assigned_operator_id").references(() => users.id),
  aiAnalysisResult: jsonb("ai_analysis_result"),
  finalDocuments: jsonb("final_documents"), // URLs to generated documents
  clientFeedback: text("client_feedback"),
  rating: integer("rating"), // 1-5 stars
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
  completedAt: timestamp("completed_at"),
});

// Document files
export const documents = pgTable("documents", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  caseId: uuid("case_id").notNull().references(() => legalCases.id),
  fileName: varchar("file_name").notNull(),
  originalName: varchar("original_name").notNull(),
  mimeType: varchar("mime_type").notNull(),
  fileSize: integer("file_size").notNull(),
  encryptedPath: text("encrypted_path").notNull(), // encrypted file storage path
  uploadedAt: timestamp("uploaded_at").defaultNow(),
});

// AI Analysis results
export const aiAnalyses = pgTable("ai_analyses", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  caseId: uuid("case_id").notNull().references(() => legalCases.id),
  analysisType: varchar("analysis_type").notNull(), // document_analysis, legal_advice, response_generation
  inputData: jsonb("input_data").notNull(),
  result: jsonb("result").notNull(),
  confidence: decimal("confidence", { precision: 3, scale: 2 }),
  processingTime: integer("processing_time"), // in milliseconds
  modelUsed: varchar("model_used").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// Payments
export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  caseId: uuid("case_id").notNull().references(() => legalCases.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  stripePaymentIntentId: varchar("stripe_payment_intent_id"),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  currency: varchar("currency").notNull().default('pln'),
  status: varchar("status").notNull(), // pending, succeeded, failed, cancelled
  paymentMethod: varchar("payment_method"), // card, transfer, etc.
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// System logs for security and auditing
export const systemLogs = pgTable("system_logs", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").references(() => users.id),
  action: varchar("action").notNull(),
  resource: varchar("resource"),
  details: jsonb("details"),
  ipAddress: varchar("ip_address"),
  userAgent: text("user_agent"),
  severity: varchar("severity").default('info'), // info, warning, error, critical
  timestamp: timestamp("timestamp").defaultNow(),
});

// Notifications
export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  title: varchar("title").notNull(),
  message: text("message").notNull(),
  type: varchar("type").notNull(), // email, sms, push
  status: varchar("status").default('pending'), // pending, sent, failed
  readAt: timestamp("read_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  cases: many(legalCases),
  payments: many(payments),
  logs: many(systemLogs),
  notifications: many(notifications),
}));

export const legalCasesRelations = relations(legalCases, ({ one, many }) => ({
  user: one(users, {
    fields: [legalCases.userId],
    references: [users.id],
  }),
  assignedOperator: one(users, {
    fields: [legalCases.assignedOperatorId],
    references: [users.id],
  }),
  documents: many(documents),
  aiAnalyses: many(aiAnalyses),
  payments: many(payments),
}));

export const documentsRelations = relations(documents, ({ one }) => ({
  case: one(legalCases, {
    fields: [documents.caseId],
    references: [legalCases.id],
  }),
}));

export const aiAnalysesRelations = relations(aiAnalyses, ({ one }) => ({
  case: one(legalCases, {
    fields: [aiAnalyses.caseId],
    references: [legalCases.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  case: one(legalCases, {
    fields: [payments.caseId],
    references: [legalCases.id],
  }),
  user: one(users, {
    fields: [payments.userId],
    references: [users.id],
  }),
}));

// Zod schemas
export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertLegalCaseSchema = createInsertSchema(legalCases).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  completedAt: true,
});

export const insertDocumentSchema = createInsertSchema(documents).omit({
  id: true,
  uploadedAt: true,
});

export const insertAiAnalysisSchema = createInsertSchema(aiAnalyses).omit({
  id: true,
  createdAt: true,
});

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertNotificationSchema = createInsertSchema(notifications).omit({
  id: true,
  createdAt: true,
  readAt: true,
});

export const insertSystemLogSchema = createInsertSchema(systemLogs).omit({
  id: true,
  timestamp: true,
});

// Types
export type UpsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type InsertLegalCase = z.infer<typeof insertLegalCaseSchema>;
export type LegalCase = typeof legalCases.$inferSelect;
export type InsertDocument = z.infer<typeof insertDocumentSchema>;
export type Document = typeof documents.$inferSelect;
export type InsertAiAnalysis = z.infer<typeof insertAiAnalysisSchema>;
export type AiAnalysis = typeof aiAnalyses.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = typeof payments.$inferSelect;
export type InsertNotification = z.infer<typeof insertNotificationSchema>;
export type Notification = typeof notifications.$inferSelect;
export type InsertSystemLog = z.infer<typeof insertSystemLogSchema>;
export type SystemLog = typeof systemLogs.$inferSelect;
