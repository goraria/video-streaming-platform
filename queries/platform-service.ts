"use client";

import { createMutation, createQuery } from "@/utils/fetcher";
import type { PlatformResource, PlatformService, PlatformServiceInput, PlatformServiceOrder } from "@/utils/platform-service";

const url = "/internal/admin/platform-service";
export const platformServicesQueryKey = ["admin", "platform-service"];

export const usePlatformServices = createQuery<PlatformService[], boolean>({
  query: { url, cache: "no-store" },
  queryKey: platformServicesQueryKey,
  queryOptions: (enabled) => ({ enabled, retry: false, staleTime: 30_000 }),
});

export const usePlatformResources = createQuery<PlatformResource[], boolean>({
  query: { url: `${url}/resource`, cache: "no-store" },
  queryKey: [...platformServicesQueryKey, "resource"],
  queryOptions: (enabled) => ({ enabled, retry: false }),
});

export const useSavePlatformService = createMutation<PlatformService, { id?: string; input: PlatformServiceInput }>({
  query: ({ id, input }) => ({
    url: id ? `${url}/${encodeURIComponent(id)}` : url,
    method: id ? "PATCH" : "POST",
    body: input,
    toast: { success: id ? "Service updated." : "Service added.", error: (error) => error.message },
  }),
  invalidates: [platformServicesQueryKey],
});

export const useDeletePlatformService = createMutation<null, string>({
  query: (id) => ({
    url: `${url}/${encodeURIComponent(id)}`,
    method: "DELETE",
    toast: { success: "Service deleted.", error: (error) => error.message },
  }),
  invalidates: [platformServicesQueryKey],
});

export const useReorderPlatformServices = createMutation<null, PlatformServiceOrder>({
  query: (body) => ({
    url: `${url}/order`,
    method: "PATCH",
    body,
    toast: { error: (error) => error.message },
  }),
  invalidates: [platformServicesQueryKey],
});
