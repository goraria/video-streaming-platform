"use client"


import { createMutation, defineMutation } from "@/utils/fetcher"
import type { DemoApiData, DemoApiRequest } from "@/modules/utils/interface"

const demoJsonService = defineMutation<DemoApiData, DemoApiRequest>({
  query: (arg: DemoApiRequest) => ({
    baseURL: null,
    url: "/internal/demo/call",
    method: "POST",
    auth: false,
    credentials: "include",
    query: arg.params,
    body: arg.body ?? arg.data,
    headers: arg.headers,
    timeout: arg.timeout,
  }),
  mutationOptions: {
    retry: false,
  },
})

export const useDemoJsonMutation = createMutation(demoJsonService)
