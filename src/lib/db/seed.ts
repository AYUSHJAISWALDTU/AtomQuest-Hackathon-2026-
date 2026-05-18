import "dotenv/config";
import bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { eq } from "drizzle-orm";
import * as schema from "./schema";

async function run() {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  const db = drizzle(sql, { schema });

  console.log("seeding...");

  // wipe existing data (idempotent demo seed)
  await db.delete(schema.auditLog);
  await db.delete(schema.checkIns);
  await db.delete(schema.achievements);
  await db.delete(schema.goals);
  await db.delete(schema.goalSheets);
  await db.delete(schema.cycles);
  await db.delete(schema.users);

  // Users — password for all demo users is "password"
  const hash = await bcrypt.hash("password", 10);

  const [admin] = await db.insert(schema.users).values({
    name: "Priya Sharma", email: "priya@atom.co", passwordHash: hash,
    role: "admin", department: "Human Resources", initials: "PS",
  }).returning();

  const [manager] = await db.insert(schema.users).values({
    name: "Sarah Chen", email: "sarah@atom.co", passwordHash: hash,
    role: "manager", department: "Engineering", initials: "SC",
  }).returning();

  const [alex] = await db.insert(schema.users).values({
    name: "Alex Kumar", email: "alex@atom.co", passwordHash: hash,
    role: "employee", department: "Engineering", initials: "AK",
    managerId: manager.id,
  }).returning();

  const [maya] = await db.insert(schema.users).values({
    name: "Maya Patel", email: "maya@atom.co", passwordHash: hash,
    role: "employee", department: "Engineering", initials: "MP",
    managerId: manager.id,
  }).returning();

  const [james] = await db.insert(schema.users).values({
    name: "James Park", email: "james@atom.co", passwordHash: hash,
    role: "employee", department: "Engineering", initials: "JP",
    managerId: manager.id,
  }).returning();

  // Active cycle
  const [cycle] = await db.insert(schema.cycles).values({
    year: 2026, phase: "goal_setting", isActive: true,
  }).returning();

  // Sample sheet for Alex with 3 goals
  const [sheet] = await db.insert(schema.goalSheets).values({
    userId: alex.id, cycleId: cycle.id, status: "draft",
  }).returning();

  await db.insert(schema.goals).values([
    {
      sheetId: sheet.id, thrustArea: "Revenue Growth",
      title: "New ARR from Enterprise segment",
      description: "Close enterprise deals contributing to FY ARR",
      uomType: "min", target: "5000000", weightage: 40,
    },
    {
      sheetId: sheet.id, thrustArea: "Customer Success",
      title: "Reduce ticket TAT",
      description: "Avg ticket resolution time in hours",
      uomType: "max", target: "24", weightage: 30,
    },
    {
      sheetId: sheet.id, thrustArea: "Innovation",
      title: "Launch AI assist feature",
      description: "GA release of conversational AI module",
      uomType: "timeline", target: "2026-09-30", weightage: 30,
    },
  ]);

  console.log("\n✓ seeded successfully\n");
  console.log("Demo logins (password for all = 'password'):");
  console.log("  Admin     →  priya@atom.co");
  console.log("  Manager   →  sarah@atom.co");
  console.log("  Employee  →  alex@atom.co   (has sample goals)");
  console.log("  Employee  →  maya@atom.co");
  console.log("  Employee  →  james@atom.co");
  console.log();

  await sql.end();
}
run().catch((e) => { console.error(e); process.exit(1); });
