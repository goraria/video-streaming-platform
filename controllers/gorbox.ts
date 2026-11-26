import type { Context } from "hono"
import type { ApiEnv } from "@/utils/interface"
import { videoActor } from "@/utils/gorbox-controller"
import { uuidSchema, pageInput } from "@/schemas/gorbox"
import { rawVideoError, rawVideoAccess as videoAccessServices } from "@/models/index"
import * as catalogServices from "@/models/video"
import * as playbackServices from "@/models/video-playback-session"
export async function actRecordVideoQoe(c: Context<ApiEnv>) {
  return c.json(
    await playbackServices.rawRecordVideoQoe(
      id(c),
      uuidSchema.parse(c.req.param("session")),
      (await videoActor(c))!,
      await body(c)
    ),
    200
  )
}
import * as collectionServices from "@/models/playlist"
import {
  rawReadVideoSummary as readVideoSummaryServices,
  rawReadVideoComments as readVideoCommentsServices,
} from "@/services/gorbox-interaction"
export async function actReadVideoSummary(c: Context<ApiEnv>) {
  return c.json(
    await readVideoSummaryServices(id(c), await videoActor(c, true)),
    200
  )
}
export async function actReadVideoComments(c: Context<ApiEnv>) {
  return c.json(
    await readVideoCommentsServices(
      id(c),
      await videoActor(c, true),
      c.req.query()
    ),
    200
  )
}
import { rawGetNextVideoEpisode as getNextVideoEpisodeServices } from "@/models/episode"
export async function actGetNextVideoEpisode(c: Context<ApiEnv>) {
  return c.json(
    await getNextVideoEpisodeServices(id(c), await videoActor(c, true)),
    200
  )
}
export async function actGetMyVideoChannel(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawGetMyVideoChannel((await videoActor(c))!),
    200
  )
}
import {
  rawSearchVideoCatalog as searchVideoCatalogServices,
  rawRecommendVideoCatalog as recommendVideoCatalogServices,
} from "@/services/gorbox-search"
export async function actSearchVideoCatalog(c: Context<ApiEnv>) {
  return c.json(await searchVideoCatalogServices(c.req.query()), 200)
}
export async function actRecommendVideoCatalog(c: Context<ApiEnv>) {
  return c.json(
    await recommendVideoCatalogServices(
      uuidSchema.parse(c.req.query("video")),
      await videoActor(c, true)
    ),
    200
  )
}
import { rawDispatchVideoEvents as dispatchVideoEventsServices } from "@/models/video-delivery-outbox"
export async function actDispatchVideoEvents(c: Context<ApiEnv>) {
  return c.json(await dispatchVideoEventsServices(), 200)
}
const id = (c: Context<ApiEnv>) => uuidSchema.parse(c.req.param("id"))
async function body(c: Context<ApiEnv>) {
  if (!c.req.header("content-type")?.startsWith("application/json"))
    rawVideoError(415, "json_required")
  return c.req.json<unknown>()
}
export async function actListVideoCatalog(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawListVideoCatalog(pageInput.parse(c.req.query())),
    200
  )
}
export async function actGetVideoDetail(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawGetVideoDetail(id(c), await videoActor(c, true)),
    200
  )
}
export async function actGetVideoDelivery(c: Context<ApiEnv>) {
  return c.json(
    {
      data: await catalogServices.rawGetVideoDelivery(
        id(c),
        await videoActor(c, true)
      ),
    },
    200
  )
}
export async function actGetVideoThumbnail(c: Context<ApiEnv>) {
  const d = await catalogServices.rawGetVideoDelivery(
    id(c),
    await videoActor(c, true),
    "thumbnail"
  )
  return c.redirect(d.url, 302)
}
export async function actCreateVideoChannel(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawCreateVideoChannel(
      (await videoActor(c))!,
      await body(c)
    ),
    201
  )
}
export async function actListVideoStudio(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawListVideoStudio((await videoActor(c))!),
    200
  )
}
export async function actCreateStudioVideo(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawCreateStudioVideo(
      (await videoActor(c))!,
      await body(c)
    ),
    201
  )
}
export async function actEditStudioVideo(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawEditStudioVideo(
      (await videoActor(c))!,
      id(c),
      await body(c)
    ),
    200
  )
}
import { rawAttachStudioHls as attachStudioHlsServices } from "@/models/video-asset"
export async function actAttachStudioHls(c: Context<ApiEnv>) {
  return c.json(
    await attachStudioHlsServices((await videoActor(c))!, id(c), await body(c)),
    200
  )
}
export async function actAttachStudioVideo(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawAttachStudioVideo(
      (await videoActor(c))!,
      id(c),
      await body(c)
    ),
    200
  )
}
export async function actRefreshStudioVideo(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawRefreshStudioVideo((await videoActor(c))!, id(c)),
    200
  )
}
export async function actRetryStudioVideo(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawRetryStudioVideo((await videoActor(c))!, id(c)),
    200
  )
}
export async function actPublishStudioVideo(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawPublishStudioVideo(
      (await videoActor(c))!,
      id(c),
      await body(c)
    ),
    200
  )
}
export async function actDeleteStudioVideo(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawDeleteStudioVideo((await videoActor(c))!, id(c)),
    200
  )
}
export async function actSaveVideoCaption(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawSaveVideoCaption(
      (await videoActor(c))!,
      id(c),
      await body(c)
    ),
    200
  )
}
export async function actGetVideoCaption(c: Context<ApiEnv>) {
  c.header("Content-Type", "text/vtt; charset=utf-8")
  c.header("X-Content-Type-Options", "nosniff")
  return c.body(
    await catalogServices.rawGetVideoCaption(
      id(c),
      c.req.param("language") ?? "",
      await videoActor(c, true)
    )
  )
}
export async function actStartVideoPlayback(c: Context<ApiEnv>) {
  return c.json(
    await playbackServices.rawStartVideoPlayback(id(c), await videoActor(c, true)),
    201
  )
}
export async function actHeartbeatVideoPlayback(c: Context<ApiEnv>) {
  return c.json(
    await playbackServices.rawHeartbeatVideoPlayback(
      id(c),
      uuidSchema.parse(c.req.param("session")),
      await videoActor(c, true),
      await body(c)
    ),
    200
  )
}
export async function actListVideoHistory(c: Context<ApiEnv>) {
  return c.json(
    await playbackServices.rawListVideoHistory((await videoActor(c))!),
    200
  )
}
export async function actClearVideoHistory(c: Context<ApiEnv>) {
  return c.json(
    await playbackServices.rawClearVideoHistory((await videoActor(c))!),
    200
  )
}
export async function actCreateVideoPlaylist(c: Context<ApiEnv>) {
  return c.json(
    await collectionServices.rawCreateVideoPlaylist(
      (await videoActor(c))!,
      await body(c)
    ),
    201
  )
}
export async function actListVideoPlaylist(c: Context<ApiEnv>) {
  return c.json(
    await collectionServices.rawListVideoPlaylist((await videoActor(c))!),
    200
  )
}
export async function actGetVideoPlaylist(c: Context<ApiEnv>) {
  return c.json(
    await collectionServices.rawGetVideoPlaylist(id(c), await videoActor(c, true)),
    200
  )
}
export async function actSetVideoPlaylist(c: Context<ApiEnv>) {
  return c.json(
    await collectionServices.rawSetVideoPlaylist(
      (await videoActor(c))!,
      id(c),
      await body(c)
    ),
    200
  )
}
export async function actCreateVideoSeries(c: Context<ApiEnv>) {
  return c.json(
    await collectionServices.rawCreateVideoSeries(
      (await videoActor(c))!,
      await body(c)
    ),
    201
  )
}
export async function actListVideoSeries(c: Context<ApiEnv>) {
  return c.json(await collectionServices.rawListVideoSeries(), 200)
}
export async function actGetVideoSeries(c: Context<ApiEnv>) {
  return c.json(
    await collectionServices.rawGetVideoSeries(id(c), await videoActor(c, true)),
    200
  )
}
export async function actSaveVideoEpisode(c: Context<ApiEnv>) {
  return c.json(
    await collectionServices.rawSaveVideoEpisode(
      (await videoActor(c))!,
      id(c),
      await body(c)
    ),
    200
  )
}
export async function actManageVideoChannel(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawManageVideoChannel(
      (await videoActor(c))!,
      id(c),
      await body(c)
    ),
    200
  )
}
export async function actGetVideoChannel(c: Context<ApiEnv>) {
  return c.json(
    await catalogServices.rawGetVideoChannel(c.req.param("handle") ?? ""),
    200
  )
}
export async function actVideoAccess(c: Context<ApiEnv>) {
  return c.json(
    await videoAccessServices(await videoActor(c), await body(c)),
    200
  )
}
