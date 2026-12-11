"use client";

import { useMutation } from "@gorth-com/primitive/cores/tanstack/query";
import { transport } from "@gorth-com/primitive/utils/transport";
import { readResponseBody } from "@gorth-com/structure/utils/formatter";
import { serviceHealthPath, type HealthService } from "@/utils/service-health";

export function useServiceHealth() {
  return useMutation({
    async mutationFn(service: HealthService) {
      const response = await transport({ url: serviceHealthPath(service), timeout: 15_000 });
      const body = await readResponseBody(response,
        response.headers.get("content-type")?.includes("application/json") ? "json" : "text",
      );
      if (
        body && typeof body === "object" &&
        "source" in body && (body.source === "app" || body.source === "sso") &&
        "status" in body && typeof body.status === "number" &&
        "body" in body
      ) {
        return { status: body.status, source: body.source, body: body.body };
      }
      return { status: response.status, source: null, body };
    },
    retry: false,
  });
}
