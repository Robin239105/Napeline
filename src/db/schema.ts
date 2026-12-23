import { sql } from "drizzle-orm";
import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";
import type { SettingsData } from "@/lib/settings-schema";

/*
 * Conventions
 * - Money is stored in minor units (pence, cents).
 * - Appointment times are the salon's wall clock: an ISO date plus minutes from midnight.
 * - Instants (createdAt, sendAt, holdExpiresAt) are epoch milliseconds.
 */

const id = () => integer("id").primaryKey({ autoIncrement: true });
const createdAt = () => integer("created_at").notNull().default(sql`(unixepoch() * 1000)`);

export const CATEGORIES = ["hair", "barber", "beauty"] as const;
export type Category = (typeof CATEGORIES)[number];

export const BOOKING_STATUSES = ["pending", "confirmed", "completed", "cancelled", "no_show"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const DEPOSIT_STATUSES = ["none", "unpaid", "paid", "refund_due", "refunded", "forfeited"] as const;
export type DepositStatus = (typeof DEPOSIT_STATUSES)[number];

export const NOTIFICATION_KINDS = ["confirmation", "reminder", "rescheduled", "cancelled", "review_request"] as const;
export type NotificationKind = (typeof NOTIFICATION_KINDS)[number];

export const settings = sqliteTable("settings", {
  id: integer("id").primaryKey(),
  data: text("data", { mode: "json" }).$type<SettingsData>().notNull(),
});

export const services = sqliteTable("services", {
  id: id(),
  slug: text("slug").notNull().unique(),
  category: text("category", { enum: CATEGORIES }).notNull(),
  name: text("name").notNull(),
  summary: text("summary").notNull(),
  description: text("description").notNull().default(""),
  includes: text("includes", { mode: "json" }).$type<string[]>().notNull().default([]),
  aftercare: text("aftercare").notNull().default(""),
  durationMin: integer("duration_min").notNull(),
  /** Clean-down time held after the appointment, never shown to clients. */
  bufferMin: integer("buffer_min").notNull().default(0),
  price: integer("price").notNull(),
  priceFrom: integer("price_from", { mode: "boolean" }).notNull().default(false),
  image: text("image").notNull().default(""),
  imageAlt: text("image_alt").notNull().default(""),
  /** Add-ons extend another service and have no page of their own. */
  isAddon: integer("is_addon", { mode: "boolean" }).notNull().default(false),
  featured: integer("featured", { mode: "boolean" }).notNull().default(false),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const staff = sqliteTable("staff", {
  id: id(),
  slug: text("slug").notNull().unique(),
  name: text("name").notNull(),
  role: text("role").notNull(),
  bio: text("bio").notNull().default(""),
  specialities: text("specialities", { mode: "json" }).$type<string[]>().notNull().default([]),
  photo: text("photo").notNull().default(""),
  photoAlt: text("photo_alt").notNull().default(""),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const staffServices = sqliteTable(
  "staff_services",
  {
    staffId: integer("staff_id").notNull().references(() => staff.id, { onDelete: "cascade" }),
    serviceId: integer("service_id").notNull().references(() => services.id, { onDelete: "cascade" }),
  },
  (t) => [primaryKey({ columns: [t.staffId, t.serviceId] })],
);

export const staffHours = sqliteTable(
  "staff_hours",
  {
    id: id(),
    staffId: integer("staff_id").notNull().references(() => staff.id, { onDelete: "cascade" }),
    /** 0 = Sunday … 6 = Saturday */
    weekday: integer("weekday").notNull(),
    startMin: integer("start_min").notNull(),
    endMin: integer("end_min").notNull(),
  },
  (t) => [index("staff_hours_staff").on(t.staffId, t.weekday)],
);

export const timeOff = sqliteTable("time_off", {
  id: id(),
  /** null closes the whole salon */
  staffId: integer("staff_id").references(() => staff.id, { onDelete: "cascade" }),
  startDate: text("start_date").notNull(),
  endDate: text("end_date").notNull(),
  /** Both null for whole days; otherwise this window is blocked on each day. */
  startMin: integer("start_min"),
  endMin: integer("end_min"),
  reason: text("reason").notNull().default(""),
});

export const customers = sqliteTable("customers", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  phone: text("phone").notNull().default(""),
  /** Private to the salon team. */
  notes: text("notes").notNull().default(""),
  marketing: integer("marketing", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export const bookings = sqliteTable(
  "bookings",
  {
    id: id(),
    ref: text("ref").notNull().unique(),
    /** Unguessable; grants the client access to manage this booking. */
    token: text("token").notNull().unique(),
    customerId: integer("customer_id").notNull().references(() => customers.id),
    staffId: integer("staff_id").notNull().references(() => staff.id),
    serviceId: integer("service_id").notNull().references(() => services.id),
    date: text("date").notNull(),
    startMin: integer("start_min").notNull(),
    endMin: integer("end_min").notNull(),
    /** endMin plus clean-down; the chair is unavailable until then. */
    blockedUntilMin: integer("blocked_until_min").notNull(),
    status: text("status", { enum: BOOKING_STATUSES }).notNull(),
    total: integer("total").notNull(),
    deposit: integer("deposit").notNull(),
    depositStatus: text("deposit_status", { enum: DEPOSIT_STATUSES }).notNull(),
    stripeSessionId: text("stripe_session_id"),
    stripePaymentIntent: text("stripe_payment_intent"),
    /** While pending, the slot is held until this instant. */
    holdExpiresAt: integer("hold_expires_at"),
    note: text("note").notNull().default(""),
    source: text("source", { enum: ["online", "admin"] }).notNull().default("online"),
    createdAt: createdAt(),
  },
  (t) => [
    index("bookings_staff_date").on(t.staffId, t.date),
    index("bookings_date").on(t.date),
    index("bookings_customer").on(t.customerId),
  ],
);

/** Name and price snapshot, so later menu edits never rewrite history. */
export const bookingItems = sqliteTable(
  "booking_items",
  {
    id: id(),
    bookingId: integer("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    price: integer("price").notNull(),
    durationMin: integer("duration_min").notNull(),
  },
  (t) => [index("booking_items_booking").on(t.bookingId)],
);

export const notifications = sqliteTable(
  "notifications",
  {
    id: id(),
    bookingId: integer("booking_id").notNull().references(() => bookings.id, { onDelete: "cascade" }),
    kind: text("kind", { enum: NOTIFICATION_KINDS }).notNull(),
    sendAt: integer("send_at").notNull(),
    /** "logged" means it was due but no mail server is configured. */
    status: text("status", { enum: ["scheduled", "sending", "sent", "logged", "failed"] }).notNull().default("scheduled"),
    attempts: integer("attempts").notNull().default(0),
    error: text("error"),
    processedAt: integer("processed_at"),
  },
  (t) => [index("notifications_due").on(t.status, t.sendAt)],
);

export const posts = sqliteTable("posts", {
  id: id(),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  excerpt: text("excerpt").notNull(),
  body: text("body").notNull(),
  category: text("category", { enum: CATEGORIES }).notNull(),
  image: text("image").notNull().default(""),
  imageAlt: text("image_alt").notNull().default(""),
  staffId: integer("staff_id").references(() => staff.id, { onDelete: "set null" }),
  published: integer("published", { mode: "boolean" }).notNull().default(false),
  publishedOn: text("published_on").notNull(),
});

export const looks = sqliteTable("looks", {
  id: id(),
  title: text("title").notNull(),
  category: text("category", { enum: CATEGORIES }).notNull(),
  image: text("image").notNull(),
  imageAlt: text("image_alt").notNull().default(""),
  serviceId: integer("service_id").references(() => services.id, { onDelete: "set null" }),
  staffId: integer("staff_id").references(() => staff.id, { onDelete: "set null" }),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  sort: integer("sort").notNull().default(0),
});

export const reviews = sqliteTable("reviews", {
  id: id(),
  /** Set when written by a client from their completed booking. */
  bookingId: integer("booking_id").unique().references(() => bookings.id, { onDelete: "set null" }),
  name: text("name").notNull(),
  rating: integer("rating").notNull(),
  body: text("body").notNull(),
  service: text("service").notNull().default(""),
  published: integer("published", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export const messages = sqliteTable("messages", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull().default(""),
  topic: text("topic").notNull(),
  body: text("body").notNull(),
  read: integer("read", { mode: "boolean" }).notNull().default(false),
  createdAt: createdAt(),
});

export const users = sqliteTable("users", {
  id: id(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  /** owner: everything. desk: diary, clients and messages. */
  role: text("role", { enum: ["owner", "desk"] }).notNull(),
  createdAt: createdAt(),
});

export const sessions = sqliteTable("sessions", {
  tokenHash: text("token_hash").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  expiresAt: integer("expires_at").notNull(),
});

export type Service = typeof services.$inferSelect;
export type Staff = typeof staff.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type Look = typeof looks.$inferSelect;
export type Review = typeof reviews.$inferSelect;
export type User = typeof users.$inferSelect;
