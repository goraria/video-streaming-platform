import { Hono } from "hono"
import { requireAuth } from "@/middlewares/auth"
import { videoOptionalAuth, videoMachineAuth } from "@/middlewares"
import { actDispatchVideoEvents } from "@/controllers/gorbox"
import * as controller from "@/controllers/gorbox"
export const gorboxRoutes = new Hono()
gorboxRoutes.get("/channel/me", requireAuth(), controller.actGetMyVideoChannel)
gorboxRoutes.get("/search", videoOptionalAuth(), controller.actSearchVideoCatalog)
gorboxRoutes.get(
  "/recommendation",
  videoOptionalAuth(),
  controller.actRecommendVideoCatalog
)
gorboxRoutes.post("/event/dispatch", videoMachineAuth(), actDispatchVideoEvents)
gorboxRoutes.get(
  "/channel/handle/:handle",
  videoOptionalAuth(),
  controller.actGetVideoChannel
)
gorboxRoutes.put(
  "/studio/channel/:id/member",
  requireAuth(),
  controller.actManageVideoChannel
)
gorboxRoutes.get(
  "/video/feed",
  videoOptionalAuth(),
  controller.actListVideoCatalog
)
gorboxRoutes.get(
  "/video/view/:id",
  videoOptionalAuth(),
  controller.actGetVideoDetail
)
gorboxRoutes.post(
  "/video/:id/playback/:session/qoe",
  requireAuth(),
  controller.actRecordVideoQoe
)
gorboxRoutes.get(
  "/video/:id/next",
  videoOptionalAuth(),
  controller.actGetNextVideoEpisode
)
gorboxRoutes.get(
  "/video/:id/delivery",
  videoOptionalAuth(),
  controller.actGetVideoDelivery
)
gorboxRoutes.get(
  "/video/:id/thumbnail",
  videoOptionalAuth(),
  controller.actGetVideoThumbnail
)
gorboxRoutes.get(
  "/video/:id/caption/:language",
  videoOptionalAuth(),
  controller.actGetVideoCaption
)
gorboxRoutes.post(
  "/video/:id/playback",
  videoOptionalAuth(),
  controller.actStartVideoPlayback
)
gorboxRoutes.post(
  "/video/:id/playback/:session",
  videoOptionalAuth(),
  controller.actHeartbeatVideoPlayback
)
gorboxRoutes.post(
  "/access",
  requireAuth({ requiredScopes: ["video:read"] }),
  controller.actVideoAccess
)
gorboxRoutes.get("/studio", requireAuth(), controller.actListVideoStudio)
gorboxRoutes.post(
  "/studio/channel",
  requireAuth(),
  controller.actCreateVideoChannel
)
gorboxRoutes.post("/studio/video", requireAuth(), controller.actCreateStudioVideo)
gorboxRoutes.patch(
  "/studio/video/:id",
  requireAuth(),
  controller.actEditStudioVideo
)
gorboxRoutes.delete(
  "/studio/video/:id",
  requireAuth(),
  controller.actDeleteStudioVideo
)
gorboxRoutes.post(
  "/studio/video/:id/asset",
  requireAuth(),
  controller.actAttachStudioVideo
)
gorboxRoutes.post(
  "/studio/video/:id/hls",
  requireAuth(),
  controller.actAttachStudioHls
)
gorboxRoutes.post(
  "/studio/video/:id/refresh",
  requireAuth(),
  controller.actRefreshStudioVideo
)
gorboxRoutes.post(
  "/studio/video/:id/retry",
  requireAuth(),
  controller.actRetryStudioVideo
)
gorboxRoutes.post(
  "/studio/video/:id/publish",
  requireAuth(),
  controller.actPublishStudioVideo
)
gorboxRoutes.put(
  "/studio/video/:id/caption",
  requireAuth(),
  controller.actSaveVideoCaption
)
gorboxRoutes.get("/me/history", requireAuth(), controller.actListVideoHistory)
gorboxRoutes.delete("/me/history", requireAuth(), controller.actClearVideoHistory)
gorboxRoutes.get("/playlist", requireAuth(), controller.actListVideoPlaylist)
gorboxRoutes.post("/playlist", requireAuth(), controller.actCreateVideoPlaylist)
gorboxRoutes.get(
  "/playlist/:id",
  videoOptionalAuth(),
  controller.actGetVideoPlaylist
)
gorboxRoutes.put("/playlist/:id", requireAuth(), controller.actSetVideoPlaylist)
gorboxRoutes.get("/series", videoOptionalAuth(), controller.actListVideoSeries)
gorboxRoutes.post("/series", requireAuth(), controller.actCreateVideoSeries)
gorboxRoutes.get("/series/:id", videoOptionalAuth(), controller.actGetVideoSeries)
gorboxRoutes.put(
  "/series/:id/episode",
  requireAuth(),
  controller.actSaveVideoEpisode
)
