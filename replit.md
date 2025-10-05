# Overview

This is a Colombian subscription billing platform web application that enables customers to create accounts, manage payment methods, subscribe to services with flexible payment plans, and receive DIAN-compliant electronic invoices. The platform supports both end users and administrators, with features for recurring payments, dunning management, and comprehensive reporting.

## Recent Changes (October 2024)

**Security Enhancements - Employee Login & Token Storage (October 5, 2024):**
- ✅ **Mandatory JWT Secret**: Server now requires JWT_SECRET environment variable (fails fast if not set)
- ✅ **httpOnly Cookies**: Migrated from localStorage to httpOnly cookies for secure token storage
  - Prevents XSS attacks from stealing authentication tokens
  - Cookie settings: httpOnly=true, sameSite='lax', secure (in production), maxAge=7 days
- ✅ **Backend Cookie Support**:
  - Added cookie-parser middleware to Express
  - Auth middleware reads tokens from cookies first, falls back to Authorization header
  - POST /api/auth/login sets auth_token cookie and returns user data
  - POST /api/auth/logout clears the auth_token cookie
- ✅ **Frontend Cookie Integration**:
  - AuthContext updated to use cookies (no localStorage for tokens)
  - All fetch requests include `credentials: 'include'` to send cookies
  - EmployeeLogin component uses AuthContext for secure authentication
  - Query client configured with credentials for all authenticated requests
- ✅ **E2E Tests Passed**: Employee login flow verified with cookie-based authentication
- 🔒 **Security**: No localStorage usage, XSS-protected tokens, mandatory secret enforcement

**RBAC System Implementation (October 5, 2024):**
- ✅ **Database Schema**: Created 11 new tables for complete RBAC system
  - Core RBAC: roles, permissions, role_permissions, user_roles, zone_admin_permissions
  - Organizational: work_centers, zones, zone_work_center_map, zone_admin_assignments, customer_zones
- ✅ **Roles & Permissions Seeded**: 3 system roles with granular permissions
  - super_admin: 33 global permissions (full system access)
  - zone_admin: 12 limited permissions (scoped to assigned zones)
  - customer: 4 basic permissions (self-service only)
- ✅ **Authentication Middleware Enhanced**:
  - getUserRolesAndPermissions() loads user roles and permissions on each request
  - Optimized queries: eliminated N+1 pattern using inArray()
  - Supports zone-level permission overrides (grant/revoke)
  - AuthRequest includes roles[] and permissions[] arrays
- ✅ **Authorization Middleware Created**:
  - requirePermission(name): Check single permission
  - requireAnyPermission(names[]): Check if user has any of the permissions
  - requireAllPermissions(names[]): Check if user has all permissions
  - requireRole(roles[]): Check if user has any of the roles
  - hasPermission() and hasRole() helper functions
- ✅ **API Route Added**: GET /api/auth/me returns user with roles and permissions
- ✅ **E2E Tests Passed**: Verified admin user has super_admin role with 33 permissions
- 🔒 **Admin User**: admin@example.com / Admin123! (super_admin role assigned)

**MVP Requirements Document Created (October 5, 2024):**
- 📋 Created comprehensive technical requirements document: `REQUIREMENTS_MVP.md`
- 🎯 Defined multi-role architecture (Super Admin, Zone Admin, Customer)
- 🔐 Detailed RBAC system with 20+ granular permissions
- 🏢 Organizational structure (Work Centers, Zones, Assignments)
- 📊 Admin dashboard with analytics by zone/center/admin
- 🔑 Differentiated login flow (customers vs employees)
- 📅 9-phase implementation plan (9 weeks)

**CRITICAL SECURITY UPDATES (October 5, 2024):**
- **Complete User Data Model Overhaul**: Replaced username-based auth with Colombian identity documents (CC, CE, NIT, PA)
- **New User Fields**: documentType, documentNumber, fullName, phone, whatsappConsent, emailConsent
- **Privacy & Security Enhancements**:
  - All API routes now PROTECTED with authentication middleware
  - User can ONLY see their own subscriptions, payments, and data
  - Backend automatically uses req.user.id - prevents users from accessing other users' data
  - Changed `/api/subscriptions/user/:userId` to `/api/subscriptions/my-subscriptions` (auth required)
  - Payment routes verify subscription ownership before allowing operations
  - No hardcoded user IDs in frontend - uses AuthContext user object
- **Session Isolation**: Each user has completely private session and data
- **Database Reset**: All tables recreated with new secure schema
- **Seed Data**: Admin user (admin@example.com / Admin123!) and 2 sample services
- **Logout Fix**: Fixed logout button in AppSidebar - now correctly clears session and redirects to login

**Payment Processing System (October 4, 2024):**
- Implemented complete payment processing flow with POST /api/payments endpoint
- Connected ServiceDetail page to real APIs (GET /api/services/:id, GET /api/subscriptions/user/:userId)
- Integrated PaymentAdjustmentModal with payment mutation for processing installment payments
- Added "Pagar Cuota" (pay installment) and "Pagar Total" (pay full) functionality
- Payment modal shows suggested payment per installment with warnings for over/underpayment
- Automatic recalculation of paidInstallments and nextPaymentDate after each payment
- Error handling with res.ok checks for 404 services and failed API requests
- Protected against division by zero when remainingInstallments = 0
- Query invalidation ensures UI updates after successful payments

**Subscription Creation System:**
- Implemented subscription creation flow with POST /api/subscriptions endpoint
- Connected Products page to real service APIs (GET /api/services)
- SubscriptionModal allows users to select initial payment amount
- Subscription codes auto-generated (SR0001, SR0002, etc.)
- Frequency handling supports both Spanish (Mensual, Semanal, Quincenal) and English (Monthly, Weekly, Biweekly)
- Next payment date calculated based on configured frequency
- Temporary userId "temp-user-1" used until authentication is implemented

**Registration & Authentication System:**
- Spanish registration form with Colombian identity document fields
- Document types: CC (Cédula de Ciudadanía), CE (Cédula de Extranjería), NIT, PA (Pasaporte)
- Required fields: documentType, documentNumber, fullName, phone, email, password
- Optional communication preferences: whatsappConsent, emailConsent
- Profile page dynamically shows authenticated user's real data
- No test/mock data in production

**Email Configuration (Resend):**
- ✅ Resend integration configured and working
- ⚠️ Development mode: Only sends to fran.kja95@gmail.com
- 📋 For production: Verify domain at resend.com/domains and update FROM_EMAIL
- ❌ WhatsApp/SMS: Not configured (intentionally disabled)

## Previous Changes (October 2024)

**Navigation & Layout:**
- Implemented collapsible sidebar navigation with all main sections (Servicios, Perfil, Medios de Pago, Configuración)
- Removed standalone "Panel" - now integrated within service detail views
- Service detail pages accessible by clicking on subscribed services

**Service Management:**
- Service detail pages show all active subscriptions for a specific service
- Each service configured by administrator includes:
  - Start date and end date (service validity period)
  - List of included features/benefits with checkmarks
  - Service code and description
- Main display shows SERVICE NAME (e.g., "Servicio Premium") instead of service code
- Multiple subscriptions for the same service are supported and displayed together
- Each subscription has a unique subscription code (SR0001, SR0002, etc.)
- Each subscription card displays:
  - Service name as title (not "Suscripción #1")
  - Unique subscription code (SR0001, SR0002, etc.) in smaller text
  - Payment progress (e.g., 130.000/150.000 COP)
  - Installment progress (e.g., 10/12 cuotas)
  - Service period dates (start and end)
  - First 3 included features with checkmarks (+ count if more)
  - Reduced text sizes for codes and values (2/3 of original)

**Active Subscriptions Display (Products Page):**
- "Mis Suscripciones Activas" cards display complete service information:
  - Service name shown in card background image area
  - No duplicate title to save space
  - Service period dates (start and end) with Colombian format
  - Complete list of included features/benefits with checkmarks
  - "Suscrito" badge and "Ver Detalles" button
- Non-subscribed services show: name, description, and price

**Subscription & Payment Flow:**
- Number of installments is pre-configured by administrator (not user-selectable)
- User only selects initial payment amount (optional)
- Remaining installments are calculated automatically based on: (total - initial payment) / configured installments
- Users can adjust payment amount when paying an installment
- Option to pay full remaining balance at any time
- Payment adjustment modal shows:
  - Suggested payment per installment
  - Warnings for overpayment
  - Alerts for underpayment with automatic recalculation
  - Success message when paying full balance

**Profile & Security:**
- Profile page reorganized with tabs: "Información Personal" and "Seguridad"
- Security tab includes:
  - Password change functionality
  - Two-factor authentication (2FA) setup
  - Active sessions management with device tracking
  - Account deletion (danger zone)

**Settings & Preferences:**
- Notification preferences (email, SMS, payment reminders)
- Communication preferences (marketing, newsletters)
- Language and timezone settings

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

**Framework & Tooling:**
- React with TypeScript as the primary UI framework
- Vite as the build tool and development server
- Wouter for lightweight client-side routing
- TanStack Query (React Query) for server state management and data fetching

**UI Component System:**
- shadcn/ui components built on Radix UI primitives for accessible, composable interfaces
- Tailwind CSS for utility-first styling with custom design tokens
- Design system inspired by Stripe patterns emphasizing trust, clarity, and efficiency
- Comprehensive theming support (light/dark mode) using CSS variables
- Inter font family for optimal readability in data-dense interfaces

**State Management:**
- Local component state with React hooks
- Server state managed through React Query with custom query client configuration
- Theme state managed via Context API with localStorage persistence

## Backend Architecture

**Server Framework:**
- Express.js as the HTTP server framework
- TypeScript for type safety across the entire stack
- Custom route registration system with modular organization
- In-memory storage abstraction (MemStorage) designed for easy migration to persistent databases

**Development Experience:**
- Custom Vite middleware integration for HMR in development
- Replit-specific plugins for enhanced development workflow
- Request/response logging middleware for debugging
- Centralized error handling

## Data Storage Solutions

**Database & ORM:**
- Drizzle ORM configured for PostgreSQL (via Neon serverless)
- Schema-first approach with type-safe database operations
- WebSocket connection support for serverless PostgreSQL
- Migration system configured in `drizzle.config.ts`
- Zod integration for runtime validation through drizzle-zod

**Current Schema:**
- User authentication table with username/password
- Designed for extension to support Colombian identity requirements (document types: CC, CE, NIT, PA)
- Storage interface abstraction allows switching between in-memory and database implementations

## Authentication & Authorization

**Identity Management:**
- Email/password authentication foundation
- Session management using httpOnly cookies via connect-pg-simple
- Planned email verification workflow before billing actions
- Password reset with signed tokens
- Support for Colombian document types (CC, CE, NIT, PA)

**Consent & Compliance:**
- Explicit Habeas Data consent capture per Ley 1581/2012
- Consent metadata tracking (timestamp, IP, policy version)
- Privacy policy integration with consent checkboxes

## External Dependencies

**Payment Service Providers (PSP Integration):**
- **Wompi:** Primary PSP using acceptance token workflow and Payment Sources for tokenized card/Nequi payments, enabling future charges without user presence
- **ePayco:** Secondary PSP with REST API supporting subscriptions and recurring billing (sandbox testing available)
- Webhook handling with signature verification and idempotency for payment events (paid, failed, canceled, refund)

**Electronic Invoicing (DIAN Compliance):**
- Integration with DIAN electronic invoicing system for Colombian tax compliance
- UBL 2.1 XML format support
- PDF and XML storage for invoice downloads
- Triggered automatically on successful payments when legally required

**Email & SMS Notifications:**
- Email delivery for payment reminders and account notifications
- SMS messaging for subscription alerts and payment reminders
- Configurable notification frequencies (daily, weekly, biweekly, monthly)

**Third-Party UI Libraries:**
- Radix UI primitives for accessible components (dialogs, dropdowns, selects, etc.)
- Lucide React for consistent iconography
- date-fns for date manipulation and formatting
- cmdk for command palette functionality
- embla-carousel-react for carousel implementations

**Development Tools:**
- ESBuild for production bundling
- PostCSS with Tailwind and Autoprefixer
- tsx for TypeScript execution in development
- Replit-specific development plugins (cartographer, dev-banner, runtime-error-modal)