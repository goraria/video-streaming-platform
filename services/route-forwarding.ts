import { transport } from "@gorth-com/structure/utils/transport";
import { toWebResponse } from "@gorth-com/structure/utils/response";
import { forwardRouteRequest } from "@gorth-com/principle/modules/http/route-forwarding";

export async function rawForwardRouteRequest(options: {
  url: URL;
  method: string;
  headers: Headers;
  body?: ArrayBuffer;
}) {
  const response = await forwardRouteRequest(options, {
    noStore: false,
    transport: (url, init) => transport({ ...init, url: String(url) }),
  });
  return toWebResponse(response);
}
