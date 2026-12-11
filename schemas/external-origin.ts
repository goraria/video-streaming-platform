import { z } from "@gorth-com/structure/cores/zod";
import { parseExternalHttpsUrl } from "@gorth-com/principle/modules/http/external-https";

export const externalOriginIdSchema = z.string().uuid();

export const externalOriginInputSchema = z.object({
  url: z.string().trim().max(2048).transform((value, context) => {
    try {
      const url = parseExternalHttpsUrl(value);
      if (url.pathname === "/" && !url.search && !url.hash && !/[?#]/.test(value))
        return url.origin;
    } catch {
      // Report the same field error for malformed or disallowed origins.
    }
    context.addIssue({
      code: "custom",
      message: "Enter an HTTPS origin without a path, query, or fragment.",
    });
    return z.NEVER;
  }),
  enabled: z.boolean(),
}).strict();
