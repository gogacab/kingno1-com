import { integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const routeRateOverridesTable = pgTable("route_rate_overrides", {
  routeSlug: text("route_slug").primaryKey(),
  kilometres: integer("kilometres").notNull(),
  sedan: integer("sedan").notNull(),
  ertiga: integer("ertiga").notNull(),
  kiaCarens: integer("kia_carens").notNull(),
  innovaCrysta: integer("innova_crysta").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export type RouteRateOverride = typeof routeRateOverridesTable.$inferSelect;
