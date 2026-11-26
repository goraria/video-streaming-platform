// @ts-ignore -- Pool is re-exported by the shared structure package.
import { Pool } from "@gorth/structure/cores/pg"
import { drizzle } from "drizzle-orm/node-postgres"
import * as schema from "@/database/schema"
import { databaseUrl, pgPoolMax } from "@/utils/environment"

const defaultPoolMax = 5
const configuredPoolMax = Number.parseInt(pgPoolMax ?? "", 10)

if (!databaseUrl) {
  throw new Error("DATABASE_URL is required")
}

const globalForDatabase = globalThis as typeof globalThis & {
  videoPgPool?: InstanceType<typeof Pool>
}

const pool =
  globalForDatabase.videoPgPool ??
  new Pool({
    connectionString: databaseUrl,
    max: Number.isNaN(configuredPoolMax)
      ? defaultPoolMax
      : configuredPoolMax,
  })

if (!globalForDatabase.videoPgPool) {
  pool.on("error", (error: unknown) => {
    console.error("[video-pg-pool-error]", error)
  })
  globalForDatabase.videoPgPool = pool
}

export const database = drizzle({ client: pool })
export { schema }
