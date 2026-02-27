import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { generateRefCode } from "./utils";
import { bookingFormSchema, bookingLookupSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  app.get("/api/programs", async (_req, res) => {
    try {
      const programs = await storage.getPrograms();
      res.json(programs);
    } catch (error) {
      console.error("Error fetching programs:", error);
      res.status(500).json({ message: "Failed to fetch programs" });
    }
  });

  app.get("/api/sessions", async (req, res) => {
    try {
      const programId = req.query.program_id as string | undefined;
      const sessions = await storage.getSessions(programId);
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching sessions:", error);
      res.status(500).json({ message: "Failed to fetch sessions" });
    }
  });

  app.get("/api/sessions/:id", async (req, res) => {
    try {
      const session = await storage.getSession(req.params.id);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      res.json(session);
    } catch (error) {
      console.error("Error fetching session:", error);
      res.status(500).json({ message: "Failed to fetch session" });
    }
  });

  app.post("/api/checkout", async (req, res) => {
    try {
      const data = bookingFormSchema.parse(req.body);
      const sessionId = req.body.sessionId;

      if (!sessionId) {
        return res.status(400).json({ message: "Session ID is required" });
      }

      const session = await storage.getSession(sessionId);
      if (!session) {
        return res.status(404).json({ message: "Η συνεδρία δεν βρέθηκε" });
      }

      if (new Date(session.startsAt) < new Date()) {
        return res.status(400).json({ message: "Η συνεδρία έχει παρέλθει" });
      }

      if (session.status === "cancelled") {
        return res.status(400).json({ message: "Η συνεδρία ακυρώθηκε" });
      }

      if (session.spotsLeft <= 0) {
        return res.status(400).json({ message: "Δεν υπάρχουν διαθέσιμες θέσεις" });
      }

      const customer = await storage.findOrCreateCustomer(
        data.email,
        data.parentName,
        data.phone,
        data.marketingOptIn
      );

      const child = await storage.findOrCreateChild(
        customer.id,
        data.childName,
        null,
        data.allergies
      );

      let refCode = generateRefCode();
      let attempts = 0;
      while (attempts < 10) {
        try {
          const booking = await storage.createBooking({
            refCode,
            sessionId,
            customerId: customer.id,
            childId: child.id,
            status: "confirmed",
          });

          await storage.createPayment({
            bookingId: booking.id,
            amountCents: session.program?.priceCents || 0,
            currency: "eur",
            provider: "direct",
            status: "paid",
            paidAt: new Date(),
          });

          return res.json({
            refCode: booking.refCode,
            bookingId: booking.id,
          });
        } catch (error: any) {
          if (error.message?.includes("uniq_child_session") || error.code === "23505") {
            if (error.message?.includes("uniq_child_session")) {
              return res.status(400).json({ message: "Το παιδί είναι ήδη εγγεγραμμένο σε αυτό το μάθημα" });
            }
            refCode = generateRefCode();
            attempts++;
          } else {
            throw error;
          }
        }
      }

      return res.status(500).json({ message: "Failed to generate unique booking code" });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0]?.message || "Validation error" });
      }
      console.error("Checkout error:", error);
      res.status(500).json({ message: "Σφάλμα κατά την κράτηση" });
    }
  });

  app.post("/api/booking/lookup", async (req, res) => {
    try {
      const data = bookingLookupSchema.parse(req.body);
      const booking = await storage.getBookingByRef(data.refCode, data.email);
      if (!booking) {
        return res.status(404).json({ message: "Δεν βρέθηκε κράτηση" });
      }
      res.json(booking);
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0]?.message || "Validation error" });
      }
      console.error("Lookup error:", error);
      res.status(500).json({ message: "Σφάλμα αναζήτησης" });
    }
  });

  app.post("/api/booking/cancel", async (req, res) => {
    try {
      const data = bookingLookupSchema.parse(req.body);
      const booking = await storage.getBookingByRef(data.refCode, data.email);
      if (!booking) {
        return res.status(404).json({ message: "Δεν βρέθηκε κράτηση" });
      }

      if (booking.status !== "confirmed") {
        return res.status(400).json({ message: "Η κράτηση δεν μπορεί να ακυρωθεί" });
      }

      const startsAt = new Date(booking.session.startsAt);
      const hoursUntil = (startsAt.getTime() - Date.now()) / (1000 * 60 * 60);

      if (hoursUntil < 12) {
        return res.status(400).json({
          message: "Η ακύρωση δεν είναι δυνατή λιγότερο από 12 ώρες πριν το μάθημα",
        });
      }

      await storage.updateBookingStatus(booking.id, "cancelled");

      if (booking.payment) {
        await storage.updatePayment(booking.payment.id, { status: "refunded" });
      }

      res.json({ message: "Η κράτηση ακυρώθηκε επιτυχώς" });
    } catch (error: any) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({ message: error.errors[0]?.message || "Validation error" });
      }
      console.error("Cancel error:", error);
      res.status(500).json({ message: "Σφάλμα ακύρωσης" });
    }
  });

  app.get("/api/admin/programs", async (_req, res) => {
    try {
      const allPrograms = await storage.getAllPrograms();
      res.json(allPrograms);
    } catch (error) {
      console.error("Admin programs error:", error);
      res.status(500).json({ message: "Failed to load programs" });
    }
  });

  app.post("/api/admin/programs", async (req, res) => {
    try {
      const { name, nameEl, description, descriptionEl, ageRange, priceCents, durationMinutes, color, sortOrder } = req.body;
      if (!name || priceCents == null) {
        return res.status(400).json({ message: "Name and price are required" });
      }
      const program = await storage.createProgram({
        name,
        nameEl: nameEl || null,
        description: description || null,
        descriptionEl: descriptionEl || null,
        ageRange: ageRange || null,
        priceCents: Number(priceCents),
        durationMinutes: durationMinutes ? Number(durationMinutes) : 60,
        color: color || null,
        sortOrder: sortOrder != null ? Number(sortOrder) : 0,
        active: true,
      });
      res.json(program);
    } catch (error) {
      console.error("Create program error:", error);
      res.status(500).json({ message: "Failed to create program" });
    }
  });

  app.patch("/api/admin/programs/:id", async (req, res) => {
    try {
      const { name, nameEl, description, descriptionEl, ageRange, priceCents, durationMinutes, color, sortOrder, active } = req.body;
      const updates: Record<string, any> = {};
      if (name !== undefined) updates.name = name;
      if (nameEl !== undefined) updates.nameEl = nameEl;
      if (description !== undefined) updates.description = description;
      if (descriptionEl !== undefined) updates.descriptionEl = descriptionEl;
      if (ageRange !== undefined) updates.ageRange = ageRange;
      if (priceCents !== undefined) updates.priceCents = Number(priceCents);
      if (durationMinutes !== undefined) updates.durationMinutes = Number(durationMinutes);
      if (color !== undefined) updates.color = color;
      if (sortOrder !== undefined) updates.sortOrder = Number(sortOrder);
      if (active !== undefined) updates.active = active;

      const program = await storage.updateProgram(req.params.id, updates);
      if (!program) {
        return res.status(404).json({ message: "Program not found" });
      }
      res.json(program);
    } catch (error) {
      console.error("Update program error:", error);
      res.status(500).json({ message: "Failed to update program" });
    }
  });

  app.delete("/api/admin/programs/:id", async (req, res) => {
    try {
      const program = await storage.deleteProgram(req.params.id);
      if (!program) {
        return res.status(404).json({ message: "Program not found" });
      }
      res.json(program);
    } catch (error) {
      console.error("Delete program error:", error);
      res.status(500).json({ message: "Failed to delete program" });
    }
  });

  app.get("/api/admin/dashboard", async (_req, res) => {
    try {
      const stats = await storage.getDashboardStats();
      res.json(stats);
    } catch (error) {
      console.error("Dashboard error:", error);
      res.status(500).json({ message: "Failed to load dashboard" });
    }
  });

  app.get("/api/admin/sessions", async (_req, res) => {
    try {
      const sessions = await storage.getAllSessions();
      res.json(sessions);
    } catch (error) {
      console.error("Admin sessions error:", error);
      res.status(500).json({ message: "Failed to load sessions" });
    }
  });

  app.post("/api/admin/sessions", async (req, res) => {
    try {
      const { programId, startsAt, capacity, instructor, location } = req.body;
      if (!programId || !startsAt) {
        return res.status(400).json({ message: "Program and date are required" });
      }
      const session = await storage.createSession({
        programId,
        startsAt: new Date(startsAt),
        capacity: capacity || 8,
        instructor: instructor || null,
        location: location || "Παπανικολάου 143, Θεσσαλονίκη",
        status: "scheduled",
      });
      res.json(session);
    } catch (error) {
      console.error("Create session error:", error);
      res.status(500).json({ message: "Failed to create session" });
    }
  });

  app.patch("/api/admin/sessions/:id", async (req, res) => {
    try {
      const { programId, startsAt, capacity, instructor, location, status, notes } = req.body;
      const updates: Record<string, any> = {};
      if (programId !== undefined) updates.programId = programId;
      if (startsAt !== undefined) updates.startsAt = new Date(startsAt);
      if (capacity !== undefined) updates.capacity = Number(capacity);
      if (instructor !== undefined) updates.instructor = instructor;
      if (location !== undefined) updates.location = location;
      if (status !== undefined) updates.status = status;
      if (notes !== undefined) updates.notes = notes;

      const session = await storage.updateSession(req.params.id, updates);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      res.json(session);
    } catch (error) {
      console.error("Update session error:", error);
      res.status(500).json({ message: "Failed to update session" });
    }
  });

  app.delete("/api/admin/sessions/:id", async (req, res) => {
    try {
      const session = await storage.cancelSession(req.params.id);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      res.json(session);
    } catch (error) {
      console.error("Cancel session error:", error);
      res.status(500).json({ message: "Failed to cancel session" });
    }
  });

  app.get("/api/admin/sessions/:id/roster", async (req, res) => {
    try {
      const session = await storage.getSession(req.params.id);
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      const sessionBookings = await storage.getBookingsBySession(req.params.id);
      res.json({ session, bookings: sessionBookings });
    } catch (error) {
      console.error("Roster error:", error);
      res.status(500).json({ message: "Failed to load roster" });
    }
  });

  app.get("/api/admin/bookings", async (req, res) => {
    try {
      const status = req.query.status as string | undefined;
      const allBookings = await storage.getBookings(status && status !== "all" ? status : undefined);
      res.json(allBookings);
    } catch (error) {
      console.error("Admin bookings error:", error);
      res.status(500).json({ message: "Failed to load bookings" });
    }
  });

  app.put("/api/admin/bookings/:id", async (req, res) => {
    try {
      const { status } = req.body;
      if (!status) {
        return res.status(400).json({ message: "Status is required" });
      }
      const booking = await storage.updateBookingStatus(req.params.id, status);
      if (!booking) {
        return res.status(404).json({ message: "Booking not found" });
      }
      res.json(booking);
    } catch (error) {
      console.error("Update booking error:", error);
      res.status(500).json({ message: "Failed to update booking" });
    }
  });

  app.get("/api/admin/customers", async (_req, res) => {
    try {
      const allCustomers = await storage.getCustomers();
      res.json(allCustomers);
    } catch (error) {
      console.error("Admin customers error:", error);
      res.status(500).json({ message: "Failed to load customers" });
    }
  });

  return httpServer;
}
