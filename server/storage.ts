import { 
  users, 
  services, 
  subscriptions, 
  payments,
  paymentMethods,
  verificationTokens,
  sessions,
  systemConfig,
  auditLogs,
  roles,
  permissions,
  rolePermissions,
  userRoles,
  activeSessions,
  workCenters,
  salespeople,
  type User, 
  type InsertUser,
  type Service,
  type InsertService,
  type Subscription,
  type InsertSubscription,
  type UpdateSubscription,
  type Payment,
  type InsertPayment,
  type PaymentMethod,
  type InsertPaymentMethod,
  type VerificationToken,
  type InsertVerificationToken,
  type Session,
  type InsertSession,
  type SystemConfig,
  type InsertSystemConfig,
  type UpdateSystemConfig,
  type AuditLog,
  type InsertAuditLog,
  type Role,
  type InsertRole,
  type Permission,
  type InsertPermission,
  type RolePermission,
  type InsertRolePermission,
  type UserRole,
  type InsertUserRole,
  type ActiveSession,
  type InsertActiveSession,
  type WorkCenter,
  type InsertWorkCenter,
  type Salesperson,
  type InsertSalesperson
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, sql, gt } from "drizzle-orm";

export interface IStorage {
  // User methods
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUserByDocumentNumber(documentNumber: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, updates: Partial<User>): Promise<User>;
  getAllUsers(): Promise<User[]>;
  
  // Verification token methods
  createVerificationToken(token: InsertVerificationToken): Promise<VerificationToken>;
  getVerificationToken(token: string): Promise<VerificationToken | undefined>;
  deleteVerificationToken(token: string): Promise<void>;
  
  // Session methods
  createSession(session: InsertSession): Promise<Session>;
  getSession(token: string): Promise<Session | undefined>;
  deleteSession(token: string): Promise<void>;
  deleteUserSessions(userId: string): Promise<void>;
  getAllActiveSessions(): Promise<Array<Session & { user: User | null }>>;
  
  // Active session methods (security)
  createActiveSession(session: InsertActiveSession): Promise<ActiveSession>;
  getActiveSession(sessionToken: string): Promise<ActiveSession | undefined>;
  invalidateUserSessions(userId: string, exceptToken?: string): Promise<void>;
  invalidateSession(sessionToken: string): Promise<void>;
  updateSessionActivity(sessionToken: string): Promise<void>;
  cleanExpiredSessions(): Promise<void>;
  
  // Audit log methods
  createAuditLog(auditLog: InsertAuditLog): Promise<AuditLog>;
  getAuditLogs(limit?: number): Promise<Array<AuditLog & { user: User | null }>>;
  
  // Service methods
  getAllServices(): Promise<Service[]>;
  getServiceById(id: string): Promise<Service | undefined>;
  getServiceByCode(code: string): Promise<Service | undefined>;
  createService(service: InsertService): Promise<Service>;
  updateService(id: string, updates: Partial<InsertService>): Promise<Service>;
  deleteService(id: string): Promise<void>;
  
  // Subscription methods
  getSubscriptionsByUserId(userId: string): Promise<Subscription[]>;
  getSubscriptionsWithServiceByUserId(userId: string): Promise<Array<Subscription & { service: Service | null }>>;
  getSubscriptionsByServiceId(serviceId: string): Promise<Subscription[]>;
  getSubscriptionById(id: string): Promise<Subscription | undefined>;
  createSubscription(subscription: InsertSubscription): Promise<Subscription>;
  updateSubscription(id: string, updates: UpdateSubscription): Promise<Subscription>;
  suspendOverdueSubscriptions(): Promise<{ suspended: number; subscriptions: Subscription[]; skipped: number; errors: string[] }>;
  reactivateSubscription(subscriptionId: string): Promise<Subscription>;
  getSubscriptionsNeedingReminder(daysBefore?: number): Promise<Array<{ subscription: Subscription; service: Service; user: User }>>;
  
  // Payment methods
  getPaymentsBySubscriptionId(subscriptionId: string): Promise<Payment[]>;
  createPayment(payment: InsertPayment): Promise<Payment>;
  processPayment(subscriptionId: string, amount: string): Promise<{ payment: Payment; subscription: Subscription }>;
  processManualPayment(subscriptionId: string, amount: string, paymentMethod: string, paymentDate?: Date, transactionId?: string): Promise<{ payment: Payment; subscription: Subscription }>;
  
  // Payment method storage
  getPaymentMethodsByUserId(userId: string): Promise<PaymentMethod[]>;
  getPaymentMethodById(id: string): Promise<PaymentMethod | undefined>;
  createPaymentMethod(paymentMethod: InsertPaymentMethod): Promise<PaymentMethod>;
  updatePaymentMethod(id: string, updates: Partial<PaymentMethod>): Promise<PaymentMethod>;
  deletePaymentMethod(id: string): Promise<void>;
  setDefaultPaymentMethod(userId: string, paymentMethodId: string): Promise<void>;
  
  // System config methods
  getSystemConfig(key: string): Promise<SystemConfig | undefined>;
  setSystemConfig(key: string, value: string, updatedBy?: string): Promise<SystemConfig>;
  getAvailableConsecutives(): Promise<string[]>;
  getAssignedConsecutives(): Promise<string[]>;
  
  // Role methods
  getAllRoles(): Promise<Role[]>;
  getRoleById(id: string): Promise<Role | undefined>;
  getRoleByName(name: string): Promise<Role | undefined>;
  createRole(role: InsertRole): Promise<Role>;
  updateRole(id: string, updates: Partial<InsertRole>): Promise<Role>;
  deleteRole(id: string): Promise<void>;
  
  // Permission methods
  getAllPermissions(): Promise<Permission[]>;
  getPermissionById(id: string): Promise<Permission | undefined>;
  getPermissionsByRole(roleId: string): Promise<Permission[]>;
  assignPermissionToRole(roleId: string, permissionId: string): Promise<RolePermission>;
  removePermissionFromRole(roleId: string, permissionId: string): Promise<void>;
  
  // User Role methods
  getUserRoles(userId: string): Promise<Role[]>;
  assignRoleToUser(userId: string, roleId: string, assignedBy?: string): Promise<UserRole>;
  removeRoleFromUser(userId: string, roleId: string): Promise<void>;
  
  // Work Center methods
  getAllWorkCenters(): Promise<Array<WorkCenter & { responsible: User | null }>>;
  getWorkCenterById(id: string): Promise<WorkCenter | undefined>;
  createWorkCenter(workCenter: InsertWorkCenter): Promise<WorkCenter>;
  updateWorkCenter(id: string, updates: Partial<InsertWorkCenter>): Promise<WorkCenter>;
  deleteWorkCenter(id: string): Promise<void>;
  
  // Salesperson methods
  getAllSalespeople(): Promise<Array<Salesperson & { user: User | null; workCenter: WorkCenter | null }>>;
  getSalespersonById(id: string): Promise<Salesperson | undefined>;
  getSalespersonByUserId(userId: string): Promise<Salesperson | undefined>;
  getSalespersonByWorkCenter(workCenterId: string): Promise<Array<Salesperson & { user: User | null }>>;
  createSalesperson(salesperson: InsertSalesperson): Promise<Salesperson>;
  updateSalesperson(id: string, updates: Partial<InsertSalesperson>): Promise<Salesperson>;
  deleteSalesperson(id: string): Promise<void>;
  
  // Admin methods
  resetAllCustomerData(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  // User methods
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async getUserByDocumentNumber(documentNumber: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.documentNumber, documentNumber));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    const [user] = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, id))
      .returning();
    return user;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users).orderBy(desc(users.createdAt));
  }

  // Verification token methods
  async createVerificationToken(insertToken: InsertVerificationToken): Promise<VerificationToken> {
    const [token] = await db
      .insert(verificationTokens)
      .values(insertToken)
      .returning();
    return token;
  }

  async getVerificationToken(token: string): Promise<VerificationToken | undefined> {
    const [verificationToken] = await db
      .select()
      .from(verificationTokens)
      .where(eq(verificationTokens.token, token));
    return verificationToken || undefined;
  }

  async deleteVerificationToken(token: string): Promise<void> {
    await db.delete(verificationTokens).where(eq(verificationTokens.token, token));
  }

  // Session methods
  async createSession(insertSession: InsertSession): Promise<Session> {
    const [session] = await db
      .insert(sessions)
      .values(insertSession)
      .returning();
    return session;
  }

  async getSession(token: string): Promise<Session | undefined> {
    const [session] = await db
      .select()
      .from(sessions)
      .where(eq(sessions.token, token));
    return session || undefined;
  }

  async deleteSession(token: string): Promise<void> {
    await db.delete(sessions).where(eq(sessions.token, token));
  }

  async deleteUserSessions(userId: string): Promise<void> {
    await db.delete(sessions).where(eq(sessions.userId, userId));
  }

  async getAllActiveSessions(): Promise<Array<Session & { user: User | null }>> {
    const now = new Date();
    const activeSessions = await db
      .select({
        session: sessions,
        user: users,
      })
      .from(sessions)
      .leftJoin(users, eq(sessions.userId, users.id))
      .where(gt(sessions.expiresAt, now))
      .orderBy(desc(sessions.createdAt));

    return activeSessions.map(({ session, user }) => ({
      ...session,
      user,
    }));
  }

  // Active session methods (security)
  async createActiveSession(insertSession: InsertActiveSession): Promise<ActiveSession> {
    const [session] = await db
      .insert(activeSessions)
      .values(insertSession)
      .returning();
    return session;
  }

  async getActiveSession(sessionToken: string): Promise<ActiveSession | undefined> {
    const now = new Date();
    const [session] = await db
      .select()
      .from(activeSessions)
      .where(and(
        eq(activeSessions.sessionToken, sessionToken),
        eq(activeSessions.isValid, true),
        gt(activeSessions.expiresAt, now)
      ));
    return session || undefined;
  }

  async invalidateUserSessions(userId: string, exceptToken?: string): Promise<void> {
    if (exceptToken) {
      await db
        .update(activeSessions)
        .set({ isValid: false })
        .where(and(
          eq(activeSessions.userId, userId),
          sql`${activeSessions.sessionToken} != ${exceptToken}`
        ));
    } else {
      await db
        .update(activeSessions)
        .set({ isValid: false })
        .where(eq(activeSessions.userId, userId));
    }
  }

  async invalidateSession(sessionToken: string): Promise<void> {
    await db
      .update(activeSessions)
      .set({ isValid: false })
      .where(eq(activeSessions.sessionToken, sessionToken));
  }

  async updateSessionActivity(sessionToken: string): Promise<void> {
    await db
      .update(activeSessions)
      .set({ lastActivity: new Date() })
      .where(eq(activeSessions.sessionToken, sessionToken));
  }

  async cleanExpiredSessions(): Promise<void> {
    const now = new Date();
    await db
      .delete(activeSessions)
      .where(sql`${activeSessions.expiresAt} < ${now}`);
  }

  // Audit log methods
  async createAuditLog(insertAuditLog: InsertAuditLog): Promise<AuditLog> {
    const [auditLog] = await db
      .insert(auditLogs)
      .values(insertAuditLog)
      .returning();
    return auditLog;
  }

  async getAuditLogs(limit: number = 100): Promise<Array<AuditLog & { user: User | null }>> {
    const logs = await db
      .select({
        log: auditLogs,
        user: users,
      })
      .from(auditLogs)
      .leftJoin(users, eq(auditLogs.userId, users.id))
      .orderBy(desc(auditLogs.createdAt))
      .limit(limit);

    return logs.map(({ log, user }) => ({
      ...log,
      user,
    }));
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

  async getSubscriptionsWithServiceByUserId(userId: string): Promise<Array<Subscription & { service: Service | null }>> {
    const results = await db
      .select({
        subscription: subscriptions,
        service: services,
      })
      .from(subscriptions)
      .leftJoin(services, eq(subscriptions.serviceId, services.id))
      .where(eq(subscriptions.userId, userId))
      .orderBy(desc(subscriptions.createdAt));

    return results.map(({ subscription, service }) => ({
      ...subscription,
      service,
    }));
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
    const subscriptionData = {
      ...insertSubscription,
      paidAmount: "0",
      paidInstallments: 0,
      status: "pending"
    };
    
    const [subscription] = await db
      .insert(subscriptions)
      .values(subscriptionData)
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

  async suspendOverdueSubscriptions(): Promise<{ suspended: number; subscriptions: Subscription[]; skipped: number; errors: string[] }> {
    // Get all active subscriptions with their services
    const activeSubscriptions = await db
      .select({
        subscription: subscriptions,
        service: services,
      })
      .from(subscriptions)
      .leftJoin(services, eq(subscriptions.serviceId, services.id))
      .where(eq(subscriptions.status, "active"));

    const suspendedSubscriptions: Subscription[] = [];
    const errors: string[] = [];
    let skipped = 0;
    const now = new Date();

    for (const { subscription, service } of activeSubscriptions) {
      try {
        // Validate service exists
        if (!service) {
          skipped++;
          errors.push(`Subscription ${subscription.id}: Service not found`);
          continue;
        }

        // Validate nextPaymentDate is valid
        if (!subscription.nextPaymentDate) {
          skipped++;
          errors.push(`Subscription ${subscription.id}: Missing nextPaymentDate`);
          continue;
        }

        const nextPaymentDate = new Date(subscription.nextPaymentDate);
        
        // Validate date is valid
        if (isNaN(nextPaymentDate.getTime())) {
          skipped++;
          errors.push(`Subscription ${subscription.id}: Invalid nextPaymentDate`);
          continue;
        }

        // Calculate cutoff date: nextPaymentDate + gracePeriodDays
        const cutoffDate = new Date(nextPaymentDate);
        cutoffDate.setDate(cutoffDate.getDate() + service.gracePeriodDays);

        // If current date is past cutoff date, suspend the subscription
        if (now > cutoffDate) {
          const [suspended] = await db
            .update(subscriptions)
            .set({
              status: "suspended",
              suspendedAt: now,
            })
            .where(eq(subscriptions.id, subscription.id))
            .returning();

          if (suspended) {
            suspendedSubscriptions.push(suspended);
          }
        }
      } catch (error: any) {
        skipped++;
        errors.push(`Subscription ${subscription.id}: ${error.message}`);
      }
    }

    return {
      suspended: suspendedSubscriptions.length,
      subscriptions: suspendedSubscriptions,
      skipped,
      errors,
    };
  }

  async reactivateSubscription(subscriptionId: string): Promise<Subscription> {
    // First check if subscription exists and is suspended
    const [existing] = await db
      .select()
      .from(subscriptions)
      .where(eq(subscriptions.id, subscriptionId));

    if (!existing) {
      throw new Error("Subscription not found");
    }

    if (existing.status !== "suspended") {
      throw new Error(`Cannot reactivate subscription with status: ${existing.status}. Only suspended subscriptions can be reactivated.`);
    }

    // Reactivate the subscription
    const [subscription] = await db
      .update(subscriptions)
      .set({
        status: "active",
        suspendedAt: null,
      })
      .where(eq(subscriptions.id, subscriptionId))
      .returning();

    return subscription;
  }

  async getSubscriptionsNeedingReminder(daysBefore: number = 3): Promise<Array<{
    subscription: Subscription;
    service: Service;
    user: User;
  }>> {
    const now = new Date();
    const targetDate = new Date(now);
    targetDate.setDate(targetDate.getDate() + daysBefore);
    
    // Get all active subscriptions with their services and users
    const results = await db
      .select({
        subscription: subscriptions,
        service: services,
        user: users,
      })
      .from(subscriptions)
      .leftJoin(services, eq(subscriptions.serviceId, services.id))
      .leftJoin(users, eq(subscriptions.userId, users.id))
      .where(eq(subscriptions.status, "active"));

    const subscriptionsNeedingReminder = [];

    for (const { subscription, service, user } of results) {
      if (!subscription.nextPaymentDate || !service || !user) {
        continue;
      }

      const nextPaymentDate = new Date(subscription.nextPaymentDate);
      
      if (isNaN(nextPaymentDate.getTime())) {
        continue;
      }

      const daysUntilPayment = Math.ceil((nextPaymentDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
      
      if (daysUntilPayment <= daysBefore && daysUntilPayment >= 0) {
        subscriptionsNeedingReminder.push({
          subscription,
          service,
          user,
        });
      }
    }

    return subscriptionsNeedingReminder;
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

      // Get existing payments for this subscription to check current period
      const existingPayments = await tx
        .select()
        .from(payments)
        .where(eq(payments.subscriptionId, subscriptionId))
        .orderBy(desc(payments.paymentDate));

      // Calculate current period boundaries based on subscription start date and paid installments
      // This ensures the period is consistent regardless of when nextPaymentDate was advanced
      const subscriptionStart = new Date(subscription.createdAt);
      const currentPeriodIndex = subscription.paidInstallments; // The period we're currently in
      
      // Helper function to advance date by frequency
      const advanceDateByFrequency = (date: Date, periods: number): void => {
        const freq = subscription.frequency.toLowerCase();
        if (freq === "mensual" || freq === "monthly") {
          date.setMonth(date.getMonth() + periods);
        } else if (freq === "quincenal" || freq === "biweekly") {
          date.setDate(date.getDate() + (periods * 15));
        } else if (freq === "semanal" || freq === "weekly") {
          date.setDate(date.getDate() + (periods * 7));
        } else if (freq === "diaria" || freq === "daily") {
          date.setDate(date.getDate() + periods);
        } else if (freq === "anual" || freq === "yearly") {
          date.setFullYear(date.getFullYear() + periods);
        } else {
          throw new Error(`Unsupported payment frequency: ${subscription.frequency}`);
        }
      };
      
      // Calculate period start: createdAt + (paidInstallments * frequency)
      const periodStart = new Date(subscriptionStart);
      advanceDateByFrequency(periodStart, currentPeriodIndex);
      
      // Calculate period end: createdAt + ((paidInstallments + 1) * frequency)
      const periodEnd = new Date(subscriptionStart);
      advanceDateByFrequency(periodEnd, currentPeriodIndex + 1);

      // Check if there's already a payment in the current period
      const hasPaymentInCurrentPeriod = existingPayments.some(p => {
        const paymentDate = new Date(p.paymentDate);
        return paymentDate >= periodStart && paymentDate < periodEnd;
      });

      // Create payment
      const [payment] = await tx
        .insert(payments)
        .values({
          subscriptionId,
          amount,
          status: "completed",
        })
        .returning();

      // Calculate new paid amount using precise decimal arithmetic
      const newPaidAmountNum = Math.min(
        Math.round((currentPaid + paymentAmount) * 100) / 100,
        Math.round(totalAmount * 100) / 100
      );
      const newPaidAmount = newPaidAmountNum.toString();
      
      // Determine new status - completed when paid amount >= total amount
      const newStatus = newPaidAmountNum >= totalAmount ? "completed" : "active";
      
      // Calculate new paidInstallments
      let newPaidInstallments = subscription.paidInstallments;
      let nextDate = new Date(subscription.nextPaymentDate);
      
      if (newStatus === "completed") {
        // If payment completes the subscription, set to totalInstallments
        newPaidInstallments = subscription.totalInstallments;
        // Set nextPaymentDate to current payment date as sentinel (indicates no future payments)
        nextDate = new Date(payment.paymentDate);
      } else if (!hasPaymentInCurrentPeriod && newPaidInstallments < subscription.totalInstallments) {
        // Only increment if this is the first payment in the current period
        newPaidInstallments = subscription.paidInstallments + 1;
        
        // Clamp to totalInstallments to prevent overflow
        newPaidInstallments = Math.min(newPaidInstallments, subscription.totalInstallments);
        
        // Advance next payment date to next period
        advanceDateByFrequency(nextDate, 1);
      }

      // Update subscription
      const [updatedSubscription] = await tx
        .update(subscriptions)
        .set({
          paidAmount: newPaidAmount,
          paidInstallments: newPaidInstallments,
          nextPaymentDate: nextDate,
          status: newStatus,
        })
        .where(eq(subscriptions.id, subscriptionId))
        .returning();

      return { payment, subscription: updatedSubscription };
    });
  }

  async processManualPayment(
    subscriptionId: string, 
    amount: string, 
    paymentMethod: string, 
    paymentDate?: Date, 
    transactionId?: string,
    notes?: string
  ): Promise<{ payment: Payment; subscription: Subscription }> {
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

      // Create payment with specified method and date
      const [payment] = await tx
        .insert(payments)
        .values({
          subscriptionId,
          amount,
          status: "completed",
          paymentMethod: paymentMethod,
          transactionId: transactionId || null,
          paymentDate: paymentDate || new Date(),
          notes: notes || null,
        })
        .returning();

      // Calculate new paid amount
      const newPaidAmountNum = Math.min(
        Math.round((currentPaid + paymentAmount) * 100) / 100,
        Math.round(totalAmount * 100) / 100
      );
      const newPaidAmount = newPaidAmountNum.toString();
      
      // Determine new status
      const newStatus = newPaidAmountNum >= totalAmount ? "completed" : "active";
      
      // Calculate new paidInstallments
      // For manual payments, use a pragmatic approach:
      // Calculate theoretical installment value
      const installmentValue = totalAmount / subscription.totalInstallments;
      
      // Count how many installments the new total paid amount covers
      // Add 0.5% tolerance for rounding errors (e.g., 33.33 vs 33.333...)
      const tolerance = installmentValue * 0.005;
      const installmentsCovered = (newPaidAmountNum + tolerance) / installmentValue;
      
      // Use floor to get complete installments only
      const calculatedInstallments = Math.floor(installmentsCovered);
      
      // Never decrease installments - use max with current value
      // If completed, set to total installments
      // Otherwise cap at total installments
      let newPaidInstallments;
      if (newStatus === "completed") {
        newPaidInstallments = subscription.totalInstallments;
      } else {
        newPaidInstallments = Math.min(
          Math.max(calculatedInstallments, subscription.paidInstallments),
          subscription.totalInstallments - 1 // Leave at least one installment unpaid if not completed
        );
      }
      
      // Calculate how many periods to advance the date
      const installmentsToAdvance = newPaidInstallments - subscription.paidInstallments;
      
      // Helper function to advance date by frequency
      const advanceDateByFrequency = (date: Date, periods: number): void => {
        if (periods <= 0) return; // Don't advance if no new installments
        
        const freq = subscription.frequency.toLowerCase();
        if (freq === "mensual" || freq === "monthly") {
          date.setMonth(date.getMonth() + periods);
        } else if (freq === "quincenal" || freq === "biweekly") {
          date.setDate(date.getDate() + (periods * 15));
        } else if (freq === "semanal" || freq === "weekly") {
          date.setDate(date.getDate() + (periods * 7));
        } else if (freq === "diaria" || freq === "daily") {
          date.setDate(date.getDate() + periods);
        } else if (freq === "trimestral" || freq === "quarterly") {
          date.setMonth(date.getMonth() + (periods * 3));
        } else if (freq === "semestral" || freq === "semiannually") {
          date.setMonth(date.getMonth() + (periods * 6));
        } else if (freq === "anual" || freq === "yearly") {
          date.setFullYear(date.getFullYear() + periods);
        } else {
          throw new Error(`Unsupported payment frequency: ${subscription.frequency}`);
        }
      };
      
      // Calculate next payment date
      let nextDate = new Date(subscription.nextPaymentDate);
      if (newStatus === "completed") {
        nextDate = new Date(payment.paymentDate);
      } else {
        // Advance by the number of installments actually credited
        advanceDateByFrequency(nextDate, installmentsToAdvance);
      }

      // Update subscription
      const [updatedSubscription] = await tx
        .update(subscriptions)
        .set({
          paidAmount: newPaidAmount,
          paidInstallments: newPaidInstallments,
          nextPaymentDate: nextDate,
          status: newStatus,
        })
        .where(eq(subscriptions.id, subscriptionId))
        .returning();

      return { payment, subscription: updatedSubscription };
    });
  }

  // Payment method storage
  async getPaymentMethodsByUserId(userId: string): Promise<PaymentMethod[]> {
    return await db
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.userId, userId))
      .orderBy(desc(paymentMethods.isDefault), desc(paymentMethods.createdAt));
  }

  async getPaymentMethodById(id: string): Promise<PaymentMethod | undefined> {
    const [paymentMethod] = await db
      .select()
      .from(paymentMethods)
      .where(eq(paymentMethods.id, id));
    return paymentMethod || undefined;
  }

  async createPaymentMethod(insertPaymentMethod: InsertPaymentMethod): Promise<PaymentMethod> {
    const [paymentMethod] = await db
      .insert(paymentMethods)
      .values(insertPaymentMethod)
      .returning();
    return paymentMethod;
  }

  async updatePaymentMethod(id: string, updates: Partial<PaymentMethod>): Promise<PaymentMethod> {
    const [paymentMethod] = await db
      .update(paymentMethods)
      .set(updates)
      .where(eq(paymentMethods.id, id))
      .returning();
    return paymentMethod;
  }

  async deletePaymentMethod(id: string): Promise<void> {
    await db.delete(paymentMethods).where(eq(paymentMethods.id, id));
  }

  async setDefaultPaymentMethod(userId: string, paymentMethodId: string): Promise<void> {
    await db.transaction(async (tx) => {
      await tx
        .update(paymentMethods)
        .set({ isDefault: false })
        .where(eq(paymentMethods.userId, userId));

      await tx
        .update(paymentMethods)
        .set({ isDefault: true })
        .where(eq(paymentMethods.id, paymentMethodId));
    });
  }

  // System config methods
  async getSystemConfig(key: string): Promise<SystemConfig | undefined> {
    const [config] = await db
      .select()
      .from(systemConfig)
      .where(eq(systemConfig.key, key));
    return config || undefined;
  }

  async setSystemConfig(key: string, value: string, updatedBy?: string): Promise<SystemConfig> {
    const existing = await this.getSystemConfig(key);
    
    if (existing) {
      const [config] = await db
        .update(systemConfig)
        .set({ value, updatedBy, updatedAt: new Date() })
        .where(eq(systemConfig.key, key))
        .returning();
      return config;
    } else {
      const [config] = await db
        .insert(systemConfig)
        .values({ key, value, updatedBy })
        .returning();
      return config;
    }
  }

  async getAllSystemConfigs(): Promise<SystemConfig[]> {
    const configs = await db.select().from(systemConfig);
    return configs;
  }

  async getAvailableConsecutives(serviceId?: string): Promise<string[]> {
    let digits = 4;
    
    if (serviceId) {
      const service = await this.getServiceById(serviceId);
      digits = service?.consecutiveDigits || 4;
    } else {
      const config = await this.getSystemConfig('consecutiveDigits');
      digits = config ? parseInt(config.value) : 4;
    }
    
    const assigned = await this.getAssignedConsecutives(serviceId);
    const assignedSet = new Set(assigned);
    
    const min = Math.pow(10, digits - 1);
    const max = Math.pow(10, digits) - 1;
    
    const available: string[] = [];
    for (let i = min; i <= max; i++) {
      const consecutive = i.toString().padStart(digits, '0');
      if (!assignedSet.has(consecutive)) {
        available.push(consecutive);
      }
    }
    
    return available;
  }

  async getAssignedConsecutives(serviceId?: string): Promise<string[]> {
    let query = db
      .select({ consecutive: subscriptions.consecutive })
      .from(subscriptions);
    
    if (serviceId) {
      query = query.where(eq(subscriptions.serviceId, serviceId));
    }
    
    const results = await query;
    
    return results.map(r => r.consecutive!).filter(Boolean);
  }

  // Role methods
  async getAllRoles(): Promise<Role[]> {
    return await db.select().from(roles).orderBy(roles.name);
  }

  async getRoleById(id: string): Promise<Role | undefined> {
    const [role] = await db.select().from(roles).where(eq(roles.id, id));
    return role || undefined;
  }

  async getRoleByName(name: string): Promise<Role | undefined> {
    const [role] = await db.select().from(roles).where(eq(roles.name, name));
    return role || undefined;
  }

  async createRole(insertRole: InsertRole): Promise<Role> {
    const [role] = await db.insert(roles).values(insertRole).returning();
    return role;
  }

  async updateRole(id: string, updates: Partial<InsertRole>): Promise<Role> {
    const [role] = await db
      .update(roles)
      .set(updates)
      .where(eq(roles.id, id))
      .returning();
    return role;
  }

  async deleteRole(id: string): Promise<void> {
    await db.delete(roles).where(eq(roles.id, id));
  }

  // Permission methods
  async getAllPermissions(): Promise<Permission[]> {
    return await db.select().from(permissions).orderBy(permissions.resource, permissions.action);
  }

  async getPermissionById(id: string): Promise<Permission | undefined> {
    const [permission] = await db.select().from(permissions).where(eq(permissions.id, id));
    return permission || undefined;
  }

  async getPermissionsByRole(roleId: string): Promise<Permission[]> {
    const results = await db
      .select({ permission: permissions })
      .from(rolePermissions)
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(rolePermissions.roleId, roleId));
    
    return results.map(r => r.permission);
  }

  async assignPermissionToRole(roleId: string, permissionId: string): Promise<RolePermission> {
    const [rolePermission] = await db
      .insert(rolePermissions)
      .values({ roleId, permissionId })
      .returning();
    return rolePermission;
  }

  async removePermissionFromRole(roleId: string, permissionId: string): Promise<void> {
    await db
      .delete(rolePermissions)
      .where(and(
        eq(rolePermissions.roleId, roleId),
        eq(rolePermissions.permissionId, permissionId)
      ));
  }

  // User Role methods
  async getUserRoles(userId: string): Promise<Role[]> {
    const results = await db
      .select({ role: roles })
      .from(userRoles)
      .innerJoin(roles, eq(userRoles.roleId, roles.id))
      .where(eq(userRoles.userId, userId));
    
    return results.map(r => r.role);
  }

  async assignRoleToUser(userId: string, roleId: string, assignedBy?: string): Promise<UserRole> {
    const [userRole] = await db
      .insert(userRoles)
      .values({ userId, roleId, assignedBy })
      .returning();
    return userRole;
  }

  async removeRoleFromUser(userId: string, roleId: string): Promise<void> {
    await db
      .delete(userRoles)
      .where(and(
        eq(userRoles.userId, userId),
        eq(userRoles.roleId, roleId)
      ));
  }

  // Work Center methods
  async getAllWorkCenters(): Promise<Array<WorkCenter & { responsible: User | null }>> {
    const results = await db
      .select({
        workCenter: workCenters,
        responsible: users,
      })
      .from(workCenters)
      .leftJoin(users, eq(workCenters.responsibleId, users.id));
    
    return results.map(r => ({
      ...r.workCenter,
      responsible: r.responsible,
    }));
  }

  async getWorkCenterById(id: string): Promise<WorkCenter | undefined> {
    const [workCenter] = await db
      .select()
      .from(workCenters)
      .where(eq(workCenters.id, id));
    return workCenter || undefined;
  }

  async createWorkCenter(insertWorkCenter: InsertWorkCenter): Promise<WorkCenter> {
    const [workCenter] = await db
      .insert(workCenters)
      .values(insertWorkCenter)
      .returning();
    return workCenter;
  }

  async updateWorkCenter(id: string, updates: Partial<InsertWorkCenter>): Promise<WorkCenter> {
    const [workCenter] = await db
      .update(workCenters)
      .set(updates)
      .where(eq(workCenters.id, id))
      .returning();
    return workCenter;
  }

  async deleteWorkCenter(id: string): Promise<void> {
    await db
      .delete(workCenters)
      .where(eq(workCenters.id, id));
  }

  // Salesperson methods
  async getAllSalespeople(): Promise<Array<Salesperson & { user: User | null; workCenter: WorkCenter | null }>> {
    const results = await db
      .select({
        salesperson: salespeople,
        user: users,
        workCenter: workCenters,
      })
      .from(salespeople)
      .leftJoin(users, eq(salespeople.userId, users.id))
      .leftJoin(workCenters, eq(salespeople.workCenterId, workCenters.id));
    
    return results.map(r => ({
      ...r.salesperson,
      user: r.user,
      workCenter: r.workCenter,
    }));
  }

  async getSalespersonById(id: string): Promise<Salesperson | undefined> {
    const [salesperson] = await db
      .select()
      .from(salespeople)
      .where(eq(salespeople.id, id));
    return salesperson || undefined;
  }

  async getSalespersonByUserId(userId: string): Promise<Salesperson | undefined> {
    const [salesperson] = await db
      .select()
      .from(salespeople)
      .where(eq(salespeople.userId, userId));
    return salesperson || undefined;
  }

  async getSalespersonByWorkCenter(workCenterId: string): Promise<Array<Salesperson & { user: User | null }>> {
    const results = await db
      .select({
        salesperson: salespeople,
        user: users,
      })
      .from(salespeople)
      .leftJoin(users, eq(salespeople.userId, users.id))
      .where(eq(salespeople.workCenterId, workCenterId));
    
    return results.map(r => ({
      ...r.salesperson,
      user: r.user,
    }));
  }

  async createSalesperson(insertSalesperson: InsertSalesperson): Promise<Salesperson> {
    const [salesperson] = await db
      .insert(salespeople)
      .values(insertSalesperson)
      .returning();
    return salesperson;
  }

  async updateSalesperson(id: string, updates: Partial<InsertSalesperson>): Promise<Salesperson> {
    const [salesperson] = await db
      .update(salespeople)
      .set(updates)
      .where(eq(salespeople.id, id))
      .returning();
    return salesperson;
  }

  async deleteSalesperson(id: string): Promise<void> {
    await db
      .delete(salespeople)
      .where(eq(salespeople.id, id));
  }

  async resetAllCustomerData(): Promise<void> {
    await db.transaction(async (tx) => {
      await tx.delete(payments);
      await tx.delete(paymentMethods);
      await tx.delete(subscriptions);
      await tx.delete(verificationTokens);
      await tx.delete(sessions);
      await tx.delete(users);
    });
  }
}

export const storage = new DatabaseStorage();
