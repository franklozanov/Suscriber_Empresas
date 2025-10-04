# Design Guidelines: Colombian Subscription Billing Platform

## Design Approach

**Selected Approach:** Design System with Stripe-inspired patterns
**Justification:** This utility-focused billing platform requires trust, clarity, and efficiency. Stripe's design excellence in payment interfaces combined with Material Design's form patterns will ensure professional, compliant user experiences.

**Core Principles:**
- Trust through minimalism and clarity
- Efficiency in data-heavy workflows
- Professional consistency across billing touchpoints
- Compliance-first information architecture

## Core Design Elements

### A. Color Palette

**Light Mode:**
- Primary: 230 60% 45% (Professional blue for CTAs, links)
- Surface: 0 0% 100% (Pure white backgrounds)
- Border: 220 13% 91% (Subtle dividers)
- Text Primary: 220 13% 18% (High contrast body text)
- Text Secondary: 220 9% 46% (Supporting text, labels)
- Success: 142 71% 45% (Payment success, active subscriptions)
- Warning: 38 92% 50% (Dunning alerts, retry states)
- Error: 0 84% 60% (Failed payments, validation errors)

**Dark Mode:**
- Primary: 230 60% 55% (Lighter blue for better contrast)
- Surface: 220 13% 10% (Deep dark background)
- Border: 220 13% 20% (Visible dark dividers)
- Text Primary: 0 0% 98% (High contrast light text)
- Text Secondary: 220 9% 65% (Muted light text)
- Success: 142 71% 55%
- Warning: 38 92% 60%
- Error: 0 84% 70%

### B. Typography

**Font Stack:** Inter (via Google Fonts CDN) - exceptional readability for data-dense interfaces

**Hierarchy:**
- Display: 600 weight, 2.5rem (Hero headings, dashboard titles)
- H1: 600 weight, 2rem (Page titles)
- H2: 600 weight, 1.5rem (Section headers, card titles)
- H3: 500 weight, 1.25rem (Subsections, form groups)
- Body: 400 weight, 1rem (Paragraph text, descriptions)
- Small: 400 weight, 0.875rem (Labels, helper text, metadata)
- Code/Mono: JetBrains Mono, 400 weight, 0.875rem (IDs, tokens, technical data)

### C. Layout System

**Spacing Primitives:** Tailwind units 1, 2, 4, 6, 8, 12, 16, 24
- Tight spacing (1-2): Icon-text gaps, badge padding
- Standard spacing (4-6): Form field gaps, card padding
- Generous spacing (8-12): Section margins, dashboard grid gaps
- Spacious (16-24): Page-level sections, dashboard containers

**Container Strategy:**
- Dashboard: max-w-7xl mx-auto px-4
- Forms/Content: max-w-4xl mx-auto px-4
- Narrow content: max-w-2xl mx-auto px-4

### D. Component Library

**Navigation:**
- Top bar: Fixed, glass-morphism effect (backdrop-blur-lg bg-white/80 dark:bg-gray-900/80), subtle bottom border
- Sidebar (admin): 280px width, collapsible on mobile, active state with primary color accent bar
- Breadcrumbs: For multi-step flows (checkout, admin navigation)

**Forms:**
- Input fields: 2.75rem height, rounded-lg borders, focus ring with primary color
- Labels: Small text, 500 weight, above inputs with mb-1.5
- Validation: Inline error messages below fields with error color, success checkmarks in green
- Required indicators: Red asterisk or "(required)" in small text
- Colombian ID fields: Dropdown for document_type + text input for document_number in grid layout

**Cards & Containers:**
- Standard card: White/dark surface, rounded-xl, subtle shadow, p-6
- Plan cards: Vertical layout, highlighted border for recommended, price prominence (3xl text)
- Subscription cards: Status badge (top-right), key info in grid, action buttons at bottom
- Invoice cards: Two-column layout (invoice details left, download/status right)

**Data Display:**
- Tables: Stripe pagination pattern, row hover states, zebra striping in light mode only
- Stats/Metrics: Large number (2.5xl), label below (small text), icon left-aligned
- Status badges: Rounded-full px-3 py-1, color-coded (green=active, yellow=past_due, red=failed, gray=canceled)
- Timeline: Vertical for payment history, left-aligned icons, connecting lines

**Buttons & Actions:**
- Primary: Primary color bg, white text, rounded-lg, px-6 py-2.5, 500 weight
- Secondary: Border with primary color, primary text, same dimensions
- Danger: Error color bg for cancellations/deletions
- Icon buttons: Square 2.5rem, rounded-lg, hover bg-gray-100 dark:bg-gray-800
- Loading states: Spinner or skeleton screens for async operations

**Feedback & Overlays:**
- Toast notifications: Bottom-right, slide-in animation, auto-dismiss (4s for success, manual for errors)
- Modals: Centered, max-w-md, backdrop-blur, confirm/cancel actions at bottom
- Progress indicators: Stepped progress for checkout/onboarding
- Empty states: Icon + heading + description + CTA, centered in container

### E. Animations

**Minimal, purposeful motion:**
- Page transitions: None (instant)
- Modal/toast: 200ms ease-out slide/fade
- Button hover: 150ms ease transform scale-102
- Loading spinners: Slow smooth rotation

**Prohibited:**
- Scroll-triggered animations
- Decorative motion
- Parallax effects

## Page-Specific Guidelines

### Authentication Pages
- Centered single-column layout (max-w-md)
- Logo/brand at top
- Clear form with spacing between fields
- Social login options (if applicable) with divider
- Links to terms, privacy policy in footer

### Customer Dashboard
- Grid layout: 3-column on desktop for metrics, 2-column for subscriptions/invoices
- Active subscription card prominently displayed
- Payment method card with update CTA
- Invoice list with pagination
- Quick actions: Cancel subscription, update payment method

### Subscription Checkout
- 2-column layout (lg+): Plan details left, payment form right
- Mobile: Stacked, plan summary sticky at bottom
- Wompi integration: Hosted iframe embedded in right column
- Privacy policy/terms checkboxes before submit
- Clear pricing breakdown with Colombian peso (COP) formatting

### Admin Panel
- Left sidebar navigation
- Top bar with search, notifications, profile
- Dashboard: 4-column KPI grid, charts for revenue/churn
- Tables: Subscription list, user list, webhook logs
- Filters: Top bar with date range, status, plan type

### Invoice Page
- PDF preview or download button prominence
- Invoice details table: Item, quantity, price, total
- DIAN compliance data clearly labeled
- Print-optimized layout

## Images

**Logo/Brand:** Place in top-left of navigation, 120px width max

**Empty States:** Illustrative SVG icons (from Heroicons outline set) for:
- No subscriptions: credit-card icon
- No invoices: document-text icon
- No payment methods: wallet icon

**Not Required:** Hero images (utility app), decorative graphics, or background imagery. Focus on clarity and data.