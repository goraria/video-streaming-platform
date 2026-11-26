import { Router } from "@/lib/http"
import {
  createCommentReportController,
  deleteCommentReportController,
  getCommentReportController,
  listCommentReportsController,
  updateCommentReportController,
} from "@/controllers/comment-reports"
import { requireAuth } from "@/middlewares/auth"

export function commentReportsRoutes() {
  const router = Router()
  router.get("/", requireAuth(), listCommentReportsController)
  router.post("/", requireAuth(), createCommentReportController)
  router.get("/:id", requireAuth(), getCommentReportController)
  router.put("/:id", requireAuth(), updateCommentReportController)
  router.patch("/:id", requireAuth(), updateCommentReportController)
  router.delete("/:id", requireAuth(), deleteCommentReportController)
  return router
}
