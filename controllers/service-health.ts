import type { Context } from "hono";
import { serviceHealthPath } from "@/utils/service-health";
import { platformServiceKey, resolvePlatformResource } from "@/services/platform-service";
import { authUrl } from "@/utils/environment";
import { requester } from "@gorth-com/structure/utils/requester";

export async function actCheckServiceHealth(context: Context) {
  const endpoint = context.req.param("endpoint");
  if (!endpoint || !/^[a-z][a-z0-9-]{0,63}$/.test(endpoint)) return context.notFound();
  const service = platformServiceKey(endpoint);
  let resource = await resolvePlatformResource(endpoint);
  if (resource === undefined && endpoint === "notify") {
    resource = await resolvePlatformResource("notification");
  }
  if (resource === null || (!resource && !service)) return context.notFound();
  if (service && resource && resource.key !== service) return context.notFound();
  const upstream = resource?.origin;
  const source = upstream ? "app" : "sso";
  const headers = {
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
  };
  const path = upstream
    ? "/health"
    : service && authUrl ? serviceHealthPath(service) : undefined;
  if (!path) {
    return context.json({
      source, status: 503, body: { error: "service_health_not_configured" },
    }, 503, headers);
  }

  try {
    const { status, data } = await requester({
      url: new URL(path, upstream ?? authUrl),
      method: "GET",
      timeout: upstream ? 5_000 : 12_000,
      signal: context.req.raw.signal,
      redirect: "manual",
      maxResponseBytes: 64 * 1024,
      acceptStatus: () => true,
    });
    const noBody = [204, 205, 304].includes(status);
    const body = noBody ? null : data instanceof Blob ? await data.text() : data;
    return Response.json({ source, status, body }, {
      status: noBody ? 200 : status,
      headers,
    });
  } catch {
    return context.json({
      source, status: 502, body: { error: "service_health_unreachable" },
    }, 502, headers);
  }
}
