import { Router } from "@/lib/http"
import {
  createChannelController,
  deleteChannelController,
  getChannelController,
  getMyChannelController,
  getPublicChannelByHandleController,
  listChannelsController,
  updateChannelController,
} from "@/controllers/channels"
import { requireAuth } from "@/middlewares/auth"

export function channelsRoutes() {
  const router = Router()
  router.get("/handle/:handle", getPublicChannelByHandleController)
  router.get("/me", requireAuth(), getMyChannelController)
  router.get("/", requireAuth(), listChannelsController)
  router.post("/", requireAuth(), createChannelController)
  router.get("/:id", requireAuth(), getChannelController)
  router.put("/:id", requireAuth(), updateChannelController)
  router.patch("/:id", requireAuth(), updateChannelController)
  router.delete("/:id", requireAuth(), deleteChannelController)
  return router
}
