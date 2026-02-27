import { db } from "./db";
import { programs, sessions } from "@shared/schema";
import { count } from "drizzle-orm";

export async function seedDatabase() {
  const [programCount] = await db.select({ count: count() }).from(programs);
  if (programCount.count > 0) {
    console.log("Database already seeded, skipping...");
    return;
  }

  console.log("Seeding database...");

  const seedPrograms = [
    {
      name: "Sensory Tales",
      nameEl: "Αισθητηριακά Παραμύθια",
      description: "Sensory exploration through storytelling for babies and toddlers",
      descriptionEl: "Αισθητηριακή εξερεύνηση μέσα από παραμύθια για μωρά και νήπια. Ένα μαγικό ταξίδι αφής, ήχου και χρώματος!",
      ageRange: "6-18 μηνών",
      priceCents: 1500,
      durationMinutes: 45,
      color: "#8B5CF6",
      sortOrder: 1,
      active: true,
    },
    {
      name: "Piccoli Artisti",
      nameEl: "Μικροί Καλλιτέχνες",
      description: "Art workshops for young children exploring colors, textures and creativity",
      descriptionEl: "Εργαστήρια τέχνης για μικρά παιδιά που εξερευνούν χρώματα, υφές και δημιουργικότητα. Ζωγραφική, κολάζ και πολλά ακόμα!",
      ageRange: "2-4 ετών",
      priceCents: 1800,
      durationMinutes: 60,
      color: "#F59E0B",
      sortOrder: 2,
      active: true,
    },
    {
      name: "Atelier",
      nameEl: "Ατελιέ",
      description: "Advanced art and crafts workshops for older children",
      descriptionEl: "Προχωρημένα εργαστήρια τέχνης και χειροτεχνίας. Γλυπτική, κατασκευές, mixed media και ελεύθερη δημιουργία!",
      ageRange: "4-7 ετών",
      priceCents: 2000,
      durationMinutes: 75,
      color: "#10B981",
      sortOrder: 3,
      active: true,
    },
  ];

  const insertedPrograms = await db.insert(programs).values(seedPrograms).returning();
  console.log(`Inserted ${insertedPrograms.length} programs`);

  const now = new Date();
  const nextMonday = new Date(now);
  nextMonday.setDate(now.getDate() + ((1 + 7 - now.getDay()) % 7 || 7));

  const seedSessions = [];

  for (let weekOffset = 0; weekOffset < 3; weekOffset++) {
    const baseDate = new Date(nextMonday);
    baseDate.setDate(baseDate.getDate() + weekOffset * 7);

    seedSessions.push({
      programId: insertedPrograms[0].id,
      startsAt: new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), 10, 0),
      durationMinutes: 45,
      capacity: 6,
      instructor: "Ελένη Κ.",
      location: "Παπανικολάου 143, Θεσσαλονίκη",
      status: "scheduled" as const,
    });

    const wednesday = new Date(baseDate);
    wednesday.setDate(wednesday.getDate() + 2);
    seedSessions.push({
      programId: insertedPrograms[1].id,
      startsAt: new Date(wednesday.getFullYear(), wednesday.getMonth(), wednesday.getDate(), 17, 0),
      durationMinutes: 60,
      capacity: 8,
      instructor: "Μαρία Π.",
      location: "Παπανικολάου 143, Θεσσαλονίκη",
      status: "scheduled" as const,
    });

    const saturday = new Date(baseDate);
    saturday.setDate(saturday.getDate() + 5);
    seedSessions.push({
      programId: insertedPrograms[2].id,
      startsAt: new Date(saturday.getFullYear(), saturday.getMonth(), saturday.getDate(), 11, 0),
      durationMinutes: 75,
      capacity: 8,
      instructor: "Δημήτρης Λ.",
      location: "Παπανικολάου 143, Θεσσαλονίκη",
      status: "scheduled" as const,
    });
  }

  const insertedSessions = await db.insert(sessions).values(seedSessions).returning();
  console.log(`Inserted ${insertedSessions.length} sessions`);

  console.log("Database seeded successfully!");
}
