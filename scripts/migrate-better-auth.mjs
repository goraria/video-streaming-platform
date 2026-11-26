import { readFile } from "node:fs/promises"
import nextEnv from "@next/env"
import postgres from "@gorth-com/structure/cores/postgres"

nextEnv.loadEnvConfig(process.cwd())
const { databaseUrl } = await import("../utils/environment.ts")
if (!databaseUrl) throw new Error("DATABASE_URL is required")
const database = postgres(databaseUrl, { max: 1, prepare: false })
async function domainSnapshot(transaction) {
    return transaction`SELECT
    (SELECT count(*) FROM public."channel") AS "channel",
    (SELECT count(*) FROM public."channel_member") AS "channel_member",
    (SELECT count(*) FROM public."category") AS "category",
    (SELECT count(*) FROM public."series") AS "series",
    (SELECT count(*) FROM public."season") AS "season",
    (SELECT count(*) FROM public."video") AS "video",
    (SELECT count(*) FROM public."short") AS "short",
    (SELECT count(*) FROM public."movie") AS "movie",
    (SELECT count(*) FROM public."episode") AS "episode",
    (SELECT count(*) FROM public."video_category") AS "video_category",
    (SELECT count(*) FROM public."series_category") AS "series_category",
    (SELECT count(*) FROM public."video_asset") AS "video_asset",
    (SELECT count(*) FROM public."video_image") AS "video_image",
    (SELECT count(*) FROM public."tag") AS "tag",
    (SELECT count(*) FROM public."video_tag") AS "video_tag",
    (SELECT count(*) FROM public."playlist") AS "playlist",
    (SELECT count(*) FROM public."playlist_video") AS "playlist_video",
    (SELECT count(*) FROM public."watch_history") AS "watch_history",
    (SELECT count(*) FROM public."video_view_event") AS "video_view_event",
    (SELECT count(*) FROM public."video_daily_stat") AS "video_daily_stat",
    (SELECT count(*) FROM public."video_upload") AS "video_upload",
    (SELECT count(*) FROM public."video_caption") AS "video_caption",
    (SELECT count(*) FROM public."video_chapter") AS "video_chapter",
    (SELECT count(*) FROM public."video_report") AS "video_report",
    (SELECT count(*) FROM public."comment_report") AS "comment_report"`
}
try {
    const migration = await readFile(
        new URL("../database/migrations/20261011-better-auth.sql", import.meta.url),
        "utf8"
    )
    const result = await database.begin(async (transaction) => {
        await transaction`SELECT pg_advisory_xact_lock(hashtextextended('gorth:better-auth-migration', 0))`
        const before = await transaction`SELECT id FROM public."user" ORDER BY id`
        const domainBefore = await domainSnapshot(transaction)
        await transaction.unsafe(migration)
        const after = await transaction`SELECT id FROM public."user" ORDER BY id`
        if (JSON.stringify(before) !== JSON.stringify(after))
            throw new Error("User identities changed; rollback")
        const missing =
            await transaction`SELECT count(*)::int AS count FROM public."user" u
      WHERE NOT EXISTS (SELECT 1 FROM public.account a WHERE a.user_id = u.id AND a.provider_id = 'gorth' AND a.account_id = u.external_user_id)`
        if (missing[0].count !== 0)
            throw new Error("Account bindings are incomplete; rollback")
        const domainAfter = await domainSnapshot(transaction)
        if (JSON.stringify(domainBefore) !== JSON.stringify(domainAfter))
            throw new Error("Video data changed; rollback")
        return {
            usersPreserved: after.length,
            accountBindingsVerified: true,
            videoDataPreserved: true,
        }
    })
    console.log(JSON.stringify(result))
} catch {
    console.error(
        "Migration failed; transaction rolled back. No credentials logged."
    )
    process.exitCode = 1
} finally {
    await database.end()
}
