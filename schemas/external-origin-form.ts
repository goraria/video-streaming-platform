import { z } from "@gorth-com/structure/cores/zod"

export const externalOriginFormSchema = z.object({
  url: z
    .url({ protocol: /^https$/ })
    .max(2048)
    .refine((value) => {
      try {
        const url = new URL(value)
        return (
          url.pathname === "/" &&
          !url.username &&
          !url.password &&
          !/[?#]/.test(value)
        )
      } catch {
        return false
      }
    }, "Enter an HTTPS origin without credentials, a path, query, or fragment."),
  enabled: z.boolean(),
})
