# GeniusLab Booking Platform

## Overview
Children's creative education studio booking platform for GeniusLab in Thessaloniki, Greece. Parents can browse programs, view schedules, book and pay for classes online. Admin dashboard for session management.

## Architecture
- **Frontend**: React + Vite + Tailwind CSS + shadcn/ui + wouter routing
- **Backend**: Express.js API server
- **Database**: PostgreSQL with Drizzle ORM
- **Payments**: Currently direct booking (Stripe integration ready for production)

## Key Features
- **Public pages** (Greek language): Homepage, Programs, Schedule, Session detail + booking form, Booking lookup by email+ref code
- **Admin pages** (English): Dashboard, Programs CRUD, Sessions CRUD, Session roster, Bookings list, Customers list
- **Booking flow**: No customer login required. Fill form -> Book -> Get reference code (GL-XXXXXX) -> Lookup/cancel via email+ref

## Project Structure
```
client/src/
  pages/
    home.tsx            - Homepage with hero, features, programs grid
    programs.tsx        - All programs listing
    schedule.tsx        - Session schedule with program filter
    session-detail.tsx  - Session info + booking form
    checkout-success.tsx - Post-booking confirmation
    checkout-cancel.tsx - Payment cancelled page
    booking-lookup.tsx  - Customer booking lookup by email+ref
    privacy.tsx         - Privacy policy (GDPR)
    admin/
      dashboard.tsx     - Admin overview stats
      programs.tsx      - Program/course CRUD (create, edit, deactivate)
      sessions.tsx      - Session CRUD
      session-roster.tsx - Roster view with export CSV
      bookings.tsx      - All bookings with filters
      customers.tsx     - Customer list with stats
  components/
    navbar.tsx          - Top navigation bar with logo
    footer.tsx          - Footer with contact info
    program-card.tsx    - Program display card
    session-card.tsx    - Session listing card
    admin-layout.tsx    - Admin sub-navigation

server/
  db.ts               - Drizzle DB connection
  storage.ts          - IStorage interface + DatabaseStorage implementation
  routes.ts           - Express API routes
  seed.ts             - Database seed data
  utils.ts            - Ref code generator, price formatter

shared/
  schema.ts           - Drizzle schema, Zod validation, TypeScript types
```

## Database Schema
- **programs**: Class types (Sensory Tales, Piccoli Artisti, Atelier)
- **sessions**: Individual class occurrences with capacity
- **customers**: Parents/guardians
- **children**: Children linked to customers
- **bookings**: Booking records with ref codes (GL-XXXXXX)
- **payments**: Payment tracking
- **waitlist**: Future waitlist support

## API Endpoints
### Public
- GET /api/programs - List active programs
- GET /api/sessions?program_id=X - Future sessions with spots left
- GET /api/sessions/:id - Single session detail
- POST /api/checkout - Create booking (form data + sessionId)
- POST /api/booking/lookup - Lookup by email + ref code
- POST /api/booking/cancel - Cancel booking

### Admin
- GET /api/admin/programs - All programs (including inactive)
- POST /api/admin/programs - Create program
- PATCH /api/admin/programs/:id - Update program
- DELETE /api/admin/programs/:id - Soft-delete (deactivate) program
- GET /api/admin/dashboard - Stats overview
- GET /api/admin/sessions - All sessions
- POST /api/admin/sessions - Create session
- PATCH /api/admin/sessions/:id - Update session (edit/postpone)
- DELETE /api/admin/sessions/:id - Cancel session + all its bookings
- GET /api/admin/sessions/:id/roster - Session roster
- GET /api/admin/bookings?status=X - Filtered bookings
- PUT /api/admin/bookings/:id - Update booking status
- GET /api/admin/customers - Customer list with stats

## Design Tokens
- Primary: Blue (#1A73E8 area, hsl 210 95% 42%)
- CTA: Warm orange (#FF6B35)
- Success: Green (#34A853)
- Font: Inter, system-ui
- Logo: /public/images/genius-logo.png

## Business Rules
- Bookings confirmed immediately (Stripe webhook path available for production)
- Unique child per session (DB constraint)
- Cancellation blocked < 12 hours before session
- Ref code format: GL-XXXXXX (6 alphanumeric chars)
- Customer-facing text in Greek, admin in English
