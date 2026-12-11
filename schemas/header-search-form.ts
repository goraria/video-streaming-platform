import { z } from "@gorth-com/structure/cores/zod"

export const headerSearchFormSchema = z.object({ query: z.string() })
