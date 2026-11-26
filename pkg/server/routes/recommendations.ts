import { Router } from "@/lib/http"

import { listVideoRecommendationsController } from "@/controllers/recommendations"

export function recommendationsRoutes() {
  const router = Router()
  router.get("/", listVideoRecommendationsController)
  return router
}
