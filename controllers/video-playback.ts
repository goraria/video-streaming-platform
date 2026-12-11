import type { Event } from "@/modules/utils/interface"
import { CrudError } from "@/database/crud"
import { resolveActor } from "@/utils/controller"
import { videoPlaybackSchema } from "@/schemas/video-playback"
import {
  rawRecordVideoView as recordVideoViewServices,
  rawRecordWatchProgress as recordWatchProgressServices,
} from "@/models/watch-history"

async function parsePlaybackInput(context: Event) {
  const result = videoPlaybackSchema.safeParse(await context.req.json())
  if (!result.success) {
    throw new CrudError(
      400,
      "invalid_video_playback",
      "Video playback data is invalid"
    )
  }
  return result.data
}

function getVideoId(context: Event) {
  const videoId = context.req.param("id")
  if (!videoId) {
    throw new CrudError(400, "missing_video_id", "video id is required")
  }
  return videoId
}

export async function actRecordVideoView(context: Event) {
  try {
    return context.json(
      {
        data: await recordVideoViewServices(
          getVideoId(context),
          await parsePlaybackInput(context)
        ),
      },
      200
    )
  } catch (error) {
    throw error
  }
}

export async function actRecordWatchProgress(context: Event) {
  try {
    return context.json(
      {
        data: await recordWatchProgressServices(
          await resolveActor(context),
          getVideoId(context),
          await parsePlaybackInput(context)
        ),
      },
      200
    )
  } catch (error) {
    throw error
  }
}
