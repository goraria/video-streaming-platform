import { expect, it, vi } from "vitest"
const request = vi.hoisted(() => vi.fn())
vi.mock("@/queries/gorbox", () => ({ gorboxRequest: request }))
import { createVideoDeliveryRenewal } from "@/queries/gorbox-delivery"

it("renews an expired signature through the owning API and coalesces concurrent range failures", async () => {
  let now = 0
  request
    .mockReset()
    .mockResolvedValue({
      data: { url: "https://storage.test/fresh", expiresIn: 120 },
    })
  const r = createVideoDeliveryRenewal(
    "video-id",
    { url: "https://storage.test/old", expiresIn: 120 },
    () => now
  )
  expect(r.expired()).toBe(false)
  now = 111000
  expect(r.expired()).toBe(true)
  const first = r.renew(),
    second = r.renew()
  expect(first).toBe(second)
  await expect(first).resolves.toMatchObject({
    url: "https://storage.test/fresh",
  })
  expect(request).toHaveBeenCalledExactlyOnceWith("/video/video-id/delivery")
  expect(r.expired()).toBe(false)
})

it("allows a retry after access denial without extending the old signature", async () => {
  request
    .mockReset()
    .mockRejectedValueOnce(new Error("video_not_found"))
    .mockResolvedValueOnce({
      data: { url: "https://storage.test/retry", expiresIn: 120 },
    })
  const r = createVideoDeliveryRenewal(
    "video-id",
    { url: "https://storage.test/old", expiresIn: 120 },
    () => 0
  )
  await expect(r.renew()).rejects.toThrow("video_not_found")
  await expect(r.renew()).resolves.toMatchObject({
    url: "https://storage.test/retry",
  })
})
