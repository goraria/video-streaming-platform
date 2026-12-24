"use client";

import { toast } from "@gorth-com/primitive/custom/toast";
import { createFetcher } from "@gorth-com/primitive/utils/fetcher";
import { transport } from "@gorth-com/primitive/utils/transport";
import type {
  FetcherMutationDefinition,
  FetcherQueryDefinition,
} from "@gorth-com/primitive/utils/interface";
import { sessionRetry } from "@/lib/auth/client";
import { formatApiPath } from "@/utils/formatter";

export { FetcherError, normalizeFetcherError } from "@gorth-com/primitive/utils/fetcher";

export const {
  fetcher,
  createMutation,
  createQuery,
  useFetcherMutation,
  useFetcherQuery,
} = createFetcher({
  defaults: { credentials: "include" },
  isAuthRequest: ({ url }) => url === "/auth" || url.startsWith("/auth/"),
  withAuthRetry: (request, _getStatus, enabled) =>
    sessionRetry.withAuthRetry(request, { enabled }),
  client: async (options) => {
    const response = await transport({
      ...options,
      url: options.baseURL ? options.url : formatApiPath(String(options.url)),
    });
    if (response.status === 403 && typeof window !== "undefined" &&
        !options.baseURL && String(options.url).startsWith("/external/") &&
        response.headers.get("content-type")?.includes("application/json")) {
      const body = await response.clone().json().catch(() => null);
      if (body?.error === "reauthorization_required") {
        toast.add({
          id: "service-reauthorization",
          title: "Sign in again to use this service",
          description: "Your current session does not include this service. Retry the action after signing in.",
          actionProps: {
            children: "Sign in",
            onClick: async () => {
              const { login } = await import("@/queries/auth");
              await login(window.location.pathname + window.location.search);
            },
          },
        });
      }
    }
    return response;
  },
});

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";

export function defineQuery<Data, Argument>(definition: FetcherQueryDefinition<Data, Argument>) {
  return definition;
}

export function defineMutation<Data, Variables>(definition: FetcherMutationDefinition<Data, Variables>) {
  return definition;
}
