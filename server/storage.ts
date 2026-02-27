import { eq, and, sql, desc, gte, lte, count, sum, inArray } from "drizzle-orm";
import { db } from "./db";
import {
  programs,
  sessions,
  customers,
  children,
  bookings,
  payments,
  waitlist,
  type Program,
  type InsertProgram,
  type Session,
  type InsertSession,
  type Customer,
  type InsertCustomer,
  type Child,
  type InsertChild,
  type Booking,
  type InsertBooking,
  type Payment,
  type InsertPayment,
  type SessionWithProgram,
  type BookingWithDetails,
} from "@shared/schema";

export interface IStorage {
  getPrograms(): Promise<Program[]>;
  getAllPrograms(): Promise<Program[]>;
  getProgram(id: string): Promise<Program | undefined>;
  createProgram(data: InsertProgram): Promise<Program>;
  updateProgram(id: string, data: Partial<InsertProgram>): Promise<Program | undefined>;
  deleteProgram(id: string): Promise<Program | undefined>;

  getSessions(programId?: string): Promise<SessionWithProgram[]>;
  getAllSessions(): Promise<SessionWithProgram[]>;
  getSession(id: string): Promise<SessionWithProgram | undefined>;
  createSession(data: InsertSession): Promise<Session>;
  updateSession(id: string, data: Partial<InsertSession>): Promise<Session | undefined>;
  cancelSession(id: string): Promise<Session | undefined>;

  getConfirmedBookingCount(sessionId: string): Promise<number>;

  findOrCreateCustomer(email: string, fullName: string, phone?: string, marketingOptIn?: boolean): Promise<Customer>;
  getCustomers(): Promise<(Customer & { bookingCount: number; childrenNames: string[] })[]>;

  findOrCreateChild(customerId: string, childName: string, ageMonths?: number | null, allergies?: string): Promise<Child>;

  createBooking(data: InsertBooking): Promise<Booking>;
  getBooking(id: string): Promise<BookingWithDetails | undefined>;
  getBookingByRef(refCode: string, email: string): Promise<BookingWithDetails | undefined>;
  getBookings(status?: string): Promise<BookingWithDetails[]>;
  getBookingsBySession(sessionId: string): Promise<BookingWithDetails[]>;
  updateBookingStatus(id: string, status: string): Promise<Booking | undefined>;

  createPayment(data: InsertPayment): Promise<Payment>;
  getPaymentByBookingId(bookingId: string): Promise<Payment | undefined>;
  updatePayment(id: string, data: Partial<Payment>): Promise<Payment | undefined>;
  getPaymentByProviderSessionId(providerSessionId: string): Promise<Payment | undefined>;

  getDashboardStats(): Promise<{
    todaySessions: number;
    pendingBookings: number;
    confirmedThisWeek: number;
    weeklyRevenueCents: number;
    totalCustomers: number;
    totalBookings: number;
  }>;
}

export class DatabaseStorage implements IStorage {
  async getPrograms(): Promise<Program[]> {
    return db.select().from(programs).where(eq(programs.active, true)).orderBy(programs.sortOrder);
  }

  async getProgram(id: string): Promise<Program | undefined> {
    const [result] = await db.select().from(programs).where(eq(programs.id, id)).limit(1);
    return result;
  }

  async getAllPrograms(): Promise<Program[]> {
    return db.select().from(programs).orderBy(programs.sortOrder);
  }

  async createProgram(data: InsertProgram): Promise<Program> {
    const [result] = await db.insert(programs).values(data).returning();
    return result;
  }

  async updateProgram(id: string, data: Partial<InsertProgram>): Promise<Program | undefined> {
    const [result] = await db.update(programs).set(data).where(eq(programs.id, id)).returning();
    return result;
  }

  async deleteProgram(id: string): Promise<Program | undefined> {
    const [result] = await db.update(programs).set({ active: false }).where(eq(programs.id, id)).returning();
    return result;
  }

  async getSessions(programId?: string): Promise<SessionWithProgram[]> {
    const now = new Date();
    let query = db
      .select()
      .from(sessions)
      .innerJoin(programs, eq(sessions.programId, programs.id))
      .where(
        and(
          gte(sessions.startsAt, now),
          eq(sessions.status, "scheduled"),
          programId ? eq(sessions.programId, programId) : undefined
        )
      )
      .orderBy(sessions.startsAt);

    const rows = await query;

    const result: SessionWithProgram[] = [];
    for (const row of rows) {
      const confirmedCount = await this.getConfirmedBookingCount(row.sessions.id);
      result.push({
        ...row.sessions,
        program: row.programs,
        spotsLeft: Math.max(0, row.sessions.capacity - confirmedCount),
        totalBookings: confirmedCount,
      });
    }
    return result;
  }

  async getAllSessions(): Promise<SessionWithProgram[]> {
    const rows = await db
      .select()
      .from(sessions)
      .innerJoin(programs, eq(sessions.programId, programs.id))
      .orderBy(desc(sessions.startsAt));

    const result: SessionWithProgram[] = [];
    for (const row of rows) {
      const confirmedCount = await this.getConfirmedBookingCount(row.sessions.id);
      result.push({
        ...row.sessions,
        program: row.programs,
        spotsLeft: Math.max(0, row.sessions.capacity - confirmedCount),
        totalBookings: confirmedCount,
      });
    }
    return result;
  }

  async getSession(id: string): Promise<SessionWithProgram | undefined> {
    const [row] = await db
      .select()
      .from(sessions)
      .innerJoin(programs, eq(sessions.programId, programs.id))
      .where(eq(sessions.id, id))
      .limit(1);

    if (!row) return undefined;

    const confirmedCount = await this.getConfirmedBookingCount(id);
    return {
      ...row.sessions,
      program: row.programs,
      spotsLeft: Math.max(0, row.sessions.capacity - confirmedCount),
      totalBookings: confirmedCount,
    };
  }

  async createSession(data: InsertSession): Promise<Session> {
    const [result] = await db.insert(sessions).values(data).returning();
    return result;
  }

  async updateSession(id: string, data: Partial<InsertSession>): Promise<Session | undefined> {
    const [result] = await db.update(sessions).set(data).where(eq(sessions.id, id)).returning();
    return result;
  }

  async cancelSession(id: string): Promise<Session | undefined> {
    const [result] = await db
      .update(sessions)
      .set({ status: "cancelled" as any })
      .where(eq(sessions.id, id))
      .returning();

    if (result) {
      const activeBookings = await db
        .select()
        .from(bookings)
        .where(
          and(
            eq(bookings.sessionId, id),
            inArray(bookings.status, ["confirmed", "pending"])
          )
        );

      for (const booking of activeBookings) {
        await db
          .update(bookings)
          .set({ status: "cancelled" as any, updatedAt: new Date() })
          .where(eq(bookings.id, booking.id));

        await db
          .update(payments)
          .set({ status: "refunded" as any })
          .where(eq(payments.bookingId, booking.id));
      }
    }

    return result;
  }

  async getConfirmedBookingCount(sessionId: string): Promise<number> {
    const [result] = await db
      .select({ count: count() })
      .from(bookings)
      .where(
        and(
          eq(bookings.sessionId, sessionId),
          inArray(bookings.status, ["confirmed", "pending"])
        )
      );
    return result?.count || 0;
  }

  async findOrCreateCustomer(
    email: string,
    fullName: string,
    phone?: string,
    marketingOptIn?: boolean
  ): Promise<Customer> {
    const [existing] = await db
      .select()
      .from(customers)
      .where(eq(customers.email, email.toLowerCase()))
      .limit(1);

    if (existing) {
      if (phone || fullName !== existing.fullName) {
        const [updated] = await db
          .update(customers)
          .set({
            fullName,
            phone: phone || existing.phone,
            marketingOptIn: marketingOptIn ?? existing.marketingOptIn,
          })
          .where(eq(customers.id, existing.id))
          .returning();
        return updated;
      }
      return existing;
    }

    const [created] = await db
      .insert(customers)
      .values({
        email: email.toLowerCase(),
        fullName,
        phone,
        marketingOptIn: marketingOptIn ?? false,
      })
      .returning();
    return created;
  }

  async getCustomers(): Promise<(Customer & { bookingCount: number; childrenNames: string[] })[]> {
    const allCustomers = await db.select().from(customers).orderBy(desc(customers.createdAt));
    const result = [];
    for (const c of allCustomers) {
      const [bookingCountResult] = await db
        .select({ count: count() })
        .from(bookings)
        .where(eq(bookings.customerId, c.id));
      const childrenResult = await db
        .select({ childName: children.childName })
        .from(children)
        .where(eq(children.customerId, c.id));
      result.push({
        ...c,
        bookingCount: bookingCountResult?.count || 0,
        childrenNames: childrenResult.map((ch) => ch.childName),
      });
    }
    return result;
  }

  async findOrCreateChild(
    customerId: string,
    childName: string,
    ageMonths?: number | null,
    allergies?: string
  ): Promise<Child> {
    const [existing] = await db
      .select()
      .from(children)
      .where(and(eq(children.customerId, customerId), eq(children.childName, childName)))
      .limit(1);

    if (existing) {
      if (allergies || ageMonths) {
        const [updated] = await db
          .update(children)
          .set({
            ageMonths: ageMonths ?? existing.ageMonths,
            allergies: allergies || existing.allergies,
          })
          .where(eq(children.id, existing.id))
          .returning();
        return updated;
      }
      return existing;
    }

    const [created] = await db
      .insert(children)
      .values({ customerId, childName, ageMonths, allergies })
      .returning();
    return created;
  }

  async createBooking(data: InsertBooking): Promise<Booking> {
    const [result] = await db.insert(bookings).values(data).returning();
    return result;
  }

  async getBooking(id: string): Promise<BookingWithDetails | undefined> {
    const [row] = await db
      .select()
      .from(bookings)
      .innerJoin(sessions, eq(bookings.sessionId, sessions.id))
      .innerJoin(programs, eq(sessions.programId, programs.id))
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .leftJoin(children, eq(bookings.childId, children.id))
      .leftJoin(payments, eq(payments.bookingId, bookings.id))
      .where(eq(bookings.id, id))
      .limit(1);

    if (!row) return undefined;

    return {
      ...row.bookings,
      session: row.sessions,
      program: row.programs,
      customer: row.customers,
      child: row.children,
      payment: row.payments,
    };
  }

  async getBookingByRef(refCode: string, email: string): Promise<BookingWithDetails | undefined> {
    const [row] = await db
      .select()
      .from(bookings)
      .innerJoin(sessions, eq(bookings.sessionId, sessions.id))
      .innerJoin(programs, eq(sessions.programId, programs.id))
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .leftJoin(children, eq(bookings.childId, children.id))
      .leftJoin(payments, eq(payments.bookingId, bookings.id))
      .where(
        and(
          eq(bookings.refCode, refCode.toUpperCase()),
          eq(customers.email, email.toLowerCase())
        )
      )
      .limit(1);

    if (!row) return undefined;

    return {
      ...row.bookings,
      session: row.sessions,
      program: row.programs,
      customer: row.customers,
      child: row.children,
      payment: row.payments,
    };
  }

  async getBookings(status?: string): Promise<BookingWithDetails[]> {
    const rows = await db
      .select()
      .from(bookings)
      .innerJoin(sessions, eq(bookings.sessionId, sessions.id))
      .innerJoin(programs, eq(sessions.programId, programs.id))
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .leftJoin(children, eq(bookings.childId, children.id))
      .leftJoin(payments, eq(payments.bookingId, bookings.id))
      .where(status ? eq(bookings.status, status as any) : undefined)
      .orderBy(desc(bookings.createdAt));

    return rows.map((row) => ({
      ...row.bookings,
      session: row.sessions,
      program: row.programs,
      customer: row.customers,
      child: row.children,
      payment: row.payments,
    }));
  }

  async getBookingsBySession(sessionId: string): Promise<BookingWithDetails[]> {
    const rows = await db
      .select()
      .from(bookings)
      .innerJoin(sessions, eq(bookings.sessionId, sessions.id))
      .innerJoin(programs, eq(sessions.programId, programs.id))
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .leftJoin(children, eq(bookings.childId, children.id))
      .leftJoin(payments, eq(payments.bookingId, bookings.id))
      .where(eq(bookings.sessionId, sessionId))
      .orderBy(bookings.createdAt);

    return rows.map((row) => ({
      ...row.bookings,
      session: row.sessions,
      program: row.programs,
      customer: row.customers,
      child: row.children,
      payment: row.payments,
    }));
  }

  async updateBookingStatus(id: string, status: string): Promise<Booking | undefined> {
    const [result] = await db
      .update(bookings)
      .set({ status: status as any, updatedAt: new Date() })
      .where(eq(bookings.id, id))
      .returning();
    return result;
  }

  async createPayment(data: InsertPayment): Promise<Payment> {
    const [result] = await db.insert(payments).values(data).returning();
    return result;
  }

  async getPaymentByBookingId(bookingId: string): Promise<Payment | undefined> {
    const [result] = await db
      .select()
      .from(payments)
      .where(eq(payments.bookingId, bookingId))
      .limit(1);
    return result;
  }

  async updatePayment(id: string, data: Partial<Payment>): Promise<Payment | undefined> {
    const [result] = await db.update(payments).set(data).where(eq(payments.id, id)).returning();
    return result;
  }

  async getPaymentByProviderSessionId(providerSessionId: string): Promise<Payment | undefined> {
    const [result] = await db
      .select()
      .from(payments)
      .where(eq(payments.providerSessionId, providerSessionId))
      .limit(1);
    return result;
  }

  async getDashboardStats() {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);
    const startOfWeek = new Date(startOfDay);
    startOfWeek.setDate(startOfWeek.getDate() - startOfWeek.getDay());

    const [todayResult] = await db
      .select({ count: count() })
      .from(sessions)
      .where(
        and(gte(sessions.startsAt, startOfDay), lte(sessions.startsAt, endOfDay))
      );

    const [pendingResult] = await db
      .select({ count: count() })
      .from(bookings)
      .where(eq(bookings.status, "pending"));

    const [confirmedResult] = await db
      .select({ count: count() })
      .from(bookings)
      .where(
        and(
          eq(bookings.status, "confirmed"),
          gte(bookings.createdAt, startOfWeek)
        )
      );

    const [revenueResult] = await db
      .select({ total: sum(payments.amountCents) })
      .from(payments)
      .where(
        and(
          eq(payments.status, "paid"),
          gte(payments.paidAt, startOfWeek)
        )
      );

    const [customerCount] = await db.select({ count: count() }).from(customers);
    const [bookingCount] = await db.select({ count: count() }).from(bookings);

    return {
      todaySessions: todayResult?.count || 0,
      pendingBookings: pendingResult?.count || 0,
      confirmedThisWeek: confirmedResult?.count || 0,
      weeklyRevenueCents: Number(revenueResult?.total) || 0,
      totalCustomers: customerCount?.count || 0,
      totalBookings: bookingCount?.count || 0,
    };
  }
}

export const storage = new DatabaseStorage();
