import { db } from "../server/db";
import { users } from "../shared/schema";
import bcrypt from "bcrypt";

async function seed() {
  console.log("🌱 Starting database seed...");

  try {
    const hashedPassword = await bcrypt.hash("password123", 10);

    const existingUser = await db.select().from(users).limit(1);
    
    if (existingUser.length > 0) {
      console.log("✅ Database already has users. Skipping seed.");
      return;
    }

    const [testUser] = await db
      .insert(users)
      .values({
        username: "testuser",
        email: "test@example.com",
        password: hashedPassword,
        role: "user",
        emailVerified: true,
      })
      .returning();

    console.log("✅ Test user created:");
    console.log("   Email: test@example.com");
    console.log("   Password: password123");
    console.log("   ID:", testUser.id);

    const [adminUser] = await db
      .insert(users)
      .values({
        username: "admin",
        email: "admin@example.com",
        password: hashedPassword,
        role: "admin",
        emailVerified: true,
      })
      .returning();

    console.log("✅ Admin user created:");
    console.log("   Email: admin@example.com");
    console.log("   Password: password123");
    console.log("   ID:", adminUser.id);

    console.log("\n🎉 Seed completed successfully!");
  } catch (error) {
    console.error("❌ Seed failed:", error);
    throw error;
  }
}

seed()
  .then(() => process.exit(0))
  .catch(() => process.exit(1));
