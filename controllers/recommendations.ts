import type { Event } from "@/modules/utils/interface"

import { parsePagination } from "@/utils/controller"
import { rawListVideoRecommendations as listVideoRecommendationsServices } from "@/models/video"

export async function actListVideoRecommendations(context: Event) {
  try {
    const videoId =
      typeof context.req.query("video") === "string"
        ? context.req.query("video")
        : ""

    return context.json(
      await listVideoRecommendationsServices({
        videoId: videoId ?? "",
        limit: parsePagination(context.req.query("limit"), "limit"),
        offset: parsePagination(context.req.query("offset"), "offset"),
      }),
      200
    )
  } catch (error) {
    if (error instanceof Error && error.message === "invalid_video_id") {
      return context.json({ error: error.message }, 400)
    }
    if (error instanceof Error && error.message === "video_not_found") {
      return context.json({ error: error.message }, 404)
    }
    throw error
  }
}
