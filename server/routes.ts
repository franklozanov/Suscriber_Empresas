import type { Express, Request } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertServiceSchema, insertSubscriptionSchema, updateSubscriptionSchema, processPaymentSchema, insertPaymentMethodSchema, insertUserSchema, loginSchema, insertRoleSchema, insertPermissionSchema, type User, type InsertAuditLog } from "@shared/schema";
import { authenticateUser, generateToken, requireAnyPermission, type AuthRequest } from "./middleware/authMiddleware";
import bcrypt from "bcrypt";
import { nanoid } from "nanoid";
import { sendVerificationEmail, sendWelcomeEmail, sendPaymentReminderEmail } from "./services/emailService";

async function createAuditLog(
  userId: string | null,
  action: string,
  resource: string,
  resourceId: string | null,
  details: string | null,
  req: Request
) {
  try {
    const ipAddress = (req.headers['x-forwarded-for'] as string || req.socket.remoteAddress || '').split(',')[0].trim();
    const userAgent = req.headers['user-agent'] || null;

    await storage.createAuditLog({
      userId,
      action,
      resource,
      resourceId,
      details,
      ipAddress,
      userAgent,
    });
  } catch (error) {
    console.error('Failed to create audit log:', error);
  }
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.post("/api/auth/register", async (req, res) => {
    try {
      const validatedData = insertUserSchema.parse(req.body);

      const existingUser = await storage.getUserByEmail(validatedData.email);
      if (existingUser) {
        return res.status(400).json({ error: "El email ya está registrado" });
      }

      const existingDocument = await storage.getUserByDocumentNumber(validatedData.documentNumber);
      if (existingDocument) {
        return res.status(400).json({ error: "El número de documento ya está registrado" });
      }

      const hashedPassword = await bcrypt.hash(validatedData.password, 10);

      const user = await storage.createUser({
        documentType: validatedData.documentType,
        documentNumber: validatedData.documentNumber,
        fullName: validatedData.fullName,
        phone: validatedData.phone,
        email: validatedData.email,
        password: hashedPassword,
        role: validatedData.role || "user",
        status: validatedData.status || "activo",
        whatsappConsent: validatedData.whatsappConsent,
        emailConsent: validatedData.emailConsent,
      });

      const verificationToken = nanoid(32);
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      await storage.createVerificationToken({
        userId: user.id,
        token: verificationToken,
        type: "email_verification",
        expiresAt,
      });

      try {
        await sendVerificationEmail(user.email, verificationToken, user.fullName);
      } catch (emailError) {
        console.error("Email sending failed (non-critical):", emailError);
      }

      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      await storage.invalidateUserSessions(user.id);

      const sessionExpiresAt = new Date();
      sessionExpiresAt.setDate(sessionExpiresAt.getDate() + 7);

      await storage.createActiveSession({
        userId: user.id,
        sessionToken: token,
        deviceFingerprint: req.headers['user-agent'] || null,
        ipAddress: req.ip || req.connection.remoteAddress || null,
        userAgent: req.headers['user-agent'] || null,
        isValid: true,
        expiresAt: sessionExpiresAt,
      });

      res.cookie('auth_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      const verificationUrl = `${process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : 'http://localhost:5000'}/verify-email?token=${verificationToken}`;

      res.status(201).json({
        message: "Usuario registrado exitosamente. Por favor verifica tu email.",
        user: {
          id: user.id,
          documentType: user.documentType,
          documentNumber: user.documentNumber,
          fullName: user.fullName,
          phone: user.phone,
          email: user.email,
          role: user.role,
          emailVerified: user.emailVerified,
          whatsappConsent: user.whatsappConsent,
          emailConsent: user.emailConsent,
        },
        verificationUrl,
      });
    } catch (error: any) {
      console.error("Registration error:", error);
      res.status(400).json({ error: error.message || "Error al registrar usuario" });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const validatedData = loginSchema.parse(req.body);

      const user = await storage.getUserByEmail(validatedData.email);
      if (!user) {
        return res.status(401).json({ error: "Credenciales inválidas" });
      }

      const isValidPassword = await bcrypt.compare(validatedData.password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Credenciales inválidas" });
      }

      const token = generateToken({
        userId: user.id,
        email: user.email,
        role: user.role,
      });

      await storage.invalidateUserSessions(user.id);

      const sessionExpiresAt = new Date();
      sessionExpiresAt.setDate(sessionExpiresAt.getDate() + 7);

      await storage.createActiveSession({
        userId: user.id,
        sessionToken: token,
        deviceFingerprint: req.headers['user-agent'] || null,
        ipAddress: req.ip || req.connection.remoteAddress || null,
        userAgent: req.headers['user-agent'] || null,
        isValid: true,
        expiresAt: sessionExpiresAt,
      });

      res.cookie('auth_token', token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        maxAge: 7 * 24 * 60 * 60 * 1000,
      });

      await createAuditLog(
        user.id,
        'login',
        'auth',
        user.id,
        `Usuario ${user.email} inició sesión`,
        req
      );

      res.json({
        message: "Inicio de sesión exitoso",
        user: {
          id: user.id,
          documentType: user.documentType,
          documentNumber: user.documentNumber,
          fullName: user.fullName,
          phone: user.phone,
          email: user.email,
          role: user.role,
          emailVerified: user.emailVerified,
          whatsappConsent: user.whatsappConsent,
          emailConsent: user.emailConsent,
        },
        sessionId: token.substring(0, 10),
      });
    } catch (error: any) {
      console.error("Login error:", error);
      res.status(400).json({ error: error.message || "Error al iniciar sesión" });
    }
  });

  app.post("/api/auth/verify-password", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const { password } = req.body;
      if (!password) {
        return res.status(400).json({ error: "Contraseña requerida" });
      }

      const user = await storage.getUser(req.user.id);
      if (!user) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      
      res.json({ valid: isValidPassword });
    } catch (error: any) {
      console.error("Password verification error:", error);
      res.status(500).json({ error: error.message || "Error al verificar contraseña" });
    }
  });

  app.post("/api/auth/verify-email", async (req, res) => {
    try {
      const { token } = req.body;

      if (!token) {
        return res.status(400).json({ error: "Token requerido" });
      }

      const verificationToken = await storage.getVerificationToken(token);

      if (!verificationToken) {
        return res.status(400).json({ error: "Token inválido" });
      }

      if (new Date() > new Date(verificationToken.expiresAt)) {
        await storage.deleteVerificationToken(token);
        return res.status(400).json({ error: "Token expirado" });
      }

      if (verificationToken.type !== "email_verification") {
        return res.status(400).json({ error: "Token inválido" });
      }

      const user = await storage.getUser(verificationToken.userId);
      if (!user) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }

      if (user.emailVerified) {
        await storage.deleteVerificationToken(token);
        return res.status(400).json({ error: "El email ya está verificado" });
      }

      await storage.updateUser(user.id, { emailVerified: true });
      await storage.deleteVerificationToken(token);

      try {
        await sendWelcomeEmail(user.email, user.fullName);
      } catch (emailError) {
        console.error("Welcome email sending failed (non-critical):", emailError);
      }

      res.json({ message: "Email verificado exitosamente" });
    } catch (error: any) {
      console.error("Email verification error:", error);
      res.status(500).json({ error: error.message || "Error al verificar email" });
    }
  });

  app.get("/api/auth/me", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      res.json({
        user: {
          id: req.user.id,
          email: req.user.email,
          role: req.user.role,
          emailVerified: req.user.emailVerified,
          inactivityTimeout: req.user.inactivityTimeout,
          roles: req.user.roles,
          permissions: req.user.permissions,
        }
      });
    } catch (error: any) {
      console.error("Get user error:", error);
      res.status(500).json({ error: error.message || "Error al obtener usuario" });
    }
  });

  app.post("/api/auth/logout", async (req, res) => {
    try {
      const token = req.cookies?.auth_token;
      
      if (token) {
        await storage.invalidateSession(token);
      }
      
      res.clearCookie('auth_token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
      });
      
      res.json({ message: "Sesión cerrada exitosamente" });
    } catch (error: any) {
      console.error("Logout error:", error);
      res.clearCookie('auth_token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
      });
      res.json({ message: "Sesión cerrada exitosamente" });
    }
  });

  app.patch("/api/auth/inactivity-timeout", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const { inactivityTimeout } = req.body;
      
      if (typeof inactivityTimeout !== 'number' || inactivityTimeout < 0) {
        return res.status(400).json({ error: "El tiempo de inactividad debe ser un número mayor o igual a 0" });
      }

      await storage.updateUser(req.user.id, { inactivityTimeout });

      res.json({ 
        message: "Configuración de inactividad actualizada",
        inactivityTimeout 
      });
    } catch (error: any) {
      console.error("Update inactivity timeout error:", error);
      res.status(500).json({ error: error.message || "Error al actualizar configuración" });
    }
  });

  app.post("/api/auth/resend-verification", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const user = await storage.getUser(req.user.id);
      if (!user) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }

      if (user.emailVerified) {
        return res.status(400).json({ error: "El email ya está verificado" });
      }

      const verificationToken = nanoid(32);
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 24);

      await storage.createVerificationToken({
        userId: user.id,
        token: verificationToken,
        type: "email_verification",
        expiresAt,
      });

      try {
        await sendVerificationEmail(user.email, verificationToken, user.fullName);
      } catch (emailError) {
        console.error("Email sending failed (non-critical):", emailError);
      }

      const verificationUrl = `${process.env.REPLIT_DEV_DOMAIN ? `https://${process.env.REPLIT_DEV_DOMAIN}` : 'http://localhost:5000'}/verify-email?token=${verificationToken}`;

      res.json({ 
        message: "Email de verificación reenviado exitosamente",
        verificationUrl 
      });
    } catch (error: any) {
      console.error("Resend verification error:", error);
      res.status(500).json({ error: error.message || "Error al reenviar verificación" });
    }
  });

  // Admin routes
  app.get("/api/admin/stats", authenticateUser, requireAnyPermission(['reports:read', 'users:read']), async (req: AuthRequest, res) => {
    try {
      const { db } = await import("./db");
      const { users, services, subscriptions, payments } = await import("@shared/schema");
      const { sql, gte, lte, and, desc, count, sum, eq, inArray, lt } = await import("drizzle-orm");

      const allServices = await storage.getAllServices();
      
      const [usersCount] = await db.select({ count: count() }).from(users);
      
      const [clientsCount] = await db
        .select({ count: count() })
        .from(users)
        .where(eq(users.role, 'user'));
      
      const activeClientsResult = await db
        .select({ userId: subscriptions.userId })
        .from(subscriptions)
        .where(
          and(
            eq(subscriptions.status, 'active'),
            eq(users.role, 'user')
          )
        )
        .innerJoin(users, eq(users.id, subscriptions.userId))
        .groupBy(subscriptions.userId);
      
      const activeClientsCount = activeClientsResult.length;
      
      const [subscriptionsCount] = await db.select({ count: count() }).from(subscriptions);
      
      const [activeSubscriptionsCount] = await db
        .select({ count: count() })
        .from(subscriptions)
        .where(eq(subscriptions.status, 'active'));
      
      const [paymentsCount] = await db.select({ count: count() }).from(payments);
      
      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
      
      const [monthlyRevenueResult] = await db
        .select({ total: sum(payments.amount) })
        .from(payments)
        .where(
          and(
            gte(payments.paymentDate, firstDayOfMonth),
            lte(payments.paymentDate, lastDayOfMonth)
          )
        );
      
      const allSubscriptions = await db
        .select({
          totalAmount: subscriptions.totalAmount,
          paidAmount: subscriptions.paidAmount,
          status: subscriptions.status,
          nextPaymentDate: subscriptions.nextPaymentDate,
        })
        .from(subscriptions);
      
      let pendingPaymentsAmount = 0;
      let pendingSubscriptionsCount = 0;
      let overdueAmount = 0;
      let overdueSubscriptionsCount = 0;
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      allSubscriptions.forEach(sub => {
        if (sub.status !== 'completed' && sub.status !== 'canceled') {
          const remaining = parseFloat(sub.totalAmount) - parseFloat(sub.paidAmount);
          if (remaining > 0) {
            pendingPaymentsAmount += remaining;
            pendingSubscriptionsCount++;
            
            if (sub.status === 'active' && sub.nextPaymentDate) {
              const nextPayment = new Date(sub.nextPaymentDate);
              nextPayment.setHours(0, 0, 0, 0);
              if (nextPayment < today) {
                overdueAmount += remaining;
                overdueSubscriptionsCount++;
              }
            }
          }
        }
      });
      
      const recentSubscriptions = await db
        .select({
          id: subscriptions.id,
          subscriptionCode: subscriptions.subscriptionCode,
          userId: subscriptions.userId,
          serviceId: subscriptions.serviceId,
          totalAmount: subscriptions.totalAmount,
          paidAmount: subscriptions.paidAmount,
          status: subscriptions.status,
          createdAt: subscriptions.createdAt,
        })
        .from(subscriptions)
        .orderBy(desc(subscriptions.createdAt))
        .limit(10);

      const userIds = Array.from(new Set(recentSubscriptions.map(s => s.userId)));
      const usersData = userIds.length > 0 ? await db
        .select({
          id: users.id,
          fullName: users.fullName,
          email: users.email,
        })
        .from(users)
        .where(inArray(users.id, userIds)) : [];
      
      const usersMap = new Map(usersData.map(u => [u.id, u]));

      const servicesMap = new Map(allServices.map(s => [s.id, s]));

      const recentActivity = recentSubscriptions.map(sub => ({
        id: sub.id,
        subscriptionCode: sub.subscriptionCode,
        userName: usersMap.get(sub.userId)?.fullName || 'Usuario desconocido',
        userEmail: usersMap.get(sub.userId)?.email || '',
        serviceName: servicesMap.get(sub.serviceId)?.name || 'Servicio desconocido',
        amount: sub.totalAmount,
        paidAmount: sub.paidAmount,
        status: sub.status,
        createdAt: sub.createdAt,
      }));

      const next30Days = new Date();
      next30Days.setDate(today.getDate() + 30);

      const upcomingPaymentsSubs = await db
        .select({
          id: subscriptions.id,
          subscriptionCode: subscriptions.subscriptionCode,
          userId: subscriptions.userId,
          serviceId: subscriptions.serviceId,
          totalAmount: subscriptions.totalAmount,
          paidAmount: subscriptions.paidAmount,
          nextPaymentDate: subscriptions.nextPaymentDate,
        })
        .from(subscriptions)
        .where(
          and(
            gte(subscriptions.nextPaymentDate, today),
            lte(subscriptions.nextPaymentDate, next30Days),
            sql`${subscriptions.status} = 'active'`
          )
        )
        .orderBy(subscriptions.nextPaymentDate)
        .limit(10);

      const upcomingUserIds = Array.from(new Set(upcomingPaymentsSubs.map(s => s.userId)));
      const upcomingUsersData = upcomingUserIds.length > 0 ? await db
        .select({
          id: users.id,
          fullName: users.fullName,
          email: users.email,
        })
        .from(users)
        .where(inArray(users.id, upcomingUserIds)) : [];
      
      const upcomingUsersMap = new Map(upcomingUsersData.map(u => [u.id, u]));

      const upcomingPayments = upcomingPaymentsSubs.map(sub => {
        const remaining = parseFloat(sub.totalAmount) - parseFloat(sub.paidAmount);
        return {
          id: sub.id,
          subscriptionCode: sub.subscriptionCode,
          userName: upcomingUsersMap.get(sub.userId)?.fullName || 'Usuario desconocido',
          userEmail: upcomingUsersMap.get(sub.userId)?.email || '',
          serviceName: servicesMap.get(sub.serviceId)?.name || 'Servicio desconocido',
          nextPaymentDate: sub.nextPaymentDate,
          remainingAmount: remaining.toString(),
        };
      });
      
      res.json({
        totalUsers: usersCount.count,
        totalClients: clientsCount.count,
        activeClients: activeClientsCount,
        totalServices: allServices.length,
        totalSubscriptions: subscriptionsCount.count,
        activeSubscriptions: activeSubscriptionsCount.count,
        totalPayments: paymentsCount.count,
        pendingPaymentsAmount: pendingPaymentsAmount.toFixed(2),
        pendingSubscriptionsCount: pendingSubscriptionsCount,
        overdueAmount: overdueAmount.toFixed(2),
        overdueSubscriptionsCount: overdueSubscriptionsCount,
        monthlyRevenue: monthlyRevenueResult?.total || "0",
        recentActivity,
        upcomingPayments
      });
    } catch (error: any) {
      console.error("Get admin stats error:", error);
      res.status(500).json({ error: error.message || "Error al obtener estadísticas" });
    }
  });

  app.get("/api/dashboard/super-admin", authenticateUser, requireAnyPermission(['reports:read']), async (req: AuthRequest, res) => {
    try {
      const { db } = await import("./db");
      const { workCenters, subscriptions, payments, services } = await import("@shared/schema");
      const { sql, gte, lte, and, desc, count, sum, eq } = await import("drizzle-orm");

      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

      const centersRanking = await db
        .select({
          centerId: subscriptions.workCenterId,
          totalRevenue: sum(payments.amount),
          subscriptionsCount: count(subscriptions.id),
        })
        .from(subscriptions)
        .leftJoin(payments, eq(payments.subscriptionId, subscriptions.id))
        .where(
          and(
            gte(payments.paymentDate, firstDayOfMonth),
            lte(payments.paymentDate, lastDayOfMonth)
          )
        )
        .groupBy(subscriptions.workCenterId);

      const centerIds = centersRanking.map(r => r.centerId).filter(Boolean) as string[];
      const centersData = centerIds.length > 0 ? await db
        .select()
        .from(workCenters)
        .where(sql`${workCenters.id} IN ${sql.raw(`(${centerIds.map(id => `'${id}'`).join(',')})`)}`) : [];

      const centersMap = new Map(centersData.map(c => [c.id, c]));

      const topCenters = centersRanking
        .filter(r => r.centerId)
        .map(r => ({
          centerId: r.centerId!,
          centerName: centersMap.get(r.centerId!)?.name || 'Centro desconocido',
          department: centersMap.get(r.centerId!)?.department || '',
          city: centersMap.get(r.centerId!)?.city || '',
          revenue: r.totalRevenue || "0",
          subscriptions: r.subscriptionsCount || 0,
        }))
        .sort((a, b) => parseFloat(b.revenue) - parseFloat(a.revenue))
        .slice(0, 10);

      const last6Months = [];
      for (let i = 5; i >= 0; i--) {
        const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 0, 23, 59, 59);
        
        const [monthRevenue] = await db
          .select({ total: sum(payments.amount) })
          .from(payments)
          .where(
            and(
              gte(payments.paymentDate, monthDate),
              lte(payments.paymentDate, monthEnd)
            )
          );

        const [newSubs] = await db
          .select({ count: count() })
          .from(subscriptions)
          .where(
            and(
              gte(subscriptions.createdAt, monthDate),
              lte(subscriptions.createdAt, monthEnd)
            )
          );

        last6Months.push({
          month: monthDate.toLocaleDateString('es-CO', { month: 'short', year: 'numeric' }),
          revenue: monthRevenue?.total || "0",
          newSubscriptions: newSubs?.count || 0,
        });
      }

      res.json({
        topCenters,
        monthlyTrends: last6Months,
      });
    } catch (error: any) {
      console.error("Get super admin dashboard error:", error);
      res.status(500).json({ error: error.message || "Error al obtener dashboard" });
    }
  });

  app.get("/api/dashboard/work-center", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const { db } = await import("./db");
      const { salespeople, subscriptions, payments, users, services } = await import("@shared/schema");
      const { sql, gte, lte, and, desc, count, sum, eq } = await import("drizzle-orm");

      const salesperson = await storage.getSalespersonByUserId(req.user.id);
      if (!salesperson) {
        return res.status(404).json({ error: "Vendedor no encontrado" });
      }

      const workCenterId = salesperson.workCenterId;

      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

      const [centerMonthlyRevenue] = await db
        .select({ total: sum(payments.amount) })
        .from(payments)
        .leftJoin(subscriptions, eq(payments.subscriptionId, subscriptions.id))
        .where(
          and(
            eq(subscriptions.workCenterId, workCenterId),
            gte(payments.paymentDate, firstDayOfMonth),
            lte(payments.paymentDate, lastDayOfMonth)
          )
        );

      const [centerActiveSubscriptions] = await db
        .select({ count: count() })
        .from(subscriptions)
        .where(
          and(
            eq(subscriptions.workCenterId, workCenterId),
            eq(subscriptions.status, 'active')
          )
        );

      const [centerPendingSubscriptions] = await db
        .select({ count: count() })
        .from(subscriptions)
        .where(
          and(
            eq(subscriptions.workCenterId, workCenterId),
            eq(subscriptions.status, 'pending')
          )
        );

      const centerSalespeople = await db
        .select({
          salespersonId: salespeople.id,
          userId: salespeople.userId,
        })
        .from(salespeople)
        .where(eq(salespeople.workCenterId, workCenterId));

      const salespersonPerformance = await Promise.all(
        centerSalespeople.map(async (sp) => {
          const [revenue] = await db
            .select({ total: sum(payments.amount) })
            .from(payments)
            .leftJoin(subscriptions, eq(payments.subscriptionId, subscriptions.id))
            .where(
              and(
                eq(subscriptions.salespersonId, sp.salespersonId),
                gte(payments.paymentDate, firstDayOfMonth),
                lte(payments.paymentDate, lastDayOfMonth)
              )
            );

          const [subsCount] = await db
            .select({ count: count() })
            .from(subscriptions)
            .where(
              and(
                eq(subscriptions.salespersonId, sp.salespersonId),
                gte(subscriptions.createdAt, firstDayOfMonth),
                lte(subscriptions.createdAt, lastDayOfMonth)
              )
            );

          const user = await storage.getUser(sp.userId);

          return {
            salespersonId: sp.salespersonId,
            name: user?.fullName || 'Vendedor desconocido',
            revenue: revenue?.total || "0",
            subscriptionsSold: subsCount?.count || 0,
          };
        })
      );

      const topSalespeople = salespersonPerformance
        .sort((a, b) => parseFloat(b.revenue) - parseFloat(a.revenue))
        .slice(0, 10);

      const centerPendingPayments = await db
        .select({
          subscriptionId: subscriptions.id,
          subscriptionCode: subscriptions.subscriptionCode,
          userId: subscriptions.userId,
          serviceId: subscriptions.serviceId,
          totalAmount: subscriptions.totalAmount,
          paidAmount: subscriptions.paidAmount,
          nextPaymentDate: subscriptions.nextPaymentDate,
        })
        .from(subscriptions)
        .where(
          and(
            eq(subscriptions.workCenterId, workCenterId),
            eq(subscriptions.status, 'active')
          )
        )
        .orderBy(subscriptions.nextPaymentDate)
        .limit(10);

      res.json({
        monthlyRevenue: centerMonthlyRevenue?.total || "0",
        activeSubscriptions: centerActiveSubscriptions?.count || 0,
        pendingSubscriptions: centerPendingSubscriptions?.count || 0,
        topSalespeople,
        upcomingPayments: centerPendingPayments.map(sub => ({
          subscriptionCode: sub.subscriptionCode,
          remainingAmount: (parseFloat(sub.totalAmount) - parseFloat(sub.paidAmount)).toFixed(2),
          nextPaymentDate: sub.nextPaymentDate,
        })),
      });
    } catch (error: any) {
      console.error("Get work center dashboard error:", error);
      res.status(500).json({ error: error.message || "Error al obtener dashboard" });
    }
  });

  app.get("/api/dashboard/salesperson", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const { db } = await import("./db");
      const { subscriptions, payments, users, services } = await import("@shared/schema");
      const { gte, lte, and, desc, count, sum, eq } = await import("drizzle-orm");

      const salesperson = await storage.getSalespersonByUserId(req.user.id);
      if (!salesperson) {
        return res.status(404).json({ error: "Vendedor no encontrado" });
      }

      const now = new Date();
      const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
      const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);

      const [myMonthlyRevenue] = await db
        .select({ total: sum(payments.amount) })
        .from(payments)
        .leftJoin(subscriptions, eq(payments.subscriptionId, subscriptions.id))
        .where(
          and(
            eq(subscriptions.salespersonId, salesperson.id),
            gte(payments.paymentDate, firstDayOfMonth),
            lte(payments.paymentDate, lastDayOfMonth)
          )
        );

      const [myActiveSubscriptions] = await db
        .select({ count: count() })
        .from(subscriptions)
        .where(
          and(
            eq(subscriptions.salespersonId, salesperson.id),
            eq(subscriptions.status, 'active')
          )
        );

      const [myNewSubscriptions] = await db
        .select({ count: count() })
        .from(subscriptions)
        .where(
          and(
            eq(subscriptions.salespersonId, salesperson.id),
            gte(subscriptions.createdAt, firstDayOfMonth),
            lte(subscriptions.createdAt, lastDayOfMonth)
          )
        );

      const myUpcomingPayments = await db
        .select({
          subscriptionId: subscriptions.id,
          subscriptionCode: subscriptions.subscriptionCode,
          userId: subscriptions.userId,
          serviceId: subscriptions.serviceId,
          totalAmount: subscriptions.totalAmount,
          paidAmount: subscriptions.paidAmount,
          nextPaymentDate: subscriptions.nextPaymentDate,
        })
        .from(subscriptions)
        .where(
          and(
            eq(subscriptions.salespersonId, salesperson.id),
            eq(subscriptions.status, 'active')
          )
        )
        .orderBy(subscriptions.nextPaymentDate)
        .limit(10);

      const serviceIds = Array.from(new Set(myUpcomingPayments.map(s => s.serviceId)));
      const servicesData = serviceIds.length > 0 ? await db
        .select()
        .from(services)
        .where(sql`${services.id} IN ${sql.raw(`(${serviceIds.map(id => `'${id}'`).join(',')})`)}`) : [];

      const servicesMap = new Map(servicesData.map(s => [s.id, s]));

      const salesByService = await db
        .select({
          serviceId: subscriptions.serviceId,
          count: count(),
          revenue: sum(payments.amount),
        })
        .from(subscriptions)
        .leftJoin(payments, eq(payments.subscriptionId, subscriptions.id))
        .where(
          and(
            eq(subscriptions.salespersonId, salesperson.id),
            gte(subscriptions.createdAt, firstDayOfMonth),
            lte(subscriptions.createdAt, lastDayOfMonth)
          )
        )
        .groupBy(subscriptions.serviceId);

      res.json({
        monthlyRevenue: myMonthlyRevenue?.total || "0",
        activeSubscriptions: myActiveSubscriptions?.count || 0,
        newSubscriptionsThisMonth: myNewSubscriptions?.count || 0,
        monthlyGoal: 10,
        goalProgress: Math.min(100, ((myNewSubscriptions?.count || 0) / 10) * 100),
        upcomingPayments: myUpcomingPayments.map(sub => ({
          subscriptionCode: sub.subscriptionCode,
          serviceName: servicesMap.get(sub.serviceId)?.name || 'Servicio desconocido',
          remainingAmount: (parseFloat(sub.totalAmount) - parseFloat(sub.paidAmount)).toFixed(2),
          nextPaymentDate: sub.nextPaymentDate,
        })),
        salesByService: salesByService.map(s => ({
          serviceName: servicesMap.get(s.serviceId)?.name || 'Servicio desconocido',
          count: s.count,
          revenue: s.revenue || "0",
        })),
      });
    } catch (error: any) {
      console.error("Get salesperson dashboard error:", error);
      res.status(500).json({ error: error.message || "Error al obtener dashboard" });
    }
  });

  app.get("/api/admin/users", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const hasAdminRole = req.user.role === "admin";
      if (!hasAdminRole) {
        return res.status(403).json({ error: "No tienes permiso para acceder a esta información" });
      }

      const allUsers = await storage.getAllUsers();
      
      const usersWithoutPasswords = allUsers.map(user => {
        const { password, ...userWithoutPassword } = user;
        return userWithoutPassword;
      });
      
      res.json(usersWithoutPasswords);
    } catch (error: any) {
      console.error("Get all users error:", error);
      res.status(500).json({ error: error.message || "Error al obtener usuarios" });
    }
  });

  app.patch("/api/admin/users/:id", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const hasAdminRole = req.user.role === "admin";
      if (!hasAdminRole) {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const { id } = req.params;
      const updates: Partial<User> = {};
      
      if (req.body.fullName !== undefined) updates.fullName = req.body.fullName;
      if (req.body.phone !== undefined) updates.phone = req.body.phone;
      if (req.body.role !== undefined) updates.role = req.body.role;
      if (req.body.status !== undefined) updates.status = req.body.status;
      if (req.body.documentType !== undefined) updates.documentType = req.body.documentType;
      if (req.body.documentNumber !== undefined) updates.documentNumber = req.body.documentNumber;
      if (req.body.email !== undefined) updates.email = req.body.email;
      if (req.body.emailVerified !== undefined) updates.emailVerified = req.body.emailVerified;
      if (req.body.whatsappConsent !== undefined) updates.whatsappConsent = req.body.whatsappConsent;
      if (req.body.emailConsent !== undefined) updates.emailConsent = req.body.emailConsent;
      if (req.body.inactivityTimeout !== undefined) updates.inactivityTimeout = req.body.inactivityTimeout;

      const updatedUser = await storage.updateUser(id, updates);
      
      const { password, ...userWithoutPassword } = updatedUser;
      res.json(userWithoutPassword);
    } catch (error: any) {
      console.error("Update user error:", error);
      res.status(500).json({ error: error.message || "Error al actualizar usuario" });
    }
  });

  app.get("/api/admin/clients/summary", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const hasAdminRole = req.user.role === "admin";
      if (!hasAdminRole) {
        return res.status(403).json({ error: "No tienes permiso para acceder a esta información" });
      }

      const allUsers = await storage.getAllUsers();
      const clientSummaries = await Promise.all(
        allUsers
          .filter(user => user.role === "user")
          .map(async (user) => {
            const subscriptions = await storage.getSubscriptionsByUserId(user.id);
            const activeSubscriptions = subscriptions.filter(sub => sub.status === "active");
            
            const totalPendingBalance = activeSubscriptions.reduce((sum, sub) => {
              const total = parseFloat(sub.totalAmount);
              const paid = parseFloat(sub.paidAmount);
              return sum + (total - paid);
            }, 0);

            return {
              userId: user.id,
              fullName: user.fullName,
              email: user.email,
              status: user.status,
              activeSubscriptionsCount: activeSubscriptions.length,
              totalPendingBalance: totalPendingBalance.toFixed(2),
            };
          })
      );
      
      res.json(clientSummaries);
    } catch (error: any) {
      console.error("Get clients summary error:", error);
      res.status(500).json({ error: error.message || "Error al obtener resumen de clientes" });
    }
  });

  app.get("/api/admin/clients/:id", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const hasAdminRole = req.user.role === "admin";
      if (!hasAdminRole) {
        return res.status(403).json({ error: "No tienes permiso para acceder a esta información" });
      }

      const { id } = req.params;
      const client = await storage.getUser(id);
      
      if (!client) {
        return res.status(404).json({ error: "Cliente no encontrado" });
      }

      const subscriptions = await storage.getSubscriptionsByUserId(id);
      const activeSubscriptions = subscriptions.filter(sub => sub.status === "active");
      const completedSubscriptions = subscriptions.filter(sub => sub.status === "completed");
      const cancelledSubscriptions = subscriptions.filter(sub => sub.status === "cancelled");
      
      const totalPendingBalance = activeSubscriptions.reduce((sum, sub) => {
        const total = parseFloat(sub.totalAmount);
        const paid = parseFloat(sub.paidAmount);
        return sum + (total - paid);
      }, 0);

      const totalPaid = subscriptions.reduce((sum, sub) => {
        return sum + parseFloat(sub.paidAmount);
      }, 0);

      const { password, ...clientWithoutPassword } = client;
      
      res.json({
        ...clientWithoutPassword,
        statistics: {
          activeSubscriptions: activeSubscriptions.length,
          completedSubscriptions: completedSubscriptions.length,
          cancelledSubscriptions: cancelledSubscriptions.length,
          totalSubscriptions: subscriptions.length,
          totalPendingBalance: totalPendingBalance.toFixed(2),
          totalPaid: totalPaid.toFixed(2),
        }
      });
    } catch (error: any) {
      console.error("Get client error:", error);
      res.status(500).json({ error: error.message || "Error al obtener información del cliente" });
    }
  });

  app.post("/api/admin/clients/:id/send-reminder", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const hasAdminRole = req.user.role === "admin";
      if (!hasAdminRole) {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const { id } = req.params;
      const client = await storage.getUser(id);
      
      if (!client) {
        return res.status(404).json({ error: "Cliente no encontrado" });
      }

      const subscriptions = await storage.getSubscriptionsByUserId(id);
      const activeSubscriptions = subscriptions.filter(sub => sub.status === "active");

      if (activeSubscriptions.length === 0) {
        return res.status(400).json({ error: "El cliente no tiene suscripciones activas" });
      }

      let remindersSent = 0;
      for (const subscription of activeSubscriptions) {
        const service = await storage.getServiceById(subscription.serviceId);
        if (service) {
          const pendingAmount = parseFloat(subscription.totalAmount) - parseFloat(subscription.paidAmount);
          const cutoffDate = new Date(subscription.nextPaymentDate);
          cutoffDate.setDate(cutoffDate.getDate() + (service.gracePeriodDays || 3));

          await sendPaymentReminderEmail(
            client.email,
            client.fullName,
            service.name,
            subscription.subscriptionCode,
            pendingAmount.toString(),
            new Date(subscription.nextPaymentDate).toISOString(),
            cutoffDate.toISOString()
          );
          remindersSent++;
        }
      }

      res.json({ 
        success: true, 
        message: `Se enviaron ${remindersSent} recordatorio(s) de pago`,
        remindersSent 
      });
    } catch (error: any) {
      console.error("Send reminder error:", error);
      res.status(500).json({ error: error.message || "Error al enviar recordatorio de pago" });
    }
  });

  // Services routes
  app.get("/api/services", async (req, res) => {
    try {
      const services = await storage.getAllServices();
      res.json(services);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch services" });
    }
  });

  app.get("/api/services/:id", async (req, res) => {
    try {
      const service = await storage.getServiceById(req.params.id);
      if (!service) {
        return res.status(404).json({ error: "Service not found" });
      }
      res.json(service);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch service" });
    }
  });

  app.post("/api/services", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const validatedData = insertServiceSchema.parse(req.body);
      const service = await storage.createService(validatedData);
      res.status(201).json(service);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Datos de servicio inválidos" });
    }
  });

  app.put("/api/services/:id", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const validatedData = insertServiceSchema.partial().parse(req.body);
      const service = await storage.updateService(req.params.id, validatedData);
      res.json(service);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Error al actualizar servicio" });
    }
  });

  app.delete("/api/services/:id", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      await storage.deleteService(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Error al eliminar servicio" });
    }
  });

  // Admin route to get subscriptions for any user
  app.get("/api/admin/subscriptions/user/:userId", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const subscriptions = await storage.getSubscriptionsByUserId(req.params.userId);
      res.json(subscriptions);
    } catch (error) {
      res.status(500).json({ error: "Error al obtener suscripciones" });
    }
  });

  // Subscriptions routes - PROTECTED: Only return subscriptions for authenticated user
  app.get("/api/subscriptions/my-subscriptions", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }
      
      const subscriptions = await storage.getSubscriptionsWithServiceByUserId(req.user.id);
      res.json(subscriptions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch subscriptions" });
    }
  });

  app.get("/api/subscriptions/service/:serviceId", async (req, res) => {
    try {
      const subscriptions = await storage.getSubscriptionsByServiceId(req.params.serviceId);
      res.json(subscriptions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch subscriptions" });
    }
  });

  app.get("/api/subscriptions/:id", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const subscription = await storage.getSubscriptionById(req.params.id);
      if (!subscription) {
        return res.status(404).json({ error: "Suscripción no encontrada" });
      }

      if (subscription.userId !== req.user.id && req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para ver esta suscripción" });
      }

      res.json(subscription);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch subscription" });
    }
  });

  app.post("/api/subscriptions", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const bodyWithDate = {
        ...req.body,
        userId: req.user.id,
        nextPaymentDate: req.body.nextPaymentDate ? new Date(req.body.nextPaymentDate) : undefined
      };
      
      const validatedData = insertSubscriptionSchema.parse(bodyWithDate);
      const subscription = await storage.createSubscription(validatedData);
      res.status(201).json(subscription);
    } catch (error: any) {
      console.error("Subscription validation error:", error);
      res.status(400).json({ error: error.message || "Invalid subscription data" });
    }
  });

  app.patch("/api/subscriptions/:id", async (req, res) => {
    try {
      const validatedData = updateSubscriptionSchema.parse(req.body);
      const subscription = await storage.updateSubscription(req.params.id, validatedData);
      res.json(subscription);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Failed to update subscription" });
    }
  });

  // Payments routes - PROTECTED: Verify user owns the subscription
  app.get("/api/payments/subscription/:subscriptionId", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const subscription = await storage.getSubscriptionById(req.params.subscriptionId);
      if (!subscription) {
        return res.status(404).json({ error: "Suscripción no encontrada" });
      }

      if (subscription.userId !== req.user.id && req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para ver estos pagos" });
      }

      const payments = await storage.getPaymentsBySubscriptionId(req.params.subscriptionId);
      res.json(payments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch payments" });
    }
  });

  app.post("/api/payments", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const validatedData = processPaymentSchema.parse(req.body);
      
      const subscription = await storage.getSubscriptionById(validatedData.subscriptionId);
      if (!subscription) {
        return res.status(404).json({ error: "Suscripción no encontrada" });
      }

      if (subscription.userId !== req.user.id && req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar este pago" });
      }

      const result = await storage.processPayment(validatedData.subscriptionId, validatedData.amount);
      res.status(201).json(result);
    } catch (error: any) {
      const statusCode = error.message?.includes("not found") ? 404 : 400;
      res.status(statusCode).json({ error: error.message || "Invalid payment data" });
    }
  });

  // Admin manual payment endpoint
  app.post("/api/admin/payments/manual", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const { adminManualPaymentSchema } = await import("@shared/schema");
      const validatedData = adminManualPaymentSchema.parse(req.body);
      
      const paymentDate = validatedData.paymentDate ? new Date(validatedData.paymentDate) : undefined;
      
      const result = await storage.processManualPayment(
        validatedData.subscriptionId,
        validatedData.amount,
        validatedData.paymentMethod,
        paymentDate,
        validatedData.transactionId,
        validatedData.notes
      );
      
      await createAuditLog(
        req.user.id,
        'manual_payment',
        'payment',
        result.payment.id,
        `Admin ${req.user.email} registró pago manual de $${validatedData.amount} para suscripción ${validatedData.subscriptionId}`,
        req
      );
      
      res.status(201).json(result);
    } catch (error: any) {
      const statusCode = error.message?.includes("not found") ? 404 : 400;
      res.status(statusCode).json({ error: error.message || "Error al procesar pago manual" });
    }
  });

  // Admin subscription management endpoints
  app.post("/api/admin/subscriptions/suspend-overdue", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const result = await storage.suspendOverdueSubscriptions();
      
      await createAuditLog(
        req.user.id,
        'suspend_overdue',
        'subscription',
        null,
        `Admin ${req.user.email} suspendió ${result.suspended} suscripción(es) vencida(s)`,
        req
      );
      
      res.json({
        message: `Se suspendieron ${result.suspended} suscripción(es) vencida(s)`,
        ...result,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al suspender suscripciones" });
    }
  });

  app.post("/api/admin/subscriptions/:id/reactivate", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const subscriptionId = req.params.id;
      const subscription = await storage.reactivateSubscription(subscriptionId);
      
      await createAuditLog(
        req.user.id,
        'reactivate_subscription',
        'subscription',
        subscription.id,
        `Admin ${req.user.email} reactivó suscripción ${subscription.id}`,
        req
      );
      
      res.json({
        message: "Suscripción reactivada exitosamente",
        subscription,
      });
    } catch (error: any) {
      const statusCode = error.message?.includes("not found") ? 404 : 500;
      res.status(statusCode).json({ error: error.message || "Error al reactivar suscripción" });
    }
  });

  app.post("/api/admin/subscriptions/send-payment-reminders", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const { daysBefore = 3 } = req.body;
      
      const subscriptionsNeedingReminder = await storage.getSubscriptionsNeedingReminder(daysBefore);
      
      const results = {
        sent: 0,
        failed: 0,
        errors: [] as string[],
      };

      for (const { subscription, service, user } of subscriptionsNeedingReminder) {
        try {
          const nextPaymentDate = new Date(subscription.nextPaymentDate);
          const cutoffDate = new Date(nextPaymentDate);
          cutoffDate.setDate(cutoffDate.getDate() + service.gracePeriodDays);

          const formatter = new Intl.NumberFormat('es-CO', {
            style: 'currency',
            currency: 'COP',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0,
          });

          await sendPaymentReminderEmail(
            user.email,
            user.fullName,
            service.name,
            subscription.nextPaymentDate.toISOString(),
            cutoffDate.toISOString(),
            formatter.format(parseFloat(service.price)),
            subscription.id
          );

          results.sent++;
        } catch (error: any) {
          results.failed++;
          results.errors.push(`Suscripción ${subscription.id}: ${error.message}`);
        }
      }
      
      await createAuditLog(
        req.user.id,
        'send_payment_reminders',
        'subscription',
        null,
        `Admin ${req.user.email} envió ${results.sent} recordatorio(s) de pago (${results.failed} fallidos)`,
        req
      );
      
      res.json({
        message: `Se enviaron ${results.sent} recordatorio(s) de pago`,
        ...results,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al enviar recordatorios" });
    }
  });

  // Admin security endpoints
  app.get("/api/admin/sessions", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const sessions = await storage.getAllActiveSessions();
      res.json(sessions);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener sesiones" });
    }
  });

  app.get("/api/admin/audit-logs", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      const logs = await storage.getAuditLogs(limit);
      res.json(logs);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener logs de auditoría" });
    }
  });

  app.delete("/api/admin/sessions/:token", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const token = req.params.token;
      const session = await storage.getSession(token);
      
      await storage.deleteSession(token);
      
      await createAuditLog(
        req.user.id,
        'session_revoked',
        'session',
        session?.userId || null,
        `Admin ${req.user.email} cerró sesión de usuario ${session?.userId || 'desconocido'}`,
        req
      );
      
      res.json({ message: "Sesión cerrada exitosamente" });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al cerrar sesión" });
    }
  });

  // Roles endpoints
  app.get("/api/admin/roles", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const roles = await storage.getAllRoles();
      res.json(roles);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener roles" });
    }
  });

  app.get("/api/admin/roles/:id", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const role = await storage.getRoleById(req.params.id);
      if (!role) {
        return res.status(404).json({ error: "Rol no encontrado" });
      }

      const permissions = await storage.getPermissionsByRole(req.params.id);
      res.json({ ...role, permissions });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener rol" });
    }
  });

  app.post("/api/admin/roles", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const validatedData = insertRoleSchema.parse(req.body);
      const role = await storage.createRole(validatedData);
      
      await createAuditLog(
        req.user.id,
        'role_created',
        'role',
        role.id,
        `Rol creado: ${role.name}`,
        req
      );

      res.status(201).json(role);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Error al crear rol" });
    }
  });

  app.patch("/api/admin/roles/:id", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const existingRole = await storage.getRoleById(req.params.id);
      if (!existingRole) {
        return res.status(404).json({ error: "Rol no encontrado" });
      }

      if (existingRole.isSystemRole) {
        return res.status(403).json({ error: "No se pueden modificar roles del sistema" });
      }

      const role = await storage.updateRole(req.params.id, req.body);
      
      await createAuditLog(
        req.user.id,
        'role_updated',
        'role',
        role.id,
        `Rol actualizado: ${role.name}`,
        req
      );

      res.json(role);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Error al actualizar rol" });
    }
  });

  app.delete("/api/admin/roles/:id", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const role = await storage.getRoleById(req.params.id);
      if (!role) {
        return res.status(404).json({ error: "Rol no encontrado" });
      }

      if (role.isSystemRole) {
        return res.status(403).json({ error: "No se pueden eliminar roles del sistema" });
      }

      await storage.deleteRole(req.params.id);
      
      await createAuditLog(
        req.user.id,
        'role_deleted',
        'role',
        req.params.id,
        `Rol eliminado: ${role.name}`,
        req
      );

      res.json({ message: "Rol eliminado exitosamente" });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al eliminar rol" });
    }
  });

  // Role Permissions endpoints
  app.post("/api/admin/roles/:id/permissions", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const { permissionId } = req.body;
      if (!permissionId) {
        return res.status(400).json({ error: "permissionId es requerido" });
      }

      const rolePermission = await storage.assignPermissionToRole(req.params.id, permissionId);
      
      await createAuditLog(
        req.user.id,
        'permission_assigned',
        'role_permission',
        req.params.id,
        `Permiso ${permissionId} asignado a rol ${req.params.id}`,
        req
      );

      res.status(201).json(rolePermission);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Error al asignar permiso" });
    }
  });

  app.delete("/api/admin/roles/:id/permissions/:permissionId", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      await storage.removePermissionFromRole(req.params.id, req.params.permissionId);
      
      await createAuditLog(
        req.user.id,
        'permission_removed',
        'role_permission',
        req.params.id,
        `Permiso ${req.params.permissionId} removido de rol ${req.params.id}`,
        req
      );

      res.json({ message: "Permiso removido exitosamente" });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al remover permiso" });
    }
  });

  // Permissions endpoints
  app.get("/api/admin/permissions", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const permissions = await storage.getAllPermissions();
      res.json(permissions);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener permisos" });
    }
  });

  // User Roles endpoints
  app.post("/api/admin/users/:userId/roles", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      const { roleId } = req.body;
      if (!roleId) {
        return res.status(400).json({ error: "roleId es requerido" });
      }

      const userRole = await storage.assignRoleToUser(req.params.userId, roleId, req.user.id);
      
      await createAuditLog(
        req.user.id,
        'user_role_assigned',
        'user_role',
        req.params.userId,
        `Rol ${roleId} asignado a usuario ${req.params.userId}`,
        req
      );

      res.status(201).json(userRole);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Error al asignar rol al usuario" });
    }
  });

  app.delete("/api/admin/users/:userId/roles/:roleId", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      if (req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para realizar esta acción" });
      }

      await storage.removeRoleFromUser(req.params.userId, req.params.roleId);
      
      await createAuditLog(
        req.user.id,
        'user_role_removed',
        'user_role',
        req.params.userId,
        `Rol ${req.params.roleId} removido de usuario ${req.params.userId}`,
        req
      );

      res.json({ message: "Rol removido del usuario exitosamente" });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al remover rol del usuario" });
    }
  });

  // Payment methods routes
  app.get("/api/payment-methods", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const paymentMethods = await storage.getPaymentMethodsByUserId(req.user.id);
      res.json(paymentMethods);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener métodos de pago" });
    }
  });

  app.post("/api/payment-methods", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const validatedData = insertPaymentMethodSchema.parse({
        ...req.body,
        userId: req.user.id,
      });

      const paymentMethod = await storage.createPaymentMethod(validatedData);

      if (validatedData.isDefault) {
        await storage.setDefaultPaymentMethod(req.user.id, paymentMethod.id);
      }

      res.status(201).json(paymentMethod);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Error al crear método de pago" });
    }
  });

  app.patch("/api/payment-methods/:id", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const { password, lastFour, expiry } = req.body;
      
      if (!password) {
        return res.status(400).json({ error: "Contraseña requerida para verificación" });
      }

      const user = await storage.getUser(req.user.id);
      if (!user) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Contraseña incorrecta" });
      }

      const paymentMethod = await storage.getPaymentMethodById(req.params.id);
      if (!paymentMethod) {
        return res.status(404).json({ error: "Método de pago no encontrado" });
      }

      if (paymentMethod.userId !== req.user.id && req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para modificar este método de pago" });
      }

      const updates: Partial<{ lastFour: string; expiry: string }> = {};
      if (lastFour) updates.lastFour = lastFour;
      if (expiry) updates.expiry = expiry;

      const updated = await storage.updatePaymentMethod(req.params.id, updates);
      res.json(updated);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al actualizar método de pago" });
    }
  });

  app.delete("/api/payment-methods/:id", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const { password } = req.body;
      
      if (!password) {
        return res.status(400).json({ error: "Contraseña requerida para verificación" });
      }

      const user = await storage.getUser(req.user.id);
      if (!user) {
        return res.status(404).json({ error: "Usuario no encontrado" });
      }

      const isValidPassword = await bcrypt.compare(password, user.password);
      if (!isValidPassword) {
        return res.status(401).json({ error: "Contraseña incorrecta" });
      }

      const paymentMethod = await storage.getPaymentMethodById(req.params.id);
      if (!paymentMethod) {
        return res.status(404).json({ error: "Método de pago no encontrado" });
      }

      if (paymentMethod.userId !== req.user.id && req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para eliminar este método de pago" });
      }

      await storage.deletePaymentMethod(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al eliminar método de pago" });
    }
  });

  app.patch("/api/payment-methods/:id/default", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const paymentMethod = await storage.getPaymentMethodById(req.params.id);
      if (!paymentMethod) {
        return res.status(404).json({ error: "Método de pago no encontrado" });
      }

      if (paymentMethod.userId !== req.user.id && req.user.role !== "admin") {
        return res.status(403).json({ error: "No tienes permiso para modificar este método de pago" });
      }

      await storage.setDefaultPaymentMethod(req.user.id, req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al establecer método predeterminado" });
    }
  });

  // System config routes - Admin only
  app.get("/api/system-config/all", async (req, res) => {
    try {
      const configs = await storage.getAllSystemConfigs();
      res.json(configs);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener configuraciones" });
    }
  });

  app.get("/api/system-config/:key", async (req, res) => {
    try {
      const config = await storage.getSystemConfig(req.params.key);
      if (!config) {
        return res.status(404).json({ error: "Configuración no encontrada" });
      }
      res.json(config);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener configuración" });
    }
  });

  app.patch("/api/system-config/:key", authenticateUser, requireAnyPermission(['system:config:update']), async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const { value } = req.body;
      if (!value || typeof value !== 'string') {
        return res.status(400).json({ error: "El valor es requerido" });
      }

      const config = await storage.setSystemConfig(req.params.key, value, req.user.id);
      res.json(config);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al actualizar configuración" });
    }
  });

  // Payment reminders test endpoint - Admin only
  app.post("/api/admin/test-reminders", authenticateUser, requireAnyPermission(['system:config:update']), async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const daysBefore = parseInt(req.body.daysBefore) || 3;
      const subscriptionsNeedingReminder = await storage.getSubscriptionsNeedingReminder(daysBefore);
      
      let successCount = 0;
      let errorCount = 0;
      const results = [];
      
      for (const { subscription, service, user } of subscriptionsNeedingReminder) {
        try {
          const nextPaymentDate = new Date(subscription.nextPaymentDate);
          const cutoffDate = new Date(nextPaymentDate);
          cutoffDate.setDate(cutoffDate.getDate() + (service.gracePeriodDays || 3));
          
          const formatCurrency = (amount: string | number) => {
            const numAmount = typeof amount === 'string' ? parseFloat(amount) : amount;
            return new Intl.NumberFormat('es-CO', {
              style: 'currency',
              currency: 'COP',
              minimumFractionDigits: 0,
              maximumFractionDigits: 0,
            }).format(numAmount);
          };
          
          await sendPaymentReminderEmail(
            user.email,
            user.fullName,
            service.name,
            nextPaymentDate.toISOString(),
            cutoffDate.toISOString(),
            formatCurrency(subscription.totalAmount),
            subscription.id
          );
          
          successCount++;
          results.push({
            success: true,
            subscriptionCode: subscription.subscriptionCode,
            userEmail: user.email,
            nextPaymentDate: nextPaymentDate.toISOString(),
          });
        } catch (error: any) {
          errorCount++;
          results.push({
            success: false,
            subscriptionCode: subscription.subscriptionCode,
            error: error.message,
          });
        }
      }
      
      res.json({
        totalFound: subscriptionsNeedingReminder.length,
        successCount,
        errorCount,
        results,
      });
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al probar recordatorios" });
    }
  });

  // Consecutives routes
  app.get("/api/consecutives/available", authenticateUser, async (req: AuthRequest, res) => {
    try {
      const { serviceId } = req.query;
      const available = await storage.getAvailableConsecutives(serviceId as string | undefined);
      res.json(available);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener consecutivos disponibles" });
    }
  });

  app.get("/api/consecutives/assigned", authenticateUser, async (req: AuthRequest, res) => {
    try {
      const { serviceId } = req.query;
      const assigned = await storage.getAssignedConsecutives(serviceId as string | undefined);
      res.json(assigned);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener consecutivos asignados" });
    }
  });

  // Work Centers endpoints
  app.get("/api/admin/work-centers", authenticateUser, requireAnyPermission(['workcenters:read']), async (req: AuthRequest, res) => {
    try {
      const workCentersWithResponsible = await storage.getAllWorkCenters();
      res.json(workCentersWithResponsible);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener centros de trabajo" });
    }
  });

  app.get("/api/admin/work-centers/:id", authenticateUser, requireAnyPermission(['workcenters:read']), async (req: AuthRequest, res) => {
    try {
      const workCenter = await storage.getWorkCenterById(req.params.id);
      if (!workCenter) {
        return res.status(404).json({ error: "Centro de trabajo no encontrado" });
      }
      res.json(workCenter);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener centro de trabajo" });
    }
  });

  app.post("/api/admin/work-centers", authenticateUser, requireAnyPermission(['workcenters:create']), async (req: AuthRequest, res) => {
    try {
      const { insertWorkCenterSchema } = await import("@shared/schema");
      const validatedData = insertWorkCenterSchema.parse(req.body);
      const workCenter = await storage.createWorkCenter({
        ...validatedData,
        createdBy: req.user!.id,
      });
      res.status(201).json(workCenter);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Error al crear centro de trabajo" });
    }
  });

  app.patch("/api/admin/work-centers/:id", authenticateUser, requireAnyPermission(['workcenters:update']), async (req: AuthRequest, res) => {
    try {
      const workCenter = await storage.updateWorkCenter(req.params.id, req.body);
      res.json(workCenter);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Error al actualizar centro de trabajo" });
    }
  });

  app.delete("/api/admin/work-centers/:id", authenticateUser, requireAnyPermission(['workcenters:delete']), async (req: AuthRequest, res) => {
    try {
      await storage.deleteWorkCenter(req.params.id);
      res.json({ message: "Centro de trabajo eliminado exitosamente" });
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Error al eliminar centro de trabajo" });
    }
  });

  // Salespeople endpoints
  app.get("/api/admin/salespeople", authenticateUser, requireAnyPermission(['salespeople:read']), async (req: AuthRequest, res) => {
    try {
      const salespeople = await storage.getAllSalespeople();
      res.json(salespeople);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener vendedores" });
    }
  });

  app.get("/api/admin/salespeople/by-user", authenticateUser, async (req: AuthRequest, res) => {
    try {
      if (!req.user) {
        return res.status(401).json({ error: "Usuario no autenticado" });
      }

      const salesperson = await storage.getSalespersonByUserId(req.user.id);
      if (!salesperson) {
        return res.status(404).json({ error: "Vendedor no encontrado" });
      }
      res.json(salesperson);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener vendedor" });
    }
  });

  app.get("/api/admin/salespeople/work-center/:workCenterId", authenticateUser, requireAnyPermission(['salespeople:read']), async (req: AuthRequest, res) => {
    try {
      const salespeople = await storage.getSalespersonByWorkCenter(req.params.workCenterId);
      res.json(salespeople);
    } catch (error: any) {
      res.status(500).json({ error: error.message || "Error al obtener vendedores del centro" });
    }
  });

  app.post("/api/admin/salespeople", authenticateUser, requireAnyPermission(['salespeople:create']), async (req: AuthRequest, res) => {
    try {
      const { insertSalespersonSchema } = await import("@shared/schema");
      const validatedData = insertSalespersonSchema.parse(req.body);
      const salesperson = await storage.createSalesperson(validatedData);
      res.status(201).json(salesperson);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Error al crear vendedor" });
    }
  });

  app.patch("/api/admin/salespeople/:id", authenticateUser, requireAnyPermission(['salespeople:update']), async (req: AuthRequest, res) => {
    try {
      const salesperson = await storage.updateSalesperson(req.params.id, req.body);
      res.json(salesperson);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Error al actualizar vendedor" });
    }
  });

  app.delete("/api/admin/salespeople/:id", authenticateUser, requireAnyPermission(['salespeople:delete']), async (req: AuthRequest, res) => {
    try {
      await storage.deleteSalesperson(req.params.id);
      res.json({ message: "Vendedor eliminado exitosamente" });
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Error al eliminar vendedor" });
    }
  });

  app.post("/api/admin/reset-database", async (req, res) => {
    try {
      const { confirmationKey } = req.body;
      
      if (confirmationKey !== "RESET_ALL_DATA_CONFIRMED") {
        return res.status(403).json({ 
          error: "Clave de confirmación inválida",
          message: "Envía { confirmationKey: 'RESET_ALL_DATA_CONFIRMED' } para confirmar"
        });
      }

      await storage.resetAllCustomerData();
      
      res.json({ 
        message: "Base de datos limpiada exitosamente",
        deleted: {
          users: "all",
          subscriptions: "all",
          payments: "all",
          paymentMethods: "all"
        }
      });
    } catch (error: any) {
      console.error("Error resetting database:", error);
      res.status(500).json({ error: error.message || "Error al limpiar base de datos" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
