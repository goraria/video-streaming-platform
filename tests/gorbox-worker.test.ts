import { beforeEach, expect, it, vi } from "vitest"
import { PgDialect } from "drizzle-orm/pg-core"
import { queryDatabase } from "./drizzle-query-fixture"
const f = vi.hoisted(() => ({ execute: vi.fn(), platform: vi.fn(), stage: 0 }))
vi.mock("@/database", () => ({
  getDatabase: () => queryDatabase(f.execute),
}))
vi.mock("@/services/gorbox-platform", () => ({ rawVideoPlatform: f.platform }))
import { rawDispatchVideoEvents } from "@/models/video-delivery-outbox"
beforeEach(() => {
  vi.clearAllMocks()
  f.stage = 0
  f.platform.mockResolvedValue({})
  f.execute.mockImplementation(async (query) => {
    const text = new PgDialect().sqlToQuery(query).sql
    if (text.startsWith('with "picked"'))
      return [
        {
          id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          video_id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          checkpoint: f.stage,
          kind: "publish",
          version: 2,
          attempts: 1,
        },
      ]
    if (text.startsWith('select') && text.includes('"channel"."visibility"'))
      return [
        {
          id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          title: "Original",
          visibility: "private",
          status: "ready",
          published_at: new Date().toISOString(),
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          version: 3,
          external_user_id: "owner",
          owner_name: "Creator",
          owner_email: "creator@example.invalid",
        },
      ]
    return []
  })
})
it("atomically leases a single outbox item and acknowledges with fencing", async () => {
  await rawDispatchVideoEvents()
  const queries = f.execute.mock.calls.map(
    ([q]) => new PgDialect().sqlToQuery(q).sql
  )
  expect(
    queries.some((q) => q.includes("for update skip locked") && q.includes("limit"))
  ).toBe(true)
  expect(queries.at(-1)).toContain('"video_delivery_outbox"."lease_id" =')
  expect(f.platform).toHaveBeenCalledWith(
    "insight",
    "/insight/video/event",
    expect.objectContaining({ name: "video.publish" })
  )
})
it("retries a failed destination with bounded backoff and no completed acknowledgement", async () => {
  f.platform.mockRejectedValue(new Error("offline"))
  expect(await rawDispatchVideoEvents()).toMatchObject({ failed: 1, delivered: 0 })
  const last = new PgDialect().sqlToQuery(f.execute.mock.calls.at(-1)![0])
  expect(last.params).toContain("platform_unavailable")
  expect(last.sql).not.toContain('"completed_at" =')
})
it("deletes the search index when current visibility became private after enqueue", async () => {
  f.stage = 1
  await rawDispatchVideoEvents()
  expect(f.platform).toHaveBeenCalledWith("discovery", "/discovery/sync", [
    expect.objectContaining({ operation: "delete", revision: 3 }),
  ])
})
it("uses idempotent generic publication notices without private titles", async () => {
  f.stage = 2
  await rawDispatchVideoEvents()
  expect(f.platform).toHaveBeenCalledWith(
    "notification",
    "/notification/event",
    expect.objectContaining({
      deduplicationKey: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      body: "Open GorBox studio to review the publication.",
    })
  )
  expect(JSON.stringify(f.platform.mock.calls)).not.toContain("Original")
})
