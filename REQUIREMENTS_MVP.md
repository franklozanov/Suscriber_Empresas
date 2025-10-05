# Requerimientos Técnicos MVP - Sistema de Gestión de Suscripciones Multi-Rol

## 1. VISIÓN GENERAL DEL SISTEMA

### 1.1 Objetivo
Desarrollar una plataforma web de gestión de suscripciones para Colombia con control de acceso basado en roles (RBAC), que permita a administradores gestionar servicios, zonas geográficas y usuarios, mientras los clientes finales administran sus suscripciones.

### 1.2 Tipos de Usuarios
1. **Administrador del Sistema (Super Admin)**: Control total del sistema
2. **Administrador de Zona**: Gestión de clientes en zonas asignadas
3. **Cliente**: Usuario final con suscripciones activas

---

## 2. ARQUITECTURA DEL SISTEMA

### 2.1 Stack Tecnológico
- **Backend**: Node.js + Express + TypeScript
- **Frontend**: React + TypeScript + Wouter (routing)
- **Base de Datos**: PostgreSQL + Drizzle ORM
- **Autenticación**: JWT (JSON Web Tokens)
- **UI Framework**: Shadcn/ui + Tailwind CSS
- **Estado del Cliente**: TanStack Query (React Query)

### 2.2 Estructura de Roles y Permisos (RBAC)

#### 2.2.1 Modelo de Base de Datos
```typescript
// Tabla: roles
- id: string (UUID)
- name: string (unique) // 'super_admin', 'zone_admin', 'customer'
- description: string
- isSystemRole: boolean // true para roles predefinidos

// Tabla: permissions
- id: string (UUID)
- name: string (unique) // 'manage_users', 'view_reports', etc.
- resource: string // 'users', 'services', 'zones', etc.
- action: string // 'create', 'read', 'update', 'delete'
- description: string

// Tabla: role_permissions
- roleId: string (FK -> roles.id)
- permissionId: string (FK -> permissions.id)
- PRIMARY KEY (roleId, permissionId)

// Tabla: user_roles
- userId: string (FK -> users.id)
- roleId: string (FK -> roles.id)
- assignedAt: timestamp
- assignedBy: string (FK -> users.id)
- PRIMARY KEY (userId, roleId)

// Tabla: zone_admin_permissions (permisos específicos por admin de zona)
- id: string (UUID)
- userId: string (FK -> users.id)
- permissionId: string (FK -> permissions.id)
- isGranted: boolean // true = permitir, false = denegar
```

#### 2.2.2 Permisos Estándar del Sistema
```
USUARIOS Y PERMISOS:
- users:create - Crear usuarios
- users:read - Ver usuarios
- users:update - Editar usuarios
- users:delete - Eliminar usuarios
- users:block - Bloquear/desbloquear usuarios
- roles:manage - Gestionar roles y permisos

SERVICIOS Y PRODUCTOS:
- services:create - Crear servicios
- services:read - Ver servicios
- services:update - Editar servicios
- services:delete - Eliminar servicios
- services:configure - Configurar frecuencias y beneficios

GEOGRAFÍA (CENTROS Y ZONAS):
- workcenters:create - Crear centros de trabajo
- workcenters:read - Ver centros de trabajo
- workcenters:update - Editar centros de trabajo
- workcenters:delete - Eliminar centros de trabajo
- zones:create - Crear zonas
- zones:read - Ver zonas
- zones:update - Editar zonas
- zones:delete - Eliminar zonas
- zones:assign - Asignar zonas a administradores

CLIENTES:
- customers:create - Crear clientes
- customers:read - Ver clientes
- customers:update - Editar clientes
- customers:assign - Asignar clientes a zonas

REPORTES Y ANALÍTICAS:
- reports:payments - Ver reportes de pagos
- reports:zones - Ver reportes por zona
- reports:installments - Ver estado de cuotas
- analytics:dashboard - Acceso a dashboard analítico

CONFIGURACIÓN DE PAGOS:
- payment_accounts:read - Ver cuentas de pago
- payment_accounts:configure - Configurar cuentas de pago
```

---

## 3. ESTRUCTURA ORGANIZACIONAL

### 3.1 Modelo de Datos - Geografía

```typescript
// Tabla: work_centers (Centros de Trabajo)
- id: string (UUID)
- code: string (unique) // 'CT-001', 'CT-002'
- name: string
- address: string
- city: string
- department: string
- phone: string
- isActive: boolean
- createdAt: timestamp
- createdBy: string (FK -> users.id)

// Tabla: zones (Zonas)
- id: string (UUID)
- code: string (unique) // 'Z-001', 'Z-002'
- name: string
- description: string
- isActive: boolean
- createdAt: timestamp
- createdBy: string (FK -> users.id)

// Tabla: zone_work_center_map (Relación Zonas-Centros)
- zoneId: string (FK -> zones.id)
- workCenterId: string (FK -> work_centers.id)
- PRIMARY KEY (zoneId, workCenterId)

// Tabla: zone_admin_assignments (Asignación de Administradores a Zonas)
- id: string (UUID)
- userId: string (FK -> users.id) // Admin de zona
- zoneId: string (FK -> zones.id)
- assignedAt: timestamp
- assignedBy: string (FK -> users.id) // Quien asignó
- isActive: boolean

// Tabla: customer_zones (Asignación de Clientes a Zonas)
- customerId: string (FK -> users.id)
- zoneId: string (FK -> zones.id)
- workCenterId: string (FK -> work_centers.id)
- assignedAt: timestamp
- assignedBy: string (FK -> users.id)
- PRIMARY KEY (customerId, zoneId)
```

### 3.2 Visualización de Métricas por Zona

#### Dashboard Administrativo - Métricas Requeridas:
```
Por Centro de Trabajo:
- Total de clientes asignados
- Clientes con pagos al día
- Clientes con pagos pendientes
- Total recaudado (mes actual)
- Cuotas pagadas vs pendientes

Por Zona:
- Total de clientes asignados
- Administrador(es) asignado(s)
- Clientes con pagos al día
- Clientes con pagos pendientes
- Total recaudado (mes actual)
- Cuotas pagadas vs pendientes

Por Administrador de Zona:
- Zonas asignadas
- Total de clientes bajo su responsabilidad
- Clientes con pagos al día
- Clientes con pagos pendientes
- Tasa de cobranza (%)
- Cuotas pagadas vs pendientes
```

---

## 4. GESTIÓN DE SERVICIOS Y PRODUCTOS

### 4.1 Modelo Completo de Base de Datos

#### 4.1.1 Tablas Principales (Ya Implementadas)

```typescript
// Tabla: users
- id: varchar (UUID, PK)
- documentType: text // 'CC', 'CE', 'NIT', 'PA'
- documentNumber: text (unique)
- fullName: text
- phone: text
- email: text (unique)
- password: text (hashed)
- role: text // 'super_admin', 'zone_admin', 'customer'
- emailVerified: boolean
- whatsappConsent: boolean
- emailConsent: boolean
- createdAt: timestamp

// Tabla: services
- id: varchar (UUID, PK)
- code: text (unique) // 'SRV-001'
- name: text
- description: text
- price: numeric // Precio total del servicio
- paymentFrequency: text // 'weekly', 'biweekly', 'monthly'
- maxInstallments: integer // Número máximo de cuotas
- startDate: timestamp // Inicio de vigencia
- endDate: timestamp // Fin de vigencia
- includes: text[] // Array de beneficios incluidos

// Tabla: subscriptions
- id: varchar (UUID, PK)
- userId: varchar (FK -> users.id)
- serviceId: varchar (FK -> services.id)
- subscriptionCode: text (unique) // 'SR0001'
- totalAmount: numeric
- paidAmount: numeric (default: 0)
- totalInstallments: integer
- paidInstallments: integer (default: 0)
- nextPaymentDate: timestamp
- frequency: text // 'monthly', 'weekly', 'biweekly'
- status: text // 'active', 'suspended', 'completed', 'cancelled'
- createdAt: timestamp

// Tabla: payments
- id: varchar (UUID, PK)
- subscriptionId: varchar (FK -> subscriptions.id)
- amount: numeric
- paymentDate: timestamp
- status: text // 'completed', 'pending', 'failed'
- paymentMethod: text
- transactionId: text

// Tabla: payment_methods
- id: varchar (UUID, PK)
- userId: varchar (FK -> users.id)
- type: text // 'card', 'nequi', 'bank_transfer'
- tokenWompi: text
- lastFour: text
- expiry: text
- isDefault: boolean
- createdAt: timestamp

// Tabla: verification_tokens
- id: varchar (UUID, PK)
- userId: varchar (FK -> users.id)
- token: text (unique)
- type: text // 'email_verification', 'password_reset'
- expiresAt: timestamp
- createdAt: timestamp

// Tabla: sessions
- id: varchar (UUID, PK)
- userId: varchar (FK -> users.id)
- token: text (unique)
- expiresAt: timestamp
- createdAt: timestamp
```

#### 4.1.2 Tablas Nuevas para MVP

```typescript
// Tabla: subscription_installments (Cuotas Individuales)
- id: varchar (UUID, PK)
- subscriptionId: varchar (FK -> subscriptions.id)
- installmentNumber: integer
- dueDate: timestamp
- amount: numeric
- paidAmount: numeric (default: 0)
- status: text // 'pending', 'paid', 'overdue'
- paidAt: timestamp (nullable)
- createdAt: timestamp

// Tabla: invoices (Facturas DIAN)
- id: varchar (UUID, PK)
- subscriptionId: varchar (FK -> subscriptions.id)
- paymentId: varchar (FK -> payments.id)
- invoiceNumber: text (unique) // Número de factura DIAN
- cufe: text // Código Único de Factura Electrónica
- xmlUrl: text // URL del XML firmado
- pdfUrl: text // URL del PDF
- issueDate: timestamp
- status: text // 'issued', 'void', 'credited'
- createdAt: timestamp

// Tabla: audit_logs (Auditoría de Acciones)
- id: varchar (UUID, PK)
- userId: varchar (FK -> users.id)
- action: text // 'create_user', 'update_service', 'delete_zone'
- resource: text // 'users', 'services', 'zones'
- resourceId: varchar
- changes: jsonb // JSON con cambios realizados
- ipAddress: text
- userAgent: text
- timestamp: timestamp

// Tabla: service_benefits (Beneficios del Servicio)
- id: varchar (UUID, PK)
- serviceId: varchar (FK -> services.id)
- type: text // 'text', 'image', 'icon'
- content: text // Texto del beneficio o URL
- iconName: text // Nombre del ícono (Lucide)
- displayOrder: integer
- isActive: boolean

// Tabla: notification_preferences (Preferencias de Notificación)
- id: varchar (UUID, PK)
- userId: varchar (FK -> users.id)
- emailNotifications: boolean
- smsNotifications: boolean
- whatsappNotifications: boolean
- paymentReminders: boolean
- marketingEmails: boolean
- updatedAt: timestamp
```

### 4.2 Configuración de Frecuencias y Cuotas

**Opciones de Frecuencia:**
- `weekly` (Semanal): Pago cada 7 días
- `biweekly` (Quincenal): Pago cada 14 días
- `monthly` (Mensual): Pago cada 30 días

**Cálculo Automático de Cuotas:**
```typescript
installmentValue = totalValue / installments
```

**Validaciones:**
- `endDate` debe ser posterior a `startDate`
- `installments` debe ser mayor a 0
- `totalValue` debe ser mayor a 0
- La duración del servicio debe permitir completar todas las cuotas según la frecuencia

---

## 5. SISTEMA DE AUTENTICACIÓN DIFERENCIADO

### 5.1 Flujo de Login

#### 5.1.1 Página de Inicio (Landing Page)
```
/ (raíz)
├── Sección Hero
├── Información del servicio
└── Opciones de Login:
    ├── [Botón] "Acceso Clientes" → /login?audience=customer
    └── [Botón] "Acceso Empleados" → /login?audience=employee
```

#### 5.1.2 Endpoints de Autenticación
```typescript
POST /api/auth/login
Body: {
  email: string,
  password: string,
  audience: 'customer' | 'employee' // Tipo de usuario
}

Response: {
  token: string, // JWT
  user: {
    id: string,
    email: string,
    fullName: string,
    roles: string[], // ['super_admin', 'zone_admin', 'customer']
    permissions: string[], // ['users:create', 'services:read', ...]
    assignedZones?: string[], // Para zone_admin
    assignedWorkCenters?: string[] // Para zone_admin
  }
}
```

#### 5.1.3 JWT Payload
```typescript
{
  userId: string,
  email: string,
  roles: string[],
  permissions: string[],
  scope: {
    zoneIds?: string[],
    workCenterIds?: string[]
  },
  audience: 'customer' | 'employee',
  iat: number,
  exp: number
}
```

### 5.2 Redirección Post-Login
```
Cliente → /products (Portal del Cliente)
Empleado/Admin → /admin/dashboard (Panel Administrativo)
```

---

## 6. ARQUITECTURA DE PORTALES

### 6.1 Portal del Cliente (Customer Portal)
**Ruta Base:** `/products`, `/profile`, `/payment-methods`, `/settings`

**Características:**
- Sidebar con navegación para clientes
- Vista de servicios disponibles y suscritos
- Gestión de pagos y cuotas
- Perfil de usuario
- Configuración de notificaciones

### 6.2 Panel Administrativo (Admin Dashboard)
**Ruta Base:** `/admin/*`

**Estructura de Navegación:**
```
/admin
├── /dashboard - Dashboard principal con métricas
├── /users - Gestión de usuarios
│   ├── /list - Listado de usuarios
│   ├── /create - Crear usuario
│   ├── /:id/edit - Editar usuario
│   └── /:id/permissions - Gestionar permisos
├── /roles - Gestión de roles y permisos
│   ├── /list - Listado de roles
│   ├── /create - Crear rol
│   └── /:id/edit - Editar rol
├── /services - Gestión de servicios
│   ├── /list - Listado de servicios
│   ├── /create - Crear servicio
│   ├── /:id/edit - Editar servicio
│   └── /:id/benefits - Gestionar beneficios
├── /geography - Gestión de centros y zonas
│   ├── /work-centers - Centros de trabajo
│   │   ├── /list
│   │   ├── /create
│   │   └── /:id/edit
│   ├── /zones - Zonas
│   │   ├── /list
│   │   ├── /create
│   │   └── /:id/edit
│   └── /assignments - Asignaciones
│       ├── /zone-admins - Asignar admins a zonas
│       └── /customers - Asignar clientes a zonas
├── /reports - Reportes y analíticas
│   ├── /payments - Reporte de pagos
│   ├── /zones - Reporte por zonas
│   ├── /installments - Estado de cuotas
│   └── /collections - Cobranza
└── /payment-config - Configuración de pagos
    └── /accounts - Cuentas de recepción
```

---

## 7. MIDDLEWARE Y SEGURIDAD

### 7.1 Middleware de Autorización

```typescript
// server/middleware/authMiddleware.ts
export function authorize(permissions: string[], options?: {
  scope?: 'zone' | 'workCenter',
  resourceId?: string
}) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    // 1. Verificar que el usuario esté autenticado
    if (!req.user) {
      return res.status(401).json({ error: 'No autenticado' });
    }

    // 2. Verificar permisos requeridos
    const hasPermission = permissions.every(
      permission => req.user.permissions.includes(permission)
    );

    if (!hasPermission) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }

    // 3. Verificar scope (zona/centro de trabajo) si aplica
    if (options?.scope && options?.resourceId) {
      const hasScope = checkScope(req.user, options.scope, options.resourceId);
      if (!hasScope) {
        return res.status(403).json({ 
          error: 'No tienes acceso a este recurso' 
        });
      }
    }

    next();
  };
}
```

### 7.2 Row-Level Security en Consultas

```typescript
// Ejemplo: Obtener clientes según scope del usuario
async getCustomers(adminUserId: string): Promise<Customer[]> {
  const admin = await getAdminWithScope(adminUserId);
  
  if (admin.roles.includes('super_admin')) {
    // Super admin ve todos los clientes
    return db.select().from(users).where(eq(users.role, 'customer'));
  }
  
  if (admin.roles.includes('zone_admin')) {
    // Zone admin solo ve clientes de sus zonas
    return db.select()
      .from(users)
      .innerJoin(customerZones, eq(users.id, customerZones.customerId))
      .where(
        and(
          eq(users.role, 'customer'),
          inArray(customerZones.zoneId, admin.assignedZones)
        )
      );
  }
  
  return [];
}
```

### 7.3 Seguridad - Checklist

- [x] **Autenticación JWT** con tokens firmados
- [x] **Contraseñas hasheadas** con bcrypt
- [x] **HTTPS** en producción
- [x] **Rate limiting** en endpoints de autenticación
- [x] **Validación de entrada** con Zod en todos los endpoints
- [x] **RBAC estricto** - Verificación de permisos en cada operación
- [x] **Scope-based access** - Filtrado por zona/centro de trabajo
- [x] **Auditoría de acciones** - Log de operaciones administrativas
- [x] **Encriptación de datos sensibles** - Cuentas de pago
- [x] **Protección CSRF** en formularios
- [x] **Content Security Policy** headers
- [x] **XSS Protection** - Sanitización de HTML
- [x] **SQL Injection Prevention** - Uso de ORM (Drizzle)

---

## 8. CONFIGURACIÓN DE PAGOS

### 8.1 Modelo de Datos - Cuentas de Pago

```typescript
// Tabla: payment_accounts
- id: string (UUID)
- accountType: enum('bank', 'nequi', 'daviplata', 'other')
- bankName: string
- accountNumber: string (encrypted)
- accountHolderName: string
- accountHolderDocument: string
- isActive: boolean
- isDefault: boolean // Cuenta por defecto
- createdAt: timestamp
- createdBy: string (FK -> users.id)
- updatedAt: timestamp

// Tabla: payment_account_config (Configuración por PSP)
- id: string (UUID)
- accountId: string (FK -> payment_accounts.id)
- psp: enum('wompi', 'epayco', 'payu') // Proveedor
- merchantId: string
- apiKey: string (encrypted)
- publicKey: string
- webhookUrl: string
- isActive: boolean
```

### 8.2 Funcionalidades

1. **Gestión de Cuentas:**
   - Crear/editar cuentas de recepción
   - Marcar cuenta como predeterminada
   - Activar/desactivar cuentas

2. **Integración con PSP:**
   - Configurar credenciales de Wompi/ePayco/PayU
   - Webhook URLs para notificaciones
   - Encriptación de claves API

3. **Visualización para Clientes:**
   - Mostrar información de pago (cuenta bancaria, Nequi, etc.)
   - Generar QR de pago (si aplica)
   - Instrucciones de pago

---

## 9. DISEÑO Y UX/UI

### 9.1 Principios de Diseño

1. **Responsive Design:**
   - Mobile First approach
   - Breakpoints: 320px, 768px, 1024px, 1440px
   - Grids flexibles con CSS Grid/Flexbox
   - Imágenes responsive con `srcset`

2. **Accesibilidad (WCAG 2.1 AA):**
   - Contraste de color mínimo 4.5:1
   - Navegación por teclado completa
   - ARIA labels en elementos interactivos
   - Textos alternativos en imágenes

3. **Usabilidad:**
   - Máximo 3 clics para cualquier acción principal
   - Feedback visual inmediato (loading states)
   - Mensajes de error claros y accionables
   - Confirmación antes de acciones destructivas

4. **Diseño Consistente:**
   - Sistema de diseño basado en Shadcn/ui
   - Paleta de colores definida (primary, secondary, accent)
   - Tipografía: Inter (sans-serif)
   - Iconografía: Lucide React

### 9.2 Componentes Clave

```
Componentes Compartidos:
├── DataTable - Tablas con paginación, filtros y ordenamiento
├── StatsCard - Tarjetas de métricas
├── ChartWidget - Gráficos (recharts)
├── FormBuilder - Constructor de formularios dinámicos
├── PermissionGuard - Control de visibilidad por permisos
├── ZoneSelector - Selector de zonas con búsqueda
└── UserAvatar - Avatar de usuario con fallback

Componentes Admin:
├── UserManagementTable - Gestión de usuarios
├── RolePermissionMatrix - Matriz de permisos por rol
├── ServiceConfigForm - Formulario de configuración de servicios
├── ZoneMap - Visualización de zonas (opcional: mapa)
├── PaymentDashboard - Dashboard de pagos
└── ReportGenerator - Generador de reportes

Componentes Cliente:
├── ServiceCard - Tarjeta de servicio
├── SubscriptionTimeline - Línea de tiempo de suscripción
├── PaymentHistory - Historial de pagos
└── InstallmentTracker - Seguimiento de cuotas
```

---

## 10. ESCALABILIDAD Y RENDIMIENTO

### 10.1 Base de Datos

1. **Índices:**
```sql
-- Índices críticos
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_subscriptions_user ON subscriptions(user_id);
CREATE INDEX idx_payments_subscription ON payments(subscription_id);
CREATE INDEX idx_customer_zones_zone ON customer_zones(zone_id);
CREATE INDEX idx_zone_admin_assignments_user ON zone_admin_assignments(user_id);
CREATE INDEX idx_zone_admin_assignments_zone ON zone_admin_assignments(zone_id);
```

2. **Particionamiento:**
   - Particionar tabla `payments` por fecha (mensual)
   - Particionar tabla `audit_logs` por fecha (mensual)

3. **Archivado:**
   - Archivar suscripciones inactivas > 1 año
   - Archivar pagos > 2 años en tabla histórica

### 10.2 Caching

1. **Redis (futuro):**
   - Cache de sesiones JWT
   - Cache de permisos de usuario
   - Cache de métricas del dashboard

2. **React Query:**
   - Cache de listas con `staleTime: 5 * 60 * 1000` (5 min)
   - Invalidación por mutación
   - Prefetch de datos relacionados

### 10.3 API Rate Limiting

```typescript
// Por usuario autenticado
- 100 req/min para operaciones de lectura
- 30 req/min para operaciones de escritura
- 10 req/min para endpoints de autenticación
```

---

## 11. PLAN DE IMPLEMENTACIÓN DEL MVP

### 11.1 Fase 1: Fundación (Semana 1-2)
- [ ] Migración de esquema de base de datos (roles, permisos, geografía)
- [ ] Middleware de autorización con RBAC
- [ ] Sistema de roles y permisos inicial
- [ ] Seed de datos: roles, permisos y usuario super admin

### 11.2 Fase 2: Autenticación Diferenciada (Semana 2-3)
- [ ] Landing page con opciones de login
- [ ] Login diferenciado (customer vs employee)
- [ ] JWT con payload extendido (roles, permisos, scope)
- [ ] Redirección post-login según rol

### 11.3 Fase 3: Panel Administrativo - Usuarios (Semana 3-4)
- [ ] Dashboard administrativo base
- [ ] Gestión de usuarios (CRUD)
- [ ] Gestión de roles y permisos
- [ ] Asignación de roles a usuarios
- [ ] Bloqueo/desbloqueo de usuarios

### 11.4 Fase 4: Gestión de Servicios (Semana 4-5)
- [ ] CRUD de servicios con configuración avanzada
- [ ] Gestión de beneficios (texto/imagen)
- [ ] Upload de imágenes de servicios
- [ ] Configuración de frecuencias y cuotas
- [ ] Vista previa para clientes

### 11.5 Fase 5: Estructura Organizacional (Semana 5-6)
- [ ] CRUD de centros de trabajo
- [ ] CRUD de zonas
- [ ] Asignación de zonas a centros de trabajo
- [ ] Asignación de administradores a zonas
- [ ] Asignación de clientes a zonas

### 11.6 Fase 6: Reportes y Analíticas (Semana 6-7)
- [ ] Dashboard de métricas por zona
- [ ] Dashboard de métricas por centro de trabajo
- [ ] Dashboard de métricas por administrador
- [ ] Reporte de pagos (pagados/pendientes)
- [ ] Reporte de cuotas (pagadas/pendientes)
- [ ] Exportación de reportes (CSV/PDF)

### 11.7 Fase 7: Configuración de Pagos (Semana 7-8)
- [ ] CRUD de cuentas de pago
- [ ] Encriptación de datos sensibles
- [ ] Configuración de PSP (Wompi/ePayco)
- [ ] Vista de información de pago para clientes

### 11.8 Fase 8: Testing y Refinamiento (Semana 8-9)
- [ ] Testing E2E con Playwright
- [ ] Pruebas de permisos y RBAC
- [ ] Pruebas de seguridad
- [ ] Optimización de rendimiento
- [ ] Corrección de bugs

### 11.9 Fase 9: Deployment (Semana 9)
- [ ] Configuración de producción
- [ ] Migraciones de base de datos
- [ ] Variables de entorno de producción
- [ ] Monitoreo y logs
- [ ] Documentación de usuario

---

## 12. MÉTRICAS DE ÉXITO DEL MVP

### 12.1 Funcionales
- ✅ 3 roles de usuario funcionando (super admin, zone admin, customer)
- ✅ Sistema de permisos granular implementado
- ✅ Gestión completa de servicios con beneficios
- ✅ Estructura organizacional (centros, zonas, asignaciones)
- ✅ Reportes básicos funcionando
- ✅ Configuración de cuentas de pago

### 12.2 Técnicas
- ✅ Tiempo de carga < 3 segundos
- ✅ 95% uptime
- ✅ 0 vulnerabilidades críticas de seguridad
- ✅ Responsive en 3 dispositivos (móvil, tablet, desktop)
- ✅ Cumplimiento WCAG 2.1 AA

### 12.3 Negocio
- ✅ 100 usuarios concurrentes soportados
- ✅ 1000 clientes gestionados sin degradación
- ✅ Tiempo de respuesta API < 500ms (p95)

---

## 13. STACK DE DESARROLLO

### 13.1 Tecnologías Core
```json
{
  "backend": {
    "runtime": "Node.js 20+",
    "framework": "Express.js",
    "language": "TypeScript",
    "orm": "Drizzle ORM",
    "database": "PostgreSQL 14+",
    "auth": "JWT + bcrypt"
  },
  "frontend": {
    "framework": "React 18",
    "language": "TypeScript",
    "routing": "Wouter",
    "state": "TanStack Query v5",
    "ui": "Shadcn/ui + Tailwind CSS",
    "forms": "React Hook Form + Zod",
    "icons": "Lucide React"
  },
  "dev_tools": {
    "bundler": "Vite",
    "testing": "Playwright (E2E)",
    "linting": "ESLint + Prettier"
  }
}
```

### 13.2 Dependencias Adicionales

```bash
# Autenticación y seguridad
npm install jsonwebtoken bcrypt crypto-js

# Validación
npm install zod zod-validation-error

# Utilidades
npm install date-fns nanoid

# Visualización de datos
npm install recharts

# Upload de archivos (futuro)
npm install multer @types/multer
```

---

## 14. CONSIDERACIONES FINALES

### 14.1 Seguridad
- Implementar Content Security Policy (CSP)
- Configurar CORS adecuadamente
- Auditoría de logs para acciones administrativas
- Backup automático de base de datos (diario)
- Encriptación de datos sensibles en reposo

### 14.2 Escalabilidad
- Preparar para migración a microservicios (futuro)
- Diseñar API RESTful con versionado (/api/v1/)
- Considerar CDN para assets estáticos
- Implementar caching estratégico

### 14.3 Mantenibilidad
- Documentación de API con Swagger/OpenAPI
- Comentarios en código para lógica compleja
- Tests unitarios para lógica de negocio crítica
- Versionado semántico (SemVer)

### 14.4 UX/UI
- Modo oscuro (dark mode)
- Internacionalización (i18n) - Español por defecto
- Animaciones sutiles con Framer Motion
- Skeleton loaders para mejor percepción de carga

---

## 15. PRÓXIMOS PASOS POST-MVP

1. **Notificaciones Push** - Firebase Cloud Messaging
2. **App Móvil Nativa** - React Native
3. **Facturación Electrónica DIAN** - Integración completa
4. **Pagos Online** - Pasarela de pagos integrada
5. **Reportes Avanzados** - Business Intelligence
6. **Chat de Soporte** - Sistema de tickets
7. **Automatización** - Recordatorios de pago automáticos
8. **Multi-tenancy** - Soporte para múltiples empresas

---

**Documento creado:** 5 de Octubre, 2024  
**Versión:** 1.0  
**Autor:** Sistema de Desarrollo MVP  
**Estado:** En Desarrollo
