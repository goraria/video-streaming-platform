import "server-only";
import { hasExternalOriginByUrlEnabled } from "@/models/external-origin";
import { fetchExternalHttps, parseExternalHttpsUrl } from "@gorth-com/principle/modules/http/external-https";

export async function rawRequireExternalHttpsUrl(value: string | URL) {
  const target = parseExternalHttpsUrl(value);
  if (!(await hasExternalOriginByUrlEnabled(target.origin)))
    throw new Error("external_origin_not_allowed");
  return target;
}

/** GET without application credentials. The registry is checked on every request. */
export async function rawFetchExternalHttps(
  value: string | URL,
  options?: { signal?: AbortSignal; maxBytes?: number },
) {
  const target = await rawRequireExternalHttpsUrl(value);
  return fetchExternalHttps(target, options);
}
