import type { NextFunction, Request, Response } from "@/lib/http"

import { parsePagination, sendControllerError } from "@/utils/controller"
import { listVideoRecommendations } from "@/services/recommendations"

export async function listVideoRecommendationsController(
  request: Request,
  response: Response,
  next: NextFunction
) {
  try {
    const videoId =
      typeof request.query.video === "string" ? request.query.video : ""

    return response.status(200).json(
      await listVideoRecommendations({
        videoId,
        limit: parsePagination(request.query.limit, "limit"),
        offset: parsePagination(request.query.offset, "offset"),
      })
    )
  } catch (error) {
    if (error instanceof Error && error.message === "invalid_video_id") {
      return response.status(400).json({ error: error.message })
    }
    if (error instanceof Error && error.message === "video_not_found") {
      return response.status(404).json({ error: error.message })
    }
    return sendControllerError(error, response, next)
  }
}
