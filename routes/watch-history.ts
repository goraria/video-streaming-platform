import { Hono } from "hono"
import {
  actCreateWatchHistory,
  actDeleteWatchHistory,
  actGetWatchHistory,
  actListWatchHistory,
  actUpdateWatchHistory,
} from "@/controllers/watch-history"
import { actRecordWatchProgress } from "@/controllers/video-playback"
import { requireAuth } from "@/middlewares/auth"

export const watchHistoryRoutes = new Hono()
watchHistoryRoutes.get("/", requireAuth(), actListWatchHistory)
watchHistoryRoutes.post("/progress/:id", requireAuth(), actRecordWatchProgress)
watchHistoryRoutes.post("/", requireAuth(), actCreateWatchHistory)
watchHistoryRoutes.get("/:userId/:videoId", requireAuth(), actGetWatchHistory)
watchHistoryRoutes.put("/:userId/:videoId", requireAuth(), actUpdateWatchHistory)
watchHistoryRoutes.patch("/:userId/:videoId", requireAuth(), actUpdateWatchHistory)
watchHistoryRoutes.delete(
  "/:userId/:videoId",
  requireAuth(),
  actDeleteWatchHistory
)
