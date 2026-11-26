import { Router } from "@/lib/http"
import {
  createSeasonController,
  deleteSeasonController,
  getSeasonController,
  listSeasonsController,
  updateSeasonController,
} from "@/controllers/seasons"
import { requireAuth } from "@/middlewares/auth"

export function seasonsRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listSeasonsController)
  router.post("/", requireAuth(), createSeasonController)
  router.get("/:id", requireAuth(), getSeasonController)
  router.put("/:id", requireAuth(), updateSeasonController)
  router.patch("/:id", requireAuth(), updateSeasonController)
  router.delete("/:id", requireAuth(), deleteSeasonController)
  return router
}
