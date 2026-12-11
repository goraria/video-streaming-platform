import type { MiddlewareHandler } from "hono";
import { canManageApplication } from "@/utils/admin-access";
import type { Binding } from "@/modules/utils/interface";

export function requireExternalOriginAdmin(): MiddlewareHandler<Binding> {
  return async (context, next) => {
    context.header("Cache-Control", "no-store");
    const auth = context.get("auth");
    if (!auth || auth.verifiedBy !== "better-auth")
      return context.json({ error: "unauthorized" }, 401);
    if (!canManageApplication(auth.localRole)) {
      return context.json({ error: "forbidden" }, 403);
    }
    await next();
  };
}
