import { Router } from "@/lib/http"
import { searchController } from "@/controllers/search"

export function searchRoutes() {
  const router = Router()
  router.get("/", searchController)
  return router
}
