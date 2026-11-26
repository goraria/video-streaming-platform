import type { NextFunction, Request, Response } from "@/lib/http"
import { CrudError } from "@/database/crud"
import { resolveActor, sendControllerError } from "@/utils/controller"
import { videoPlaybackSchema } from "@/schemas/video-playback"
import {
  recordVideoView as recordVideoViewServices,
  recordWatchProgress as recordWatchProgressServices,
} from "@/services/video-playback"

function parsePlaybackInput(request: Request) {
  const result = videoPlaybackSchema.safeParse(request.body)
  if (!result.success) {
    throw new CrudError(
      400,
      "invalid_video_playback",
      "Video playback data is invalid",
    )
  }
  return result.data
}

function getVideoId(request: Request) {
  const videoId = request.params.id
  if (!videoId) {
    throw new CrudError(400, "missing_video_id", "video id is required")
  }
  return videoId
}

export async function recordVideoView(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    return response.status(200).json({
      data: await recordVideoViewServices(
        getVideoId(request),
        parsePlaybackInput(request),
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}

export async function recordWatchProgress(
  request: Request,
  response: Response,
  next: NextFunction,
) {
  try {
    return response.status(200).json({
      data: await recordWatchProgressServices(
        await resolveActor(response),
        getVideoId(request),
        parsePlaybackInput(request),
      ),
    })
  } catch (error) {
    return sendControllerError(error, response, next)
  }
}
