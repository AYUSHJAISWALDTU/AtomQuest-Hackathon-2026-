import {
  pgTable, uuid, text, integer, timestamp, boolean, jsonb, pgEnum, unique, index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ───────── enums ─────────
export const roleEnum = pgEnum("role", ["employee", "manager", "admin"]);
export const phaseEnum = pgEnum("phase", ["goal_setting", "q1", "q2", "q3", "q4"]);
export const sheetStatusEnum = pgEnum("sheet_status", ["draft", "submitted", "approved", "returned"]);
export const uomEnum = pgEnum("uom_type", ["min", "max", "timeline", "zero"]);
export const quarterEnum = pgEnum("quarter", ["q1", "q2", "q3", "q4"]);
export const achStatusEnum = pgEnum("ach_status", ["Not Started", "On Track", "Completed"]);

// ───────── users ─────────
export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: roleEnum("role").notNull(),
  department: text("department").notNull(),
  initials: text("initials").notNull(),
  managerId: uuid("manager_id").references((): any => users.id, { onDelete: "set null" }),
  azureAdId: text("azure_ad_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

// ───────── cycles ─────────
export const cycles = pgTable("cycles", {
  id: uuid("id").primaryKey().defaultRandom(),
  year: integer("year").notNull(),
  phase: phaseEnum("phase").notNull().default("goal_setting"),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
  unqYear: unique().on(t.year),
}));

// ───────── goal sheets ─────────
export const goalSheets = pgTable("goal_sheets", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }).notNull(),
  cycleId: uuid("cycle_id").references(() => cycles.id, { onDelete: "cascade" }).notNull(),
  status: sheetStatusEnum("status").notNull().default("draft"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  approvedAt: timestamp("approved_at", { withTimezone: true }),
  approvedBy: uuid("approved_by").references(() => users.id),
  managerComment: text("manager_comment"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
  unqUserCycle: unique().on(t.userId, t.cycleId),
  byUser: index("sheets_user_idx").on(t.userId),
  byStatus: index("sheets_status_idx").on(t.status),
}));

// ───────── goals ─────────
export const goals = pgTable("goals", {
  id: uuid("id").primaryKey().defaultRandom(),
  sheetId: uuid("sheet_id").references(() => goalSheets.id, { onDelete: "cascade" }).notNull(),
  thrustArea: text("thrust_area").notNull(),
  title: text("title").notNull(),
  description: text("description").default(""),
  uomType: uomEnum("uom_type").notNull(),
  target: text("target").notNull(),
  weightage: integer("weightage").notNull(),
  locked: boolean("locked").notNull().default(false),
  isShared: boolean("is_shared").notNull().default(false),
  sharedFromId: uuid("shared_from_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
  bySheet: index("goals_sheet_idx").on(t.sheetId),
}));

// ───────── achievements ─────────
export const achievements = pgTable("achievements", {
  id: uuid("id").primaryKey().defaultRandom(),
  goalId: uuid("goal_id").references(() => goals.id, { onDelete: "cascade" }).notNull(),
  quarter: quarterEnum("quarter").notNull(),
  actual: text("actual"),
  status: achStatusEnum("status").default("Not Started"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
  unqGoalQuarter: unique().on(t.goalId, t.quarter),
}));

// ───────── check-ins (manager comments per quarter) ─────────
export const checkIns = pgTable("check_ins", {
  id: uuid("id").primaryKey().defaultRandom(),
  sheetId: uuid("sheet_id").references(() => goalSheets.id, { onDelete: "cascade" }).notNull(),
  quarter: quarterEnum("quarter").notNull(),
  managerId: uuid("manager_id").references(() => users.id).notNull(),
  comment: text("comment").notNull(),
  completedAt: timestamp("completed_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => ({
  unqSheetQuarter: unique().on(t.sheetId, t.quarter),
}));

// ───────── audit log ─────────
export const auditLog = pgTable("audit_log", {
  id: uuid("id").primaryKey().defaultRandom(),
  ts: timestamp("ts", { withTimezone: true }).defaultNow().notNull(),
  actorId: uuid("actor_id").references(() => users.id).notNull(),
  action: text("action").notNull(),
  targetUserId: uuid("target_user_id").references(() => users.id),
  details: jsonb("details").$type<Record<string, any>>(),
}, (t) => ({
  byTs: index("audit_ts_idx").on(t.ts),
}));

// ───────── relations ─────────
export const usersRelations = relations(users, ({ one, many }) => ({
  manager: one(users, { fields: [users.managerId], references: [users.id], relationName: "manager" }),
  reports: many(users, { relationName: "manager" }),
  sheets: many(goalSheets),
}));

export const goalSheetsRelations = relations(goalSheets, ({ one, many }) => ({
  user: one(users, { fields: [goalSheets.userId], references: [users.id] }),
  cycle: one(cycles, { fields: [goalSheets.cycleId], references: [cycles.id] }),
  approver: one(users, { fields: [goalSheets.approvedBy], references: [users.id] }),
  goals: many(goals),
  checkIns: many(checkIns),
}));

export const goalsRelations = relations(goals, ({ one, many }) => ({
  sheet: one(goalSheets, { fields: [goals.sheetId], references: [goalSheets.id] }),
  achievements: many(achievements),
}));

export const achievementsRelations = relations(achievements, ({ one }) => ({
  goal: one(goals, { fields: [achievements.goalId], references: [goals.id] }),
}));

// ───────── types ─────────
export type User = typeof users.$inferSelect;
export type Goal = typeof goals.$inferSelect;
export type GoalSheet = typeof goalSheets.$inferSelect;
export type Achievement = typeof achievements.$inferSelect;
export type Cycle = typeof cycles.$inferSelect;
export type CheckIn = typeof checkIns.$inferSelect;
export type AuditEntry = typeof auditLog.$inferSelect;
