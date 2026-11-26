import { Hono } from "hono"
import {
  actCreateVideoDailyStat,
  actDeleteVideoDailyStat,
  actGetVideoDailyStat,
  actListVideoDailyStats,
  actUpdateVideoDailyStat,
} from "@/controllers/video-daily-stats"
import { requireAuth } from "@/middlewares/auth"

export const videoDailyStatsRoutes = new Hono()
videoDailyStatsRoutes.get("/", requireAuth(), actListVideoDailyStats)
videoDailyStatsRoutes.post("/", requireAuth(), actCreateVideoDailyStat)
videoDailyStatsRoutes.get("/:videoId/:date", requireAuth(), actGetVideoDailyStat)
videoDailyStatsRoutes.put(
  "/:videoId/:date",
  requireAuth(),
  actUpdateVideoDailyStat
)
videoDailyStatsRoutes.patch(
  "/:videoId/:date",
  requireAuth(),
  actUpdateVideoDailyStat
)
videoDailyStatsRoutes.delete(
  "/:videoId/:date",
  requireAuth(),
  actDeleteVideoDailyStat
)
