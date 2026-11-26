import { expect, it } from "vitest"
import { formatVideoValue, formatVideoTimestamp } from "@/utils/video-formatter"
it("normalizes PostgreSQL timestamps in UTC without changing titles or chapter content", () => {
  expect(formatVideoTimestamp("2026-10-29 10:00:00")).toBe(
    "2026-10-29T10:00:00.000Z"
  )
  expect(formatVideoTimestamp("2026-10-29 10:00:00+00")).toBe(
    "2026-10-29T10:00:00.000Z"
  )
  expect(
    formatVideoValue({
      published_at: "2026-10-29 10:00:00",
      title: "2026-10-29 10:00:00",
    })
  ).toEqual({
    published_at: "2026-10-29T10:00:00.000Z",
    title: "2026-10-29 10:00:00",
  })
})
