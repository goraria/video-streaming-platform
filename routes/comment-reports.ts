import { Hono } from "hono"
import {
  actCreateCommentReport,
  actDeleteCommentReport,
  actGetCommentReport,
  actListCommentReports,
  actUpdateCommentReport,
} from "@/controllers/comment-reports"
import { requireAuth } from "@/middlewares/auth"

export const commentReportsRoutes = new Hono()
commentReportsRoutes.get("/", requireAuth(), actListCommentReports)
commentReportsRoutes.post("/", requireAuth(), actCreateCommentReport)
commentReportsRoutes.get("/:id", requireAuth(), actGetCommentReport)
commentReportsRoutes.put("/:id", requireAuth(), actUpdateCommentReport)
commentReportsRoutes.patch("/:id", requireAuth(), actUpdateCommentReport)
commentReportsRoutes.delete("/:id", requireAuth(), actDeleteCommentReport)
