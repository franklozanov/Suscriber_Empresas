import { db } from "./db";
import { roles, permissions, rolePermissions, userRoles, users, Permission } from "@shared/schema";
import { eq } from "drizzle-orm";

const basePermissions = [
  { name: "users:create", resource: "users", action: "create", description: "Crear nuevos usuarios en el sistema" },
  { name: "users:read", resource: "users", action: "read", description: "Ver información de usuarios" },
  { name: "users:update", resource: "users", action: "update", description: "Actualizar información de usuarios" },
  { name: "users:delete", resource: "users", action: "delete", description: "Eliminar usuarios del sistema" },
  
  { name: "services:create", resource: "services", action: "create", description: "Crear nuevos servicios" },
  { name: "services:read", resource: "services", action: "read", description: "Ver servicios disponibles" },
  { name: "services:update", resource: "services", action: "update", description: "Actualizar servicios existentes" },
  { name: "services:delete", resource: "services", action: "delete", description: "Eliminar servicios" },
  
  { name: "subscriptions:create", resource: "subscriptions", action: "create", description: "Crear suscripciones para clientes" },
  { name: "subscriptions:read", resource: "subscriptions", action: "read", description: "Ver suscripciones" },
  { name: "subscriptions:update", resource: "subscriptions", action: "update", description: "Actualizar suscripciones" },
  { name: "subscriptions:delete", resource: "subscriptions", action: "delete", description: "Cancelar suscripciones" },
  
  { name: "payments:create", resource: "payments", action: "create", description: "Procesar pagos" },
  { name: "payments:read", resource: "payments", action: "read", description: "Ver historial de pagos" },
  { name: "payments:update", resource: "payments", action: "update", description: "Actualizar pagos" },
  { name: "payments:delete", resource: "payments", action: "delete", description: "Eliminar pagos" },
  
  { name: "zones:create", resource: "zones", action: "create", description: "Crear nuevas zonas" },
  { name: "zones:read", resource: "zones", action: "read", description: "Ver zonas" },
  { name: "zones:update", resource: "zones", action: "update", description: "Actualizar zonas" },
  { name: "zones:delete", resource: "zones", action: "delete", description: "Eliminar zonas" },
  
  { name: "work_centers:create", resource: "work_centers", action: "create", description: "Crear centros de trabajo" },
  { name: "work_centers:read", resource: "work_centers", action: "read", description: "Ver centros de trabajo" },
  { name: "work_centers:update", resource: "work_centers", action: "update", description: "Actualizar centros de trabajo" },
  { name: "work_centers:delete", resource: "work_centers", action: "delete", description: "Eliminar centros de trabajo" },
  
  { name: "roles:create", resource: "roles", action: "create", description: "Crear nuevos roles" },
  { name: "roles:read", resource: "roles", action: "read", description: "Ver roles" },
  { name: "roles:update", resource: "roles", action: "update", description: "Actualizar roles" },
  { name: "roles:delete", resource: "roles", action: "delete", description: "Eliminar roles" },
  { name: "roles:assign", resource: "roles", action: "assign", description: "Asignar roles a usuarios" },
  
  { name: "reports:read", resource: "reports", action: "read", description: "Ver reportes y estadísticas" },
  { name: "reports:export", resource: "reports", action: "export", description: "Exportar reportes" },
  
  { name: "settings:read", resource: "settings", action: "read", description: "Ver configuración del sistema" },
  { name: "settings:update", resource: "settings", action: "update", description: "Actualizar configuración del sistema" },
];

const baseRoles = [
  {
    name: "super_admin",
    description: "Administrador Global con acceso total al sistema",
    isSystemRole: true,
  },
  {
    name: "zone_admin",
    description: "Administrador de Zona con acceso limitado a su zona asignada",
    isSystemRole: true,
  },
  {
    name: "customer",
    description: "Cliente del sistema con acceso a sus suscripciones y pagos",
    isSystemRole: true,
  },
];

async function seedRBAC() {
  console.log("🌱 Iniciando seed de RBAC...");

  console.log("📝 Creando permisos...");
  const createdPermissions = [];
  for (const perm of basePermissions) {
    const [permission] = await db
      .insert(permissions)
      .values(perm)
      .onConflictDoNothing()
      .returning();
    
    if (permission) {
      createdPermissions.push(permission);
      console.log(`  ✓ Permiso creado: ${perm.name}`);
    }
  }

  console.log("\n👥 Creando roles base...");
  const createdRoles = [];
  for (const role of baseRoles) {
    const [createdRole] = await db
      .insert(roles)
      .values(role)
      .onConflictDoNothing()
      .returning();
    
    if (createdRole) {
      createdRoles.push(createdRole);
      console.log(`  ✓ Rol creado: ${role.name}`);
    }
  }

  const superAdminRole = createdRoles.find(r => r.name === "super_admin");
  const zoneAdminRole = createdRoles.find(r => r.name === "zone_admin");
  const customerRole = createdRoles.find(r => r.name === "customer");

  if (!superAdminRole || !zoneAdminRole || !customerRole) {
    console.error("❌ Error: No se pudieron crear todos los roles base");
    return;
  }

  console.log("\n🔐 Asignando TODOS los permisos al Super Admin...");
  const allPermissions = await db.select().from(permissions);
  
  for (const perm of allPermissions) {
    await db
      .insert(rolePermissions)
      .values({
        roleId: superAdminRole.id,
        permissionId: perm.id,
      })
      .onConflictDoNothing();
  }
  console.log(`  ✓ ${allPermissions.length} permisos asignados a super_admin`);

  console.log("\n🔐 Asignando permisos limitados a Zone Admin...");
  const zoneAdminPermissionNames = [
    "users:read", "users:create", "users:update",
    "services:read",
    "subscriptions:create", "subscriptions:read", "subscriptions:update",
    "payments:create", "payments:read",
    "zones:read",
    "work_centers:read",
    "reports:read",
  ];

  for (const permName of zoneAdminPermissionNames) {
    const perm = allPermissions.find((p: Permission) => p.name === permName);
    if (perm) {
      await db
        .insert(rolePermissions)
        .values({
          roleId: zoneAdminRole.id,
          permissionId: perm.id,
        })
        .onConflictDoNothing();
    }
  }
  console.log(`  ✓ ${zoneAdminPermissionNames.length} permisos asignados a zone_admin`);

  console.log("\n🔐 Asignando permisos básicos a Customer...");
  const customerPermissionNames = [
    "services:read",
    "subscriptions:read",
    "payments:create", "payments:read",
  ];

  for (const permName of customerPermissionNames) {
    const perm = allPermissions.find((p: Permission) => p.name === permName);
    if (perm) {
      await db
        .insert(rolePermissions)
        .values({
          roleId: customerRole.id,
          permissionId: perm.id,
        })
        .onConflictDoNothing();
    }
  }
  console.log(`  ✓ ${customerPermissionNames.length} permisos asignados a customer`);

  console.log("\n👤 Asignando rol super_admin al usuario admin...");
  const adminUser = await db
    .select()
    .from(users)
    .where(eq(users.email, "admin@example.com"))
    .limit(1);

  if (adminUser.length > 0) {
    await db
      .insert(userRoles)
      .values({
        userId: adminUser[0].id,
        roleId: superAdminRole.id,
        assignedBy: null,
      })
      .onConflictDoNothing();
    
    console.log("  ✓ Rol super_admin asignado a admin@example.com");
  } else {
    console.log("  ⚠️ Usuario admin no encontrado - no se asignó rol");
  }

  console.log("\n✅ Seed de RBAC completado exitosamente!");
  console.log("\n📊 Resumen:");
  console.log(`  - Roles creados: ${createdRoles.length}`);
  console.log(`  - Permisos creados: ${allPermissions.length}`);
  console.log(`  - Super Admin: ${allPermissions.length} permisos globales`);
  console.log(`  - Zone Admin: ${zoneAdminPermissionNames.length} permisos limitados`);
  console.log(`  - Customer: ${customerPermissionNames.length} permisos básicos`);
}

seedRBAC()
  .then(() => {
    console.log("\n🎉 Proceso de seed finalizado");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Error en el seed:", error);
    process.exit(1);
  });
