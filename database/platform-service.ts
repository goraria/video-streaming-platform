import { sql } from "drizzle-orm";
import { boolean, check, integer, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

export const platformServiceTable = pgTable("platform_service", {
  id: uuid("id").primaryKey().defaultRandom(),
  environment: text("environment", { enum: ["local", "production"] }).notNull(),
  endpoint: text("endpoint").notNull(),
  name: text("name").notNull(),
  resourceIdentifier: text("resource_identifier").notNull(),
  enabled: boolean("enabled").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("platform_service_environment_endpoint").on(table.environment, table.endpoint)
    .where(sql`${table.deletedAt} IS NULL`),
  check("platform_service_environment", sql`${table.environment} IN ('local', 'production')`),
  check("platform_service_endpoint", sql`${table.endpoint} ~ '^[a-z][a-z0-9-]{0,63}$' AND ${table.endpoint} <> 'legacy'`),
  check("platform_service_sort_order", sql`${table.sortOrder} >= 0`),
]);
