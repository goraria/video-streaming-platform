"use client";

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
  client: (options) =>
    transport({
      ...options,
      url: options.baseURL ? options.url : formatApiPath(String(options.url)),
    }),
});

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD" | "OPTIONS";

export function defineQuery<Data, Argument>(definition: FetcherQueryDefinition<Data, Argument>) {
  return definition;
}

export function defineMutation<Data, Variables>(definition: FetcherMutationDefinition<Data, Variables>) {
  return definition;
}
