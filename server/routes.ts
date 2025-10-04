import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertServiceSchema, insertSubscriptionSchema, updateSubscriptionSchema, processPaymentSchema } from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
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

  app.post("/api/services", async (req, res) => {
    try {
      const validatedData = insertServiceSchema.parse(req.body);
      const service = await storage.createService(validatedData);
      res.status(201).json(service);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Invalid service data" });
    }
  });

  app.put("/api/services/:id", async (req, res) => {
    try {
      const validatedData = insertServiceSchema.partial().parse(req.body);
      const service = await storage.updateService(req.params.id, validatedData);
      res.json(service);
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Failed to update service" });
    }
  });

  app.delete("/api/services/:id", async (req, res) => {
    try {
      await storage.deleteService(req.params.id);
      res.status(204).send();
    } catch (error: any) {
      res.status(400).json({ error: error.message || "Failed to delete service" });
    }
  });

  // Subscriptions routes
  app.get("/api/subscriptions/user/:userId", async (req, res) => {
    try {
      const subscriptions = await storage.getSubscriptionsByUserId(req.params.userId);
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

  app.post("/api/subscriptions", async (req, res) => {
    try {
      // Convert nextPaymentDate string to Date object if needed
      const bodyWithDate = {
        ...req.body,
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

  // Payments routes
  app.get("/api/payments/subscription/:subscriptionId", async (req, res) => {
    try {
      const payments = await storage.getPaymentsBySubscriptionId(req.params.subscriptionId);
      res.json(payments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch payments" });
    }
  });

  app.post("/api/payments", async (req, res) => {
    try {
      const validatedData = processPaymentSchema.parse(req.body);
      const result = await storage.processPayment(validatedData.subscriptionId, validatedData.amount);
      res.status(201).json(result);
    } catch (error: any) {
      const statusCode = error.message?.includes("not found") ? 404 : 400;
      res.status(statusCode).json({ error: error.message || "Invalid payment data" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
