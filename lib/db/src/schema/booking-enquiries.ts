import { date, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const bookingEnquiriesTable = pgTable("booking_enquiries", {
  id: serial("id").primaryKey(),
  reference: text("reference").notNull(),
  tripType: text("trip_type").notNull(),
  pickup: text("pickup").notNull(),
  destination: text("destination").notNull(),
  travelDate: date("travel_date", { mode: "string" }).notNull(),
  travelTime: text("travel_time").notNull(),
  passengers: integer("passengers").notNull(),
  vehicle: text("vehicle").notNull(),
  customerName: text("customer_name").notNull(),
  mobile: text("mobile").notNull(),
  whatsappNumber: text("whatsapp_number").notNull().default(""),
  notes: text("notes"),
  status: text("status").notNull().default("new"),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertBookingEnquirySchema = createInsertSchema(bookingEnquiriesTable).omit({
  id: true,
  reference: true,
  status: true,
  receivedAt: true,
});

export type InsertBookingEnquiry = z.infer<typeof insertBookingEnquirySchema>;
export type BookingEnquiry = typeof bookingEnquiriesTable.$inferSelect;