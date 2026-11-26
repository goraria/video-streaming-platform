import { Router } from "@/lib/http"
import {
  createChannelMemberController,
  deleteChannelMemberController,
  getChannelMemberController,
  listChannelMembersController,
  updateChannelMemberController,
} from "@/controllers/channel-members"
import { requireAuth } from "@/middlewares/auth"

export function channelMembersRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listChannelMembersController)
  router.post("/", requireAuth(), createChannelMemberController)
  router.get("/:channelId/:userId", requireAuth(), getChannelMemberController)
  router.put("/:channelId/:userId", requireAuth(), updateChannelMemberController)
  router.patch("/:channelId/:userId", requireAuth(), updateChannelMemberController)
  router.delete("/:channelId/:userId", requireAuth(), deleteChannelMemberController)
  return router
}
