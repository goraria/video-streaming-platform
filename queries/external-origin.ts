"use client";

import { useMutation, useQuery, useQueryClient } from "@gorth-com/primitive/cores/tanstack/query";
import { fetcher } from "@/utils/fetcher";
import type { ExternalOrigin, ExternalOriginInput } from "@/modules/utils/interface";

const endpoint = "/internal/admin/external-origin";
const queryKey = ["admin", "external-origin"];

export function useExternalOrigins() {
  return useQuery({
    queryKey,
    queryFn: () => fetcher<ExternalOrigin[]>({ url: endpoint, cache: "no-store" }),
    retry: false,
  });
}

export function useExternalOrigin(id: string) {
  return useQuery({
    queryKey: [...queryKey, id],
    queryFn: () => fetcher<ExternalOrigin>({ url: `${endpoint}/${encodeURIComponent(id)}`, cache: "no-store" }),
    retry: false,
  });
}

export function useSaveExternalOrigin(id?: string) {
  const cache = useQueryClient();
  return useMutation({
    mutationFn: (body: ExternalOriginInput) =>
      fetcher<ExternalOrigin, ExternalOriginInput>({
        url: id ? `${endpoint}/${encodeURIComponent(id)}` : endpoint,
        method: id ? "PATCH" : "POST",
        body,
        toast: {
          success: id ? "Origin updated." : "Origin added.",
          error: (error) => error.message,
        },
      }),
    onSuccess: () => cache.invalidateQueries({ queryKey }),
  });
}
