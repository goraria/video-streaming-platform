import "server-only";
import { and, asc, desc, eq, isNull, max, sql } from "drizzle-orm";
import { getDatabase } from "@/database";
import { platformServiceTable as table } from "@/database/schema";
import type { PlatformServiceInput, PlatformServiceOrder } from "@/utils/platform-service";
import { nodeEnv } from "@/utils/environment";

const environment = nodeEnv === "production" ? "production" : "local";
const activeRows = and(eq(table.environment, environment), isNull(table.deletedAt));
type Transaction = Parameters<Parameters<ReturnType<typeof getDatabase>["transaction"]>[0]>[0];

async function lockOrder(transaction: Transaction) {
  await transaction.select({ lock: sql`pg_advisory_xact_lock(hashtext(${`platform_service:${environment}`}))` }).from(sql`(values (1)) as lock_scope(value)`);
}

export function rawListPlatformServicesManagement() {
  return getDatabase().select().from(table).where(activeRows)
    .orderBy(asc(table.sortOrder), asc(table.id));
}

export async function rawGetPlatformServiceManagement(id: string) {
  const [entry] = await getDatabase().select().from(table)
    .where(and(activeRows, eq(table.id, id))).limit(1);
  return entry;
}

export async function rawGetPlatformServiceByEndpoint(endpoint: string) {
  try {
    const [entry] = await getDatabase().select().from(table)
      .where(and(eq(table.environment, environment), eq(table.endpoint, endpoint)))
      .orderBy(sql`${table.deletedAt} is not null`, desc(table.updatedAt)).limit(1);
    return entry;
  } catch (error) {
    const cause = error instanceof Error ? (error.cause ?? error) : error;
    // Existing service paths can continue to use their bootstrap configuration during rollout.
    if (cause && typeof cause === "object" && "code" in cause && cause.code === "42P01") return undefined;
    throw error;
  }
}

export function rawCreatePlatformServiceManagement(input: PlatformServiceInput) {
  return getDatabase().transaction(async (transaction) => {
    await lockOrder(transaction);
    const [last] = await transaction.select({ sortOrder: max(table.sortOrder) }).from(table).where(activeRows);
    const [entry] = await transaction.insert(table)
      .values({ ...input, environment, sortOrder: (last?.sortOrder ?? -1) + 1 })
      .onConflictDoNothing().returning();
    return entry;
  });
}

export async function rawUpdatePlatformServiceManagement(id: string, input: PlatformServiceInput) {
  const [entry] = await getDatabase().update(table).set({ ...input, updatedAt: new Date() })
    .where(and(activeRows, eq(table.id, id))).returning();
  return entry;
}

export function rawDeletePlatformServiceManagement(id: string) {
  return getDatabase().transaction(async (transaction) => {
    await lockOrder(transaction);
    const now = new Date();
    const [entry] = await transaction.update(table).set({ deletedAt: now, updatedAt: now })
      .where(and(activeRows, eq(table.id, id))).returning({ id: table.id });
    return entry;
  });
}

export function rawReorderPlatformServicesManagement({ before, after }: PlatformServiceOrder) {
  return getDatabase().transaction(async (transaction) => {
    await lockOrder(transaction);
    const current = await transaction.select({ id: table.id }).from(table).where(activeRows)
      .orderBy(asc(table.sortOrder), asc(table.id));
    if (current.length !== before.length || current.some((entry, index) => entry.id !== before[index])) {
      return false;
    }
    if (after.length > 0) {
      const positions = after.map((id, index) => sql`when ${id}::uuid then ${index}::int`);
      await transaction.update(table).set({
        sortOrder: sql`case ${table.id} ${sql.join(positions, sql` `)} else ${table.sortOrder} end`,
        updatedAt: new Date(),
      }).where(activeRows);
    }
    return true;
  });
}

export function rawListEnabledPlatformServiceIdentifiers() {
  return getDatabase().select({ identifier: table.resourceIdentifier }).from(table)
    .where(and(activeRows, eq(table.enabled, true)));
}
