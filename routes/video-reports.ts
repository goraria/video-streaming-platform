import { Hono } from "hono"
import {
  actCreateVideoReport,
  actDeleteVideoReport,
  actGetVideoReport,
  actListVideoReports,
  actUpdateVideoReport,
} from "@/controllers/video-reports"
import { requireAuth } from "@/middlewares/auth"

export const videoReportsRoutes = new Hono()
videoReportsRoutes.get("/", requireAuth(), actListVideoReports)
videoReportsRoutes.post("/", requireAuth(), actCreateVideoReport)
videoReportsRoutes.get("/:id", requireAuth(), actGetVideoReport)
videoReportsRoutes.put("/:id", requireAuth(), actUpdateVideoReport)
videoReportsRoutes.patch("/:id", requireAuth(), actUpdateVideoReport)
videoReportsRoutes.delete("/:id", requireAuth(), actDeleteVideoReport)
