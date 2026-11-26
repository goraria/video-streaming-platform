import { Hono } from "hono"
import {
  actCreateVideoViewEvent,
  actDeleteVideoViewEvent,
  actGetVideoViewEvent,
  actListVideoViewEvents,
  actUpdateVideoViewEvent,
} from "@/controllers/video-view-events"
import { requireAuth } from "@/middlewares/auth"

export const videoViewEventsRoutes = new Hono()
videoViewEventsRoutes.get("/", requireAuth(), actListVideoViewEvents)
videoViewEventsRoutes.post("/", requireAuth(), actCreateVideoViewEvent)
videoViewEventsRoutes.get("/:id", requireAuth(), actGetVideoViewEvent)
videoViewEventsRoutes.put("/:id", requireAuth(), actUpdateVideoViewEvent)
videoViewEventsRoutes.patch("/:id", requireAuth(), actUpdateVideoViewEvent)
videoViewEventsRoutes.delete("/:id", requireAuth(), actDeleteVideoViewEvent)
