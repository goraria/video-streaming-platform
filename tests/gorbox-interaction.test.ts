import { beforeEach, expect, it, vi } from "vitest"
const f = vi.hoisted(() => ({ access: vi.fn(), platform: vi.fn() }))
vi.mock("@/models/index", () => ({ rawCheckVideoAccess: f.access }))
vi.mock("@/services/gorbox-platform", () => ({ rawVideoPlatform: f.platform }))
import {
  rawReadVideoComments,
  rawReadVideoSummary,
} from "@/services/gorbox-interaction"
beforeEach(() => {
  vi.clearAllMocks()
  f.access.mockResolvedValue({})
  f.platform.mockResolvedValue({ data: [] })
})
it("gates guest comments on the live source before a direct Resource request", async () => {
  await rawReadVideoComments("id", null, { limit: 10, offset: 0 })
  expect(f.access).toHaveBeenCalledWith("id", null)
  expect(f.platform).toHaveBeenCalledWith(
    "resource",
    "/resource/video/comment",
    { videoId: "id", limit: 10, offset: 0 }
  )
})
it("never forwards a private, draft or removed source denied to the caller", async () => {
  f.access.mockRejectedValue(new Error("denied"))
  await expect(rawReadVideoComments("id", null, {})).rejects.toThrow("denied")
  await expect(rawReadVideoSummary("id", null)).rejects.toThrow("denied")
  expect(f.platform).not.toHaveBeenCalled()
})
it("keeps malformed paging out of the platform service", async () => {
  await expect(
    rawReadVideoComments("id", null, { limit: 999 })
  ).rejects.toBeTruthy()
  expect(f.platform).not.toHaveBeenCalled()
})
