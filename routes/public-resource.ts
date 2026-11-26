import { Hono } from "hono"
import { videoOptionalAuth } from "@/middlewares"
import { actReadVideoComments, actReadVideoSummary } from "@/controllers/gorbox"
/** Same-origin Next BFF. Source visibility is checked locally; Resource owns every interaction record. */
export const publicVideoResourceRoutes = new Hono()
publicVideoResourceRoutes.get(
  "/:id/summary",
  videoOptionalAuth(),
  actReadVideoSummary
)
publicVideoResourceRoutes.get(
  "/:id/comment",
  videoOptionalAuth(),
  actReadVideoComments
)
