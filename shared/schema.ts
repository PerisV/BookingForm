import { sql } from "drizzle-orm";
import {
  pgTable,
  text,
  integer,
  boolean,
  timestamp,
  pgEnum,
  uniqueIndex,
  index,
  uuid,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const bookingStatusEnum = pgEnum("booking_status", [
  "pending",
  "confirmed",
  "cancelled",
  "waitlist",
  "no_show",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "paid",
  "refunded",
  "failed",
]);

export const sessionStatusEnum = pgEnum("session_status", [
  "scheduled",
  "cancelled",
  "completed",
]);

export const programs = pgTable("programs", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  nameEl: text("name_el"),
  description: text("description"),
  descriptionEl: text("description_el"),
  ageRange: text("age_range"),
  priceCents: integer("price_cents").notNull(),
  durationMinutes: integer("duration_minutes").default(60),
  imageUrl: text("image_url"),
  color: text("color"),
  active: boolean("active").default(true),
  sortOrder: integer("sort_order").default(0),
  createdAt: timestamp("created_at").defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    programId: uuid("program_id")
      .notNull()
      .references(() => programs.id),
    startsAt: timestamp("starts_at").notNull(),
    durationMinutes: integer("duration_minutes").default(60),
    capacity: integer("capacity").notNull().default(8),
    instructor: text("instructor"),
    location: text("location").default("Παπανικολάου 143, Θεσσαλονίκη"),
    status: sessionStatusEnum("status").default("scheduled"),
    notes: text("notes"),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => [
    index("idx_sessions_program").on(table.programId),
    index("idx_sessions_starts").on(table.startsAt),
  ]
);

export const customers = pgTable("customers", {
  id: uuid("id").primaryKey().defaultRandom(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  marketingOptIn: boolean("marketing_opt_in").default(false),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const children = pgTable("children", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id")
    .notNull()
    .references(() => customers.id),
  childName: text("child_name").notNull(),
  dateOfBirth: text("date_of_birth"),
  ageMonths: integer("age_months"),
  allergies: text("allergies"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const bookings = pgTable(
  "bookings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    refCode: text("ref_code").notNull().unique(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => sessions.id),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id),
    childId: uuid("child_id").references(() => children.id),
    status: bookingStatusEnum("status").default("pending"),
    createdAt: timestamp("created_at").defaultNow(),
    updatedAt: timestamp("updated_at").defaultNow(),
  },
  (table) => [
    index("idx_bookings_session").on(table.sessionId),
    index("idx_bookings_customer").on(table.customerId),
    uniqueIndex("uniq_child_session").on(table.sessionId, table.childId),
  ]
);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => bookings.id),
    amountCents: integer("amount_cents").notNull(),
    currency: text("currency").default("eur"),
    provider: text("provider").default("stripe"),
    providerSessionId: text("provider_session_id"),
    providerPaymentId: text("provider_payment_id"),
    status: paymentStatusEnum("status").default("pending"),
    paidAt: timestamp("paid_at"),
    createdAt: timestamp("created_at").defaultNow(),
  },
  (table) => [index("idx_payments_booking").on(table.bookingId)]
);

export const waitlist = pgTable("waitlist", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id")
    .notNull()
    .references(() => sessions.id),
  customerId: uuid("customer_id")
    .notNull()
    .references(() => customers.id),
  childId: uuid("child_id").references(() => children.id),
  position: integer("position").notNull(),
  notifiedAt: timestamp("notified_at"),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const insertProgramSchema = createInsertSchema(programs).omit({
  id: true,
  createdAt: true,
});
export const insertSessionSchema = createInsertSchema(sessions).omit({
  id: true,
  createdAt: true,
});
export const insertCustomerSchema = createInsertSchema(customers).omit({
  id: true,
  createdAt: true,
});
export const insertChildSchema = createInsertSchema(children).omit({
  id: true,
  createdAt: true,
});
export const insertBookingSchema = createInsertSchema(bookings).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
});
export const insertWaitlistSchema = createInsertSchema(waitlist).omit({
  id: true,
  createdAt: true,
});

export type Program = typeof programs.$inferSelect;
export type InsertProgram = z.infer<typeof insertProgramSchema>;
export type Session = typeof sessions.$inferSelect;
export type InsertSession = z.infer<typeof insertSessionSchema>;
export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = z.infer<typeof insertCustomerSchema>;
export type Child = typeof children.$inferSelect;
export type InsertChild = z.infer<typeof insertChildSchema>;
export type Booking = typeof bookings.$inferSelect;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type Payment = typeof payments.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Waitlist = typeof waitlist.$inferSelect;
export type InsertWaitlist = z.infer<typeof insertWaitlistSchema>;

export const bookingFormSchema = z.object({
  parentName: z.string().min(2, "Συμπληρώστε το ονοματεπώνυμο"),
  email: z.string().email("Μη έγκυρο email"),
  phone: z.string().min(8, "Μη έγκυρο τηλέφωνο"),
  childName: z.string().min(2, "Συμπληρώστε το όνομα του παιδιού"),
  childAge: z.string().min(1, "Συμπληρώστε την ηλικία"),
  allergies: z.string().optional(),
  marketingOptIn: z.boolean().default(false),
  privacyConsent: z.literal(true, {
    errorMap: () => ({ message: "Πρέπει να αποδεχτείτε την πολιτική απορρήτου" }),
  }),
});

export type BookingFormData = z.infer<typeof bookingFormSchema>;

export const bookingLookupSchema = z.object({
  email: z.string().email("Μη έγκυρο email"),
  refCode: z.string().min(4, "Μη έγκυρος κωδικός κράτησης"),
});

export type BookingLookupData = z.infer<typeof bookingLookupSchema>;

export type SessionWithProgram = Session & {
  program: Program;
  spotsLeft: number;
  totalBookings: number;
};

export type BookingWithDetails = Booking & {
  session: Session;
  program: Program;
  customer: Customer;
  child: Child | null;
  payment: Payment | null;
};
