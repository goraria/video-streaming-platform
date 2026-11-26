import { beforeEach, expect, it, vi } from "vitest"
import type { Response } from "@/lib/http"

const fixture = vi.hoisted(() => ({ user: vi.fn() }))
vi.mock("@/database", () => ({ database: {} }))
vi.mock("@/services/users", () => ({ getUserByExternalId: fixture.user }))
import { resolveActor } from "@/utils/controller"

const response = () =>
  ({
    locals: {
      auth: {
        user: { id: "sso-sub" },
        app: { role: "admin", roles: ["admin"], permissions: ["*"] },
      },
    },
  }) as unknown as Response

beforeEach(() => {
  fixture.user.mockReset()
  fixture.user.mockResolvedValue({
    id: "local-uuid",
    externalUserId: "sso-sub",
    role: "user",
    status: "active",
    bannedAt: null,
    deletedAt: null,
  })
})

it("links by SSO sub but authorizes CRUD using the local UUID and current local role", async () => {
  expect(await resolveActor(response())).toEqual({
    userId: "local-uuid",
    isAdmin: false,
  })
  expect(fixture.user).toHaveBeenCalledWith("sso-sub")
  fixture.user.mockResolvedValue({
    id: "local-uuid",
    role: "admin",
    status: "active",
  })
  expect(await resolveActor(response())).toEqual({
    userId: "local-uuid",
    isAdmin: true,
  })
})

it.each([
  { status: "suspended" },
  { status: "active", bannedAt: new Date() },
  { status: "active", deletedAt: new Date() },
])("rejects a currently disallowed local account (%j)", async (user) => {
  fixture.user.mockResolvedValue({ id: "local-uuid", role: "admin", ...user })
  await expect(resolveActor(response())).rejects.toMatchObject({
    status: 403,
    code: "user_not_active",
  })
})

it("does not authorize a missing local user or an unavailable database", async () => {
  fixture.user.mockResolvedValue(null)
  await expect(resolveActor(response())).rejects.toMatchObject({
    status: 409,
    code: "video_user_not_synced",
  })
  fixture.user.mockRejectedValue(new Error("fixture-db-offline"))
  await expect(resolveActor(response())).rejects.toThrow("fixture-db-offline")
})
