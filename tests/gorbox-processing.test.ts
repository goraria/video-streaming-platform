import { beforeEach, expect, it, vi } from "vitest"
import { PgDialect } from "drizzle-orm/pg-core"
import { queryDatabase } from "./drizzle-query-fixture"
const f = vi.hoisted(() => ({
  execute: vi.fn(),
  platform: vi.fn(),
  response: {
    resourceId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    status: "ready",
    duration: 42,
  },
}))
vi.mock("@/database", () => ({
  getDatabase: () => queryDatabase(f.execute),
}))
vi.mock("@/services/gorbox-platform", () => ({ rawVideoPlatform: f.platform }))
import { rawReconcileVideoProcessing } from "@/models/video"
beforeEach(() => {
  vi.clearAllMocks()
  f.response = {
    resourceId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    status: "ready",
    duration: 42,
  }
  f.platform.mockImplementation(async () => f.response)
  f.execute.mockImplementation(async (query) => {
    const q = new PgDialect().sqlToQuery(query)
    if (q.sql.startsWith('select "id", "version", "media_asset_id"'))
      return [
        {
          id: f.response.resourceId,
          version: 3,
          media_asset_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          media_owner_subject: "owner",
        },
      ]
    if (q.sql.startsWith('update "video" set "status"')) return [{ version: 4 }]
    return []
  })
})
it("polls a single processing asset and performs a version-fenced status transition", async () => {
  expect(await rawReconcileVideoProcessing()).toMatchObject({ status: "ready" })
  expect(f.platform).toHaveBeenCalledWith(
    "media",
    "/media/video/inspect",
    expect.objectContaining({ ownerExternalUserId: "owner" })
  )
  const queries = f.execute.mock.calls.map(([q]) =>
    new PgDialect().sqlToQuery(q)
  )
  expect(
    queries.find((q) => q.sql.startsWith('update "video" set "status"'))?.sql
  ).toContain('"video"."status" =')
  expect(queries.some((q) => q.sql.includes("video_delivery_outbox"))).toBe(
    true
  )
})
it("keeps processing during an upstream outage and does not fabricate ready status", async () => {
  f.platform.mockRejectedValue(new Error("unavailable"))
  expect(await rawReconcileVideoProcessing()).toMatchObject({ retry: true })
  expect(
    f.execute.mock.calls
      .map(([q]) => new PgDialect().sqlToQuery(q).sql)
      .some((q) => q.startsWith('update "video" set "status"'))
  ).toBe(false)
})
it("rejects invalid measured duration before a state update", async () => {
  f.response.duration = Infinity
  expect(await rawReconcileVideoProcessing()).toMatchObject({ retry: true })
  expect(
    f.execute.mock.calls
      .map(([q]) => new PgDialect().sqlToQuery(q).sql)
      .some((q) => q.startsWith('update "video" set "status"'))
  ).toBe(false)
})
