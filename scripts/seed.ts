import { db } from "../server/db";
import { users, services } from "../shared/schema";
import bcrypt from "bcrypt";

async function seed() {
  console.log("🌱 Starting database seed...");

  try {
    const existingUsers = await db.select().from(users).limit(1);
    
    if (existingUsers.length > 0) {
      console.log("✅ Database already has users. Skipping user seed.");
    } else {
      const hashedPassword = await bcrypt.hash("Admin123!", 10);

      const [adminUser] = await db
        .insert(users)
        .values({
          documentType: "CC",
          documentNumber: "1000000000",
          fullName: "Administrador del Sistema",
          phone: "3001234567",
          email: "admin@example.com",
          password: hashedPassword,
          role: "admin",
          emailVerified: true,
          whatsappConsent: true,
          emailConsent: true,
        })
        .returning();

      console.log("✅ Admin user created:");
      console.log("   Email: admin@example.com");
      console.log("   Password: Admin123!");
      console.log("   ID:", adminUser.id);
    }

    const existingServices = await db.select().from(services).limit(1);
    
    if (existingServices.length > 0) {
      console.log("✅ Database already has services. Skipping service seed.");
    } else {
      const [service1] = await db
        .insert(services)
        .values({
          code: "SRV001",
          name: "Servicio Premium",
          description: "Plan premium con todas las funcionalidades incluidas",
          price: "150000",
          paymentFrequency: "Mensual",
          maxInstallments: 12,
          startDate: new Date("2024-01-01"),
          endDate: new Date("2025-12-31"),
          includes: [
            "Acceso completo a la plataforma",
            "Soporte prioritario 24/7",
            "Reportes detallados",
            "API de integración",
            "Almacenamiento ilimitado",
          ],
        })
        .returning();

      console.log("✅ Service created:", service1.name);

      const [service2] = await db
        .insert(services)
        .values({
          code: "SRV002",
          name: "Servicio Básico",
          description: "Plan básico ideal para empezar",
          price: "50000",
          paymentFrequency: "Mensual",
          maxInstallments: 6,
          startDate: new Date("2024-01-01"),
          endDate: new Date("2025-12-31"),
          includes: [
            "Acceso a funcionalidades básicas",
            "Soporte por email",
            "Reportes mensuales",
          ],
        })
        .returning();

      console.log("✅ Service created:", service2.name);
    }

    console.log("\n🎉 Seed completed successfully!");
  } catch (error) {
    console.error("❌ Seed failed:", error);
    throw error;
  }
}

seed()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
