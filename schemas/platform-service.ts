import { z } from "zod"

export const platformServiceIdSchema = z.uuid()

export const platformServiceInputSchema = z.object({
  endpoint: z
    .string()
    .trim()
    .regex(/^[a-z][a-z0-9-]{0,63}$/)
    .refine((value) => value !== "legacy"),
  name: z.string().trim().min(1).max(128),
  resourceIdentifier: z.string().trim().url().max(2048),
  enabled: z.boolean(),
})

export const platformServiceOrderSchema = z
  .object({
    before: z.array(platformServiceIdSchema),
    after: z.array(platformServiceIdSchema),
  })
  .refine(({ before, after }) => {
    const currentIds = new Set(before)
    return (
      before.length === after.length &&
      currentIds.size === before.length &&
      new Set(after).size === after.length &&
      after.every((id) => currentIds.has(id))
    )
  })
