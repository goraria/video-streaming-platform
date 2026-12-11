import "server-only"
import { z } from "@gorth-com/structure/cores/zod"
import { rawCheckVideoAccess, type VideoActor } from "@/models/index"
import { rawVideoPlatform } from "@/services/gorbox-platform"
import { rawFilterVideoPolicy } from "@/services/gorbox-policy"
import { rawVideoDto, rawSearchPublicVideoRows, rawRecommendPublicVideoRows } from "@/models/video"
import { rawSearchPublicVideoSeries } from "@/models/playlist"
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
          await rawSearchPublicVideoSeries(p.query, p.language)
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
    ? await rawSearchPublicVideoRows(ids, p.type, p.language)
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
  const rows = await rawRecommendPublicVideoRows(id, source)
  const visible = await rawFilterVideoPolicy(rows)
  return {
    data: visible.slice(0, 8).map(rawVideoDto),
    pagination: { hasMore: false, nextOffset: null },
  }
}
