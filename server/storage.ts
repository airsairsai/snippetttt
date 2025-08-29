import {
  users,
  legalCases,
  documents,
  aiAnalyses,
  payments,
  notifications,
  systemLogs,
  type User,
  type UpsertUser,
  type LegalCase,
  type InsertLegalCase,
  type Document,
  type InsertDocument,
  type AiAnalysis,
  type InsertAiAnalysis,
  type Payment,
  type InsertPayment,
  type Notification,
  type InsertNotification,
  type SystemLog,
  type InsertSystemLog,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, or, count, sql, isNull } from "drizzle-orm";

export interface IStorage {
  // User operations (mandatory for Replit Auth)
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  updateUserStripeInfo(userId: string, customerId: string, subscriptionId?: string): Promise<User>;
  
  // Legal case operations
  createLegalCase(caseData: InsertLegalCase): Promise<LegalCase>;
  getLegalCase(id: string): Promise<LegalCase | undefined>;
  getLegalCasesByUser(userId: string): Promise<LegalCase[]>;
  getLegalCasesByOperator(operatorId: string): Promise<LegalCase[]>;
  getAllLegalCases(): Promise<LegalCase[]>;
  updateLegalCaseStatus(id: string, status: string, operatorId?: string): Promise<LegalCase>;
  assignOperatorToCase(caseId: string, operatorId: string): Promise<LegalCase>;
  
  // Document operations
  createDocument(documentData: InsertDocument): Promise<Document>;
  getDocumentsByCase(caseId: string): Promise<Document[]>;
  getDocument(id: string): Promise<Document | undefined>;
  
  // AI Analysis operations
  createAiAnalysis(analysisData: InsertAiAnalysis): Promise<AiAnalysis>;
  getAiAnalysesByCase(caseId: string): Promise<AiAnalysis[]>;
  
  // Payment operations
  createPayment(paymentData: InsertPayment): Promise<Payment>;
  getPaymentsByUser(userId: string): Promise<Payment[]>;
  getPaymentsByCase(caseId: string): Promise<Payment[]>;
  updatePaymentStatus(id: string, status: string, stripePaymentIntentId?: string): Promise<Payment>;
  
  // Notification operations
  createNotification(notificationData: InsertNotification): Promise<Notification>;
  getNotificationsByUser(userId: string, unreadOnly?: boolean): Promise<Notification[]>;
  markNotificationAsRead(id: string): Promise<Notification>;
  
  // System log operations
  createSystemLog(logData: InsertSystemLog): Promise<SystemLog>;
  getSystemLogs(limit?: number): Promise<SystemLog[]>;
  
  // Statistics
  getDashboardStats(): Promise<{
    totalCases: number;
    activeCases: number;
    completedCases: number;
    totalUsers: number;
    totalRevenue: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async updateUserStripeInfo(userId: string, customerId: string, subscriptionId?: string): Promise<User> {
    const [user] = await db
      .update(users)
      .set({
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();
    return user;
  }

  // Legal case operations
  async createLegalCase(caseData: InsertLegalCase): Promise<LegalCase> {
    const [legalCase] = await db
      .insert(legalCases)
      .values(caseData)
      .returning();
    return legalCase;
  }

  async getLegalCase(id: string): Promise<LegalCase | undefined> {
    const [legalCase] = await db
      .select()
      .from(legalCases)
      .where(eq(legalCases.id, id));
    return legalCase;
  }

  async getLegalCasesByUser(userId: string): Promise<LegalCase[]> {
    return await db
      .select()
      .from(legalCases)
      .where(eq(legalCases.userId, userId))
      .orderBy(desc(legalCases.createdAt));
  }

  async getLegalCasesByOperator(operatorId: string): Promise<LegalCase[]> {
    return await db
      .select()
      .from(legalCases)
      .where(eq(legalCases.assignedOperatorId, operatorId))
      .orderBy(desc(legalCases.createdAt));
  }

  async getAllLegalCases(): Promise<LegalCase[]> {
    return await db
      .select()
      .from(legalCases)
      .orderBy(desc(legalCases.createdAt));
  }

  async updateLegalCaseStatus(id: string, status: string, operatorId?: string): Promise<LegalCase> {
    const updateData: Partial<LegalCase> = {
      status,
      updatedAt: new Date(),
    };

    if (operatorId) {
      updateData.assignedOperatorId = operatorId;
    }

    if (status === 'completed') {
      updateData.completedAt = new Date();
    }

    const [legalCase] = await db
      .update(legalCases)
      .set(updateData)
      .where(eq(legalCases.id, id))
      .returning();
    return legalCase;
  }

  async assignOperatorToCase(caseId: string, operatorId: string): Promise<LegalCase> {
    const [legalCase] = await db
      .update(legalCases)
      .set({
        assignedOperatorId: operatorId,
        status: 'in_progress',
        updatedAt: new Date(),
      })
      .where(eq(legalCases.id, caseId))
      .returning();
    return legalCase;
  }

  // Document operations
  async createDocument(documentData: InsertDocument): Promise<Document> {
    const [document] = await db
      .insert(documents)
      .values(documentData)
      .returning();
    return document;
  }

  async getDocumentsByCase(caseId: string): Promise<Document[]> {
    return await db
      .select()
      .from(documents)
      .where(eq(documents.caseId, caseId))
      .orderBy(desc(documents.uploadedAt));
  }

  async getDocument(id: string): Promise<Document | undefined> {
    const [document] = await db
      .select()
      .from(documents)
      .where(eq(documents.id, id));
    return document;
  }

  // AI Analysis operations
  async createAiAnalysis(analysisData: InsertAiAnalysis): Promise<AiAnalysis> {
    const [analysis] = await db
      .insert(aiAnalyses)
      .values(analysisData)
      .returning();
    return analysis;
  }

  async getAiAnalysesByCase(caseId: string): Promise<AiAnalysis[]> {
    return await db
      .select()
      .from(aiAnalyses)
      .where(eq(aiAnalyses.caseId, caseId))
      .orderBy(desc(aiAnalyses.createdAt));
  }

  // Payment operations
  async createPayment(paymentData: InsertPayment): Promise<Payment> {
    const [payment] = await db
      .insert(payments)
      .values(paymentData)
      .returning();
    return payment;
  }

  async getPaymentsByUser(userId: string): Promise<Payment[]> {
    return await db
      .select()
      .from(payments)
      .where(eq(payments.userId, userId))
      .orderBy(desc(payments.createdAt));
  }

  async getPaymentsByCase(caseId: string): Promise<Payment[]> {
    return await db
      .select()
      .from(payments)
      .where(eq(payments.caseId, caseId))
      .orderBy(desc(payments.createdAt));
  }

  async updatePaymentStatus(id: string, status: string, stripePaymentIntentId?: string): Promise<Payment> {
    const updateData: Partial<Payment> = {
      status,
      updatedAt: new Date(),
    };

    if (stripePaymentIntentId) {
      updateData.stripePaymentIntentId = stripePaymentIntentId;
    }

    const [payment] = await db
      .update(payments)
      .set(updateData)
      .where(eq(payments.id, id))
      .returning();
    return payment;
  }

  // Notification operations
  async createNotification(notificationData: InsertNotification): Promise<Notification> {
    const [notification] = await db
      .insert(notifications)
      .values(notificationData)
      .returning();
    return notification;
  }

  async getNotificationsByUser(userId: string, unreadOnly = false): Promise<Notification[]> {
    let whereCondition = eq(notifications.userId, userId);
    
    if (unreadOnly) {
      whereCondition = and(eq(notifications.userId, userId), isNull(notifications.readAt));
    }

    return await db
      .select()
      .from(notifications)
      .where(whereCondition)
      .orderBy(desc(notifications.createdAt));
  }

  async markNotificationAsRead(id: string): Promise<Notification> {
    const [notification] = await db
      .update(notifications)
      .set({ readAt: new Date() })
      .where(eq(notifications.id, id))
      .returning();
    return notification;
  }

  // System log operations
  async createSystemLog(logData: InsertSystemLog): Promise<SystemLog> {
    const [log] = await db
      .insert(systemLogs)
      .values(logData)
      .returning();
    return log;
  }

  async getSystemLogs(limit = 100): Promise<SystemLog[]> {
    return await db
      .select()
      .from(systemLogs)
      .orderBy(desc(systemLogs.timestamp))
      .limit(limit);
  }

  // Statistics
  async getDashboardStats() {
    const [totalCasesResult] = await db
      .select({ count: count() })
      .from(legalCases);

    const [activeCasesResult] = await db
      .select({ count: count() })
      .from(legalCases)
      .where(or(eq(legalCases.status, 'pending'), eq(legalCases.status, 'in_progress')));

    const [completedCasesResult] = await db
      .select({ count: count() })
      .from(legalCases)
      .where(eq(legalCases.status, 'completed'));

    const [totalUsersResult] = await db
      .select({ count: count() })
      .from(users);

    const [revenueResult] = await db
      .select({ sum: sql<number>`COALESCE(SUM(${payments.amount}), 0)` })
      .from(payments)
      .where(eq(payments.status, 'succeeded'));

    return {
      totalCases: totalCasesResult.count,
      activeCases: activeCasesResult.count,
      completedCases: completedCasesResult.count,
      totalUsers: totalUsersResult.count,
      totalRevenue: Number(revenueResult.sum || 0),
    };
  }
}

export const storage = new DatabaseStorage();
