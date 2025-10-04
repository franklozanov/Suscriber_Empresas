import { 
  users, 
  services, 
  subscriptions, 
  payments,
  type User, 
  type InsertUser,
  type Service,
  type InsertService,
  type Subscription,
  type InsertSubscription,
  type UpdateSubscription,
  type Payment,
  type InsertPayment
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Service methods
  getAllServices(): Promise<Service[]>;
  getServiceById(id: string): Promise<Service | undefined>;
  getServiceByCode(code: string): Promise<Service | undefined>;
  createService(service: InsertService): Promise<Service>;
  updateService(id: string, updates: Partial<InsertService>): Promise<Service>;
  deleteService(id: string): Promise<void>;
  
  // Subscription methods
  getSubscriptionsByUserId(userId: string): Promise<Subscription[]>;
  getSubscriptionsByServiceId(serviceId: string): Promise<Subscription[]>;
  getSubscriptionById(id: string): Promise<Subscription | undefined>;
  createSubscription(subscription: InsertSubscription): Promise<Subscription>;
  updateSubscription(id: string, updates: UpdateSubscription): Promise<Subscription>;
  
  // Payment methods
  getPaymentsBySubscriptionId(subscriptionId: string): Promise<Payment[]>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  processPayment(subscriptionId: string, amount: string): Promise<{ payment: Payment; subscription: Subscription }>;
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  // Service methods
  async getAllServices(): Promise<Service[]> {
    return await db.select().from(services);
  }

  async getServiceById(id: string): Promise<Service | undefined> {
    const [service] = await db.select().from(services).where(eq(services.id, id));
    return service || undefined;
  }

  async getServiceByCode(code: string): Promise<Service | undefined> {
    const [service] = await db.select().from(services).where(eq(services.code, code));
    return service || undefined;
  }

  async createService(insertService: InsertService): Promise<Service> {
    const [service] = await db
      .insert(services)
      .values(insertService)
      .returning();
    return service;
  }

  async updateService(id: string, updates: Partial<InsertService>): Promise<Service> {
    const [service] = await db
      .update(services)
      .set(updates)
      .where(eq(services.id, id))
      .returning();
    return service;
  }

  async deleteService(id: string): Promise<void> {
    await db.delete(services).where(eq(services.id, id));
  }

  // Subscription methods
  async getSubscriptionsByUserId(userId: string): Promise<Subscription[]> {
    return await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.userId, userId))
      .orderBy(desc(subscriptions.createdAt));
  }

  async getSubscriptionsByServiceId(serviceId: string): Promise<Subscription[]> {
    return await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.serviceId, serviceId));
  }

  async getSubscriptionById(id: string): Promise<Subscription | undefined> {
    const [subscription] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.id, id));
    return subscription || undefined;
  }

  async createSubscription(insertSubscription: InsertSubscription): Promise<Subscription> {
    const [subscription] = await db
      .insert(subscriptions)
      .values(insertSubscription)
      .returning();
    return subscription;
  }

  async updateSubscription(id: string, updates: UpdateSubscription): Promise<Subscription> {
    const [subscription] = await db
      .update(subscriptions)
      .set(updates)
      .where(eq(subscriptions.id, id))
      .returning();
    return subscription;
  }

  // Payment methods
  async getPaymentsBySubscriptionId(subscriptionId: string): Promise<Payment[]> {
    return await db
      .select()
      .from(payments)
      .where(eq(payments.subscriptionId, subscriptionId))
      .orderBy(desc(payments.paymentDate));
  }

  async createPayment(insertPayment: InsertPayment): Promise<Payment> {
    const [payment] = await db
      .insert(payments)
      .values(insertPayment)
      .returning();
    return payment;
  }

  async processPayment(subscriptionId: string, amount: string): Promise<{ payment: Payment; subscription: Subscription }> {
    // Use transaction to ensure atomicity
    return await db.transaction(async (tx) => {
      // Get subscription
      const [subscription] = await tx
        .select()
        .from(subscriptions)
        .where(eq(subscriptions.id, subscriptionId));

      if (!subscription) {
        throw new Error("Subscription not found");
      }

      // Validate subscription status
      if (subscription.status === "completed") {
        throw new Error("Cannot process payment for completed subscription");
      }

      // Validate amount
      const paymentAmount = parseFloat(amount);
      if (isNaN(paymentAmount) || paymentAmount <= 0) {
        throw new Error("Payment amount must be greater than zero");
      }

      const currentPaid = parseFloat(subscription.paidAmount);
      const totalAmount = parseFloat(subscription.totalAmount);
      const remainingBalance = totalAmount - currentPaid;

      if (paymentAmount > remainingBalance) {
        throw new Error(`Payment amount (${paymentAmount}) exceeds remaining balance (${remainingBalance})`);
      }

      // Create payment
      const [payment] = await tx
        .insert(payments)
        .values({
          subscriptionId,
          amount,
          status: "completed",
        })
        .returning();

      // Calculate new values using precise decimal arithmetic
      // Round to 2 decimal places to avoid floating point precision issues
      const newPaidAmountNum = Math.min(
        Math.round((currentPaid + paymentAmount) * 100) / 100,
        Math.round(totalAmount * 100) / 100
      );
      const newPaidAmount = newPaidAmountNum.toString();
      const newRemainingAmount = Math.max(
        0,
        Math.round((totalAmount - newPaidAmountNum) * 100) / 100
      );
      
      // Calculate installments based on cumulative installment values
      // This handles uneven installment amounts correctly (e.g., 100/3 = 33.33+33.33+33.34)
      const installmentValue = totalAmount / subscription.totalInstallments;
      let newPaidInstallments = 0;
      for (let i = 1; i <= subscription.totalInstallments; i++) {
        const cumulativeThreshold = Math.round(installmentValue * i * 100) / 100;
        if (newPaidAmountNum >= cumulativeThreshold) {
          newPaidInstallments = i;
        } else {
          break;
        }
      }
      const remainingInstallments = subscription.totalInstallments - newPaidInstallments;

      // Only advance next payment date if a new installment was completed
      const installmentCompleted = newPaidInstallments > subscription.paidInstallments;
      let nextDate = new Date(subscription.nextPaymentDate);
      
      if (installmentCompleted) {
        if (subscription.frequency.toLowerCase() === "mensual" || subscription.frequency.toLowerCase() === "monthly") {
          nextDate.setMonth(nextDate.getMonth() + 1);
        } else if (subscription.frequency.toLowerCase() === "quincenal") {
          nextDate.setDate(nextDate.getDate() + 15);
        } else if (subscription.frequency.toLowerCase() === "semanal" || subscription.frequency.toLowerCase() === "weekly") {
          nextDate.setDate(nextDate.getDate() + 7);
        }
      }

      // Determine new status - completed when paid amount >= total amount
      const newStatus = newPaidAmountNum >= totalAmount ? "completed" : "active";

      // Update subscription
      const [updatedSubscription] = await tx
        .update(subscriptions)
        .set({
          paidAmount: newPaidAmount,
          paidInstallments: newPaidInstallments,
          nextPaymentDate: newStatus === "completed" ? subscription.nextPaymentDate : nextDate,
          status: newStatus,
        })
        .where(eq(subscriptions.id, subscriptionId))
        .returning();

      return { payment, subscription: updatedSubscription };
    });
  }
}

export const storage = new DatabaseStorage();
