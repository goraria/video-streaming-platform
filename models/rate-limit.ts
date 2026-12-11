import { and, eq, gt, like, lte, sql } from "drizzle-orm";
import { createRateLimitStore } from "@gorth-com/principle/modules/rate-limit";
import { getDatabase } from "@/database";
import { rateLimitTable } from "@/database/auth";

const quota = { count: rateLimitTable.count, lastRequest: rateLimitTable.lastRequest };

export function createDatabaseRateLimitStore() {
  const prefix = "hono:";
  let windowMs = 60_000;
  let lastCleanupAt = 0;
  const store = createRateLimitStore({
    prefix,
    storage: {
      async get(key, now) {
        const [row] = await getDatabase()
          .select(quota)
          .from(rateLimitTable)
          .where(and(eq(rateLimitTable.key, key), gt(rateLimitTable.lastRequest, now - windowMs)))
          .limit(1);
        return row && {
          totalHits: Number(row.count),
          resetAt: Number(row.lastRequest) + windowMs,
        };
      },

      async increment({ key, now, windowMs }) {
        const database = getDatabase();
        const cutoff = now - windowMs;
        if (now - lastCleanupAt >= 5 * 60_000) {
          lastCleanupAt = now;
          await database.delete(rateLimitTable).where(
            and(like(rateLimitTable.key, `${prefix}%`), lte(rateLimitTable.lastRequest, cutoff)),
          );
        }
        const [row] = await database
          .insert(rateLimitTable)
          .values({ key, count: 1, lastRequest: now })
          .onConflictDoUpdate({
            target: rateLimitTable.key,
            set: {
              count: sql`case when ${rateLimitTable.lastRequest} <= ${cutoff} then 1 else ${rateLimitTable.count} + 1 end`,
              lastRequest: sql`case when ${rateLimitTable.lastRequest} <= ${cutoff} then ${now} else ${rateLimitTable.lastRequest} end`,
            },
          })
          .returning(quota);
        if (!row) throw new Error("rate_limit_increment_failed");
        return {
          totalHits: Number(row.count),
          resetAt: Number(row.lastRequest) + windowMs,
        };
      },

      async decrement(key) {
        await getDatabase()
          .update(rateLimitTable)
          .set({ count: sql`greatest(${rateLimitTable.count} - 1, 0)` })
          .where(eq(rateLimitTable.key, key));
      },

      async resetKey(key) {
        await getDatabase().delete(rateLimitTable).where(eq(rateLimitTable.key, key));
      },
    },
  });

  return {
    ...store,
    init(options: { windowMs: number }) {
      store.init(options);
      windowMs = options.windowMs;
    },
  };
}
