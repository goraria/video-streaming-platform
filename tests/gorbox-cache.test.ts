import { expect, it, vi } from "vitest"
const f = vi.hoisted(() => ({ id: "account-A" }))
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ account: { id: f.id } }),
}))
vi.mock("@/utils/caller", () => ({
  defineQuery: (config: unknown) => config,
  defineMutation: (config: unknown) => config,
  createMutationService: () => () => null,
  createQueryService:
    (config: { queryKey: (input: unknown) => unknown }) =>
    (input: unknown) => ({ queryKey: config.queryKey(input) }),
}))
import {
  useVideoCommentsQuery,
  useMyVideoInteractionStateQuery,
  useVideoInteractionSummaryQuery,
} from "@/queries/resource-interactions"
it("isolates cached comments, private summaries and personal reactions when switching accounts", () => {
  f.id = "account-A"
  const first = [
    useVideoCommentsQuery("video"),
    useVideoInteractionSummaryQuery("video"),
    useMyVideoInteractionStateQuery({
      resourceId: "video",
      resourceType: "video",
      enabled: true,
    }),
  ]
  f.id = "account-B"
  const second = [
    useVideoCommentsQuery("video"),
    useVideoInteractionSummaryQuery("video"),
    useMyVideoInteractionStateQuery({
      resourceId: "video",
      resourceType: "video",
      enabled: true,
    }),
  ]
  for (let i = 0; i < first.length; i++) expect(first[i]).not.toEqual(second[i])
})
