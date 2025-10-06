# Overview

This project is a Colombian subscription billing platform enabling customers to create accounts, manage payments, subscribe to services with flexible plans, and receive DIAN-compliant electronic invoices. It supports end-users and administrators with features like recurring payments, dunning management, and comprehensive reporting. The platform aims to provide a robust, secure, and user-friendly solution for managing subscriptions, with a focus on compliance with Colombian regulations and a scalable architecture.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

The frontend uses React with TypeScript, Vite for building, Wouter for routing, and TanStack Query for server state. UI components are built with shadcn/ui (Radix UI) and styled using Tailwind CSS, following a design system inspired by Stripe for clarity and efficiency. The Inter font is used for readability. State management relies on React hooks for local state and React Query for server state, with theming handled by the Context API and localStorage.

## Backend Architecture

The backend is built with Express.js and TypeScript, featuring a modular route registration system and an in-memory storage abstraction for development. It includes custom Vite middleware for HMR, request/response logging, and centralized error handling.

## Data Storage Solutions

The platform uses Drizzle ORM with PostgreSQL (via Neon serverless) for database operations. It employs a schema-first approach, type-safe database interactions, and Zod for runtime validation. The schema is designed to support Colombian identity requirements (CC, CE, NIT, PA) and includes an abstraction layer for storage.

## Authentication & Authorization

Authentication is based on email/password, with session management using httpOnly cookies. The system supports Colombian document types for identity and incorporates explicit Habeas Data consent capture (Ley 1581/2012) with consent metadata tracking. A comprehensive Role-Based Access Control (RBAC) system with granular permissions and role assignments (Super Admin, Zone Admin, Customer) is implemented, supporting zone-level permission overrides. Security enhancements include mandatory JWT_SECRET, httpOnly cookies for tokens, and user data model overhaul to use Colombian identity documents, ensuring session isolation and protection against unauthorized data access.

### Session Security & Token Revocation
*   **Active Session Tracking:** `activeSessions` table tracks all valid user sessions with sessionToken, userId, deviceFingerprint, ipAddress, userAgent, isValid flag, and expiration timestamps
*   **Automatic Session Invalidation:** When a user logs in or registers, all previous sessions for that user are automatically invalidated, preventing role confusion when multiple users share the same browser
*   **Middleware Session Validation:** `authenticateUser` middleware verifies both JWT validity AND active session existence before allowing requests, ensuring revoked tokens cannot be used
*   **Frontend Session Detection:** Client-side error handler detects `sessionInvalidated: true` responses and automatically reloads the page, forcing re-authentication
*   **Session Activity Tracking:** `lastActivity` timestamp updated on each authenticated request for monitoring and potential future inactivity checks
*   **Automatic Cleanup:** `cleanExpiredSessions()` method removes expired session records from database
*   **Security Benefits:** Prevents scenario where client interface displays with employee permissions after shared browser login, ensures immediate token revocation takes effect

## UI/UX Decisions

The UI features a collapsible sidebar navigation. Service detail pages display active subscriptions with progress bars for payments and installments. Subscription cards prioritize service name and code, with reduced text sizes for details. The "Mis Suscripciones Activas" section on the Products page displays comprehensive service information. Profile management includes personal info, security tabs (password change, 2FA, session management, account deletion), and notification/communication preferences. 

**Consecutive Numbering System:** Each service has its own consecutive number configuration (2, 3, or 4 digits), configured at service creation/editing. Consecutives are service-specific, meaning each service has its own range of available/assigned numbers. Administrators see consecutive statistics (total, available, assigned) when editing a service. Clients see a simplified consecutive selector without counters during subscription.

**Multiple Subscriptions:** Customers can subscribe multiple times to the same service. Each subscription card for active services includes an "Agregar Suscripción Adicional" (Add Additional Subscription) button that opens the subscription modal for consecutive selection and initial payment, enabling customers to manage multiple parallel subscriptions to the same service with different consecutive numbers.

### Admin Portal Features
*   **Real-Time Dashboard Metrics:** GET `/api/admin/stats` endpoint provides live business intelligence metrics (total clients, payments count, active subscriptions, monthly revenue, pending payments amount). Dashboard displays 6 statistics cards with Colombian Peso (COP) formatting, recent subscription activity, and upcoming payments. Uses Drizzle ORM's `inArray` for efficient bulk user lookups. Error handling with clear UI feedback when API fails.
*   **User Management:** View, search, and edit all system users (including admins and clients) with role-based filtering
*   **Service Management:** Complete CRUD operations for services with all parameters (name, code, description, price, payment frequency, installments, dates, includes, consecutive digits). Each service has its own consecutive digit configuration (2, 3, or 4 digits) that determines the range of available consecutive numbers for that specific service. Consecutive statistics (total, available, assigned) are displayed when editing a service.
*   **Client Management:** Dedicated client view with search, edit capabilities, and access to client subscriptions
*   **Client Subscription View:** Detailed view of all subscriptions for a specific client, showing payment progress, installment status, and subscription details
*   **Manual Payment Registration:** Administrators can register payments received via alternative methods (transfer, cash, check, consignation) with automatic calculation of installments covered and date advancement
*   **Payment Frequencies:** Support for seven frequency options (Diaria, Semanal, Quincenal, Mensual, Trimestral, Semestral, Anual) across all management interfaces
*   **Roles & Permissions Management:** Complete RBAC interface for creating, editing, and deleting roles with granular permission assignments. System roles (super_admin, zone_admin, customer) are protected from modification/deletion through server-side validation
*   **System Configuration:** Centralized configuration interface with tabbed sections for General settings, Company info, Notifications, SMTP config, and Consecutives management

## Technical Implementations

### Automated Payment Reminders
*   **Scheduled Task System:** Cron job-based scheduler using `node-cron` library runs daily at 9:00 AM Colombia time
*   **Reminder Logic:**
    *   Queries active subscriptions with payment dates within next 3 days (configurable)
    *   Sends formatted email reminders with payment details, service info, next payment date, and cutoff date
    *   Uses existing `sendPaymentReminderEmail` service with professional HTML email templates
    *   Calculates cutoff date based on service grace period (default: 3 days after payment date)
*   **Scheduler Service:** `server/services/reminderScheduler.ts` exports `initPaymentReminderScheduler()` initialized on server startup
*   **Admin Test Endpoint:** POST `/api/admin/test-reminders` allows administrators to manually trigger reminder checks with configurable `daysBefore` parameter
*   **Storage Integration:** Uses `storage.getSubscriptionsNeedingReminder(daysBefore)` method to query subscriptions with upcoming payments
*   **Error Handling:** Individual email failures logged without affecting other reminder sends; comprehensive logging for monitoring scheduler activity

The platform includes a complete payment processing flow with installment payments, full balance payment options, and automatic recalculation of payment dates. Subscription creation features auto-generated codes, frequency handling (Diaria, Semanal, Quincenal, Mensual, Trimestral, Semestral, Anual), and initial payment selection with corrected installment logic where the initial payment is mandatory and counts as the first installment. Registration forms support Colombian identity document types and consent preferences. Resend is configured for email delivery, with development mode restrictions. Email service includes verification, welcome, password reset, and payment reminder templates with professional HTML styling and Colombian localization.

### Payment Checkout System
*   **Dedicated Payment Page:** `/payment/:subscriptionId` route for processing individual installment payments
*   **Atomic Transaction Handling:**
    *   Subscription created with status='pending', paidAmount='0', paidInstallments=0
    *   Payment processing (POST `/api/payments`) handled atomically via database transaction
    *   Single transaction creates payment record AND updates subscription (status, paidAmount, paidInstallments, nextPaymentDate)
    *   Status transitions: pending → active (first payment) → completed (full payment)
    *   GET `/api/subscriptions/:id` endpoint with authentication and ownership verification
*   **Payment Method Management:**
    *   User can save payment methods (card information: last 4 digits, expiry)
    *   Supports multiple saved payment methods with default selection
    *   API endpoints: GET/POST/DELETE `/api/payment-methods`, PATCH `/api/payment-methods/:id/default`
*   **Enhanced Payment Simulation:**
    *   Multi-stage processing: validation → funds verification → processing
    *   10% randomized error simulation (card declined, insufficient funds, security rejection)
    *   Visual feedback with processing states and error handling
    *   Retry mechanism for failed payments
*   **CardPaymentForm Component:** Reusable form with validation for card number, expiry, CVV, and card holder name
*   **Installment Logic:** Initial payment recommended as (total/installments), remaining balance divided by (installments - 1)

### Manual Payment Processing (Admin)
*   **Alternative Payment Methods:** Support for cash, transfer, check, and consignation payments registered by administrators
*   **Smart Installment Calculation:**
    *   Calculates installments covered based on payment amount with 0.5% tolerance for decimal precision
    *   Uses floor() to count only complete installments, preventing premature advancement
    *   Ensures paidInstallments never decreases and caps correctly based on subscription status
    *   Handles edge cases: partial payments, exact installments, multiple installments, final payment
*   **Automatic Date Advancement:** nextPaymentDate advances by the exact number of newly credited installments (0 for partial, 1+ for complete)
*   **Transaction Safety:** All payment processing handled atomically via database transactions
*   **Endpoint Security:** POST `/api/admin/payments/manual` protected with authentication and admin role verification
*   **Payment Schema Validation:** adminManualPaymentSchema validates subscriptionId, amount, paymentMethod, paymentDate, transactionId

# External Dependencies

*   **Payment Service Providers (PSPs):**
    *   **Wompi:** Primary PSP for tokenized card/Nequi payments and future charges.
    *   **ePayco:** Secondary PSP for subscriptions and recurring billing (REST API).
    *   Webhook handling for payment events (paid, failed, canceled, refund) with signature verification and idempotency.
*   **Electronic Invoicing:**
    *   DIAN electronic invoicing system integration for Colombian tax compliance.
    *   UBL 2.1 XML format support.
    *   PDF and XML storage for invoice downloads.
*   **Email Notifications:**
    *   Resend for email delivery of payment reminders and account notifications.
*   **UI Libraries:**
    *   Radix UI primitives for accessible components.
    *   Lucide React for iconography.
    *   date-fns for date manipulation.
    *   cmdk for command palette.
    *   embla-carousel-react for carousels.
*   **Development Tools:**
    *   ESBuild for production bundling.
    *   PostCSS with Tailwind and Autoprefixer.
    *   tsx for TypeScript execution.
    *   Replit-specific development plugins (cartographer, dev-banner, runtime-error-modal).