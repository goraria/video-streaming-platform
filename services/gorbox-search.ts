import "server-only"
import { z } from "@gorth-com/structure/cores/zod"
import { sql } from "drizzle-orm"
import { rawVideoRows, rawCheckVideoAccess, type VideoActor } from "@/models/index"
import { rawVideoPlatform } from "@/services/gorbox-platform"
import { rawFilterVideoPolicy } from "@/services/gorbox-policy"
import { rawVideoDto } from "@/models/video"
const input = z.object({
  query: z.string().trim().min(1).max(200),
  limit: z.coerce.number().int().min(1).max(24).default(24),
  offset: z.coerce.number().int().min(0).max(10000).default(0),
  type: z
    .enum([
      "all",
      "video",
      "short",
      "movie",
      "episode",
      "trailer",
      "extra",
      "series",
    ])
    .optional(),
  language: z.string().max(16).optional(),
})
export async function rawSearchVideoCatalog(raw: unknown) {
  const p = input.parse(raw)
  const series =
    p.type === undefined || p.type === "all" || p.type === "series"
      ? await rawFilterVideoPolicy(
          await rawVideoRows<
            Record<string, unknown> & { id: unknown; owner_subject: unknown }
          >(
            sql`SELECT s.id,s.title,s.description,coalesce(s.published_at,s.created_at) AS published_at,c.id AS channel_id,c.name AS channel_name,c.handle,c.avatar_url,u.external_user_id AS owner_subject FROM series s JOIN channel c ON c.id=s.channel_id JOIN "user" u ON u.id=c.owner_user_id WHERE s.deleted_at IS NULL AND s.visibility='public' AND c.visibility='public' AND u.status='active' AND u.deleted_at IS NULL AND strpos(lower(s.title||' '||coalesce(s.description,'')),lower(${p.query}))>0 AND (${p.language ?? null}::text IS NULL OR s.original_language=${p.language ?? null}) ORDER BY s.created_at DESC,s.id DESC LIMIT 100`
          )
        )
      : []
  const seriesData = series.map((s) => ({
    id: s.id,
    type: "series",
    title: s.title,
    description: s.description,
    thumbnailUrl: null,
    duration: 0,
    publishedAt: s.published_at,
    channel: {
      id: s.channel_id,
      name: s.channel_name,
      handle: s.handle,
      avatarUrl: s.avatar_url,
    },
  }))
  if (p.type === "series") {
    const data = seriesData.slice(p.offset, p.offset + p.limit)
    return {
      data,
      pagination: {
        limit: p.limit,
        offset: p.offset,
        total: seriesData.length,
        hasMore: p.offset + p.limit < seriesData.length,
        nextOffset:
          p.offset + p.limit < seriesData.length ? p.offset + p.limit : null,
      },
    }
  }
  const index = z
    .object({ data: z.array(z.object({ resourceId: z.uuid() })).max(100) })
    .parse(
      await rawVideoPlatform("discovery", "/discovery/video/search", {
        query: p.query,
        limit: 100,
      })
    )
  const ids = index.data.map((v) => v.resourceId)
  const found = ids.length
    ? await rawVideoRows<{ id: unknown; owner_subject: unknown }>(
        sql`SELECT v.*,c.name AS channel_name,c.handle,c.avatar_url,u.external_user_id AS owner_subject FROM video v JOIN channel c ON c.id=v.channel_id JOIN "user" u ON u.id=c.owner_user_id WHERE v.id IN (${sql.join(
          ids.map((id) => sql`${id}::uuid`),
          sql`,`
        )}) AND v.deleted_at IS NULL AND v.status='ready' AND v.visibility='public' AND (v.media_asset_id IS NOT NULL OR EXISTS(SELECT 1 FROM video_asset hls WHERE hls.video_id=v.id AND hls.status='ready' AND hls.metadata->>'source'='external-hls')) AND v.published_at<=now() AND c.visibility='public' AND u.status='active' AND u.deleted_at IS NULL AND NOT EXISTS(SELECT 1 FROM episode e JOIN season se ON se.id=e.season_id JOIN series s ON s.id=e.series_id WHERE e.video_id=v.id AND (s.deleted_at IS NOT NULL OR se.deleted_at IS NOT NULL OR s.visibility NOT IN('public','unlisted') OR se.visibility NOT IN('public','unlisted'))) AND (${p.type ?? "all"} IN ('all','') OR v.type::text=${p.type ?? "all"}) AND (${p.language ?? null}::text IS NULL OR v.language_code=${p.language ?? null}) ORDER BY v.published_at DESC,v.id DESC`
      )
    : []
  const visible = await rawFilterVideoPolicy(found),
    combined = [
      ...visible.map((v) => {
        const d = rawVideoDto(v)
        return { ...d.video, channel: d.channel }
      }),
      ...seriesData,
    ].sort(
      (a, b) =>
        new Date(String(b.publishedAt)).getTime() -
          new Date(String(a.publishedAt)).getTime() ||
        String(b.id).localeCompare(String(a.id))
    ),
    data = combined.slice(p.offset, p.offset + p.limit)
  return {
    data,
    pagination: {
      limit: p.limit,
      offset: p.offset,
      total: combined.length,
      hasMore: p.offset + p.limit < combined.length,
      nextOffset:
        p.offset + p.limit < combined.length ? p.offset + p.limit : null,
    },
  }
}
export async function rawRecommendVideoCatalog(
  id: string,
  actor: VideoActor | null
) {
  const source = await rawCheckVideoAccess(id, actor)
  const rows = await rawVideoRows<
    Record<string, unknown> & { id: unknown; owner_subject: unknown }
  >(sql`SELECT v.*,c.name AS channel_name,c.handle,c.avatar_url,u.external_user_id AS owner_subject FROM video v JOIN channel c ON c.id=v.channel_id JOIN "user" u ON u.id=c.owner_user_id WHERE v.id<>${id}::uuid AND v.visibility='public' AND v.status='ready' AND v.deleted_at IS NULL AND (v.media_asset_id IS NOT NULL OR EXISTS(SELECT 1 FROM video_asset hls WHERE hls.video_id=v.id AND hls.status='ready' AND hls.metadata->>'source'='external-hls')) AND v.published_at<=now() AND c.visibility='public' AND u.status='active' AND u.deleted_at IS NULL
  AND NOT EXISTS(SELECT 1 FROM episode e JOIN season se ON se.id=e.season_id JOIN series s ON s.id=e.series_id WHERE e.video_id=v.id AND (s.deleted_at IS NOT NULL OR se.deleted_at IS NOT NULL OR s.visibility NOT IN('public','unlisted') OR se.visibility NOT IN('public','unlisted')))
  ORDER BY ((CASE WHEN v.channel_id=${source.channel_id}::uuid THEN 100 ELSE 0 END)+(CASE WHEN v.type::text=${source.type} THEN 10 ELSE 0 END)+(CASE WHEN v.language_code=${source.language_code} THEN 20 ELSE 0 END)+50*(SELECT count(*) FROM video_tag t WHERE t.video_id=v.id AND t.tag_id IN(SELECT tag_id FROM video_tag WHERE video_id=${id}::uuid))+25*(SELECT count(*) FROM (SELECT DISTINCT word FROM regexp_split_to_table(lower(${source.title}),'[[:space:][:punct:]]+') word WHERE length(word)>=2) words WHERE strpos(lower(v.title),words.word)>0)) DESC,v.published_at DESC,v.id DESC LIMIT 24`)
  const visible = await rawFilterVideoPolicy(rows)
  return {
    data: visible.slice(0, 8).map(rawVideoDto),
    pagination: { hasMore: false, nextOffset: null },
  }
}
