import { z } from "@gorth-com/structure/cores/zod"

export const commentFormSchema = z.object({
  content: z.string().trim().min(1, "Enter a comment.").max(10_000),
})
