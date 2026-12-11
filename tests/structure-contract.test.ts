import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import {
  AuthError,
  createIdentityCache,
  createOAuthIdentityValidator,
} from "@gorth-com/structure/modules/auth/server"

const read = (path: string) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8")
const manifest = JSON.parse(read("package.json"))

it("limits the fullstack workspace to the app root, not the archived pkg", () => {
  expect(manifest.packageManager).toMatch(/^bun@/)
  expect(JSON.parse(read("tsconfig.json")).exclude).toContain("pkg")
})

it("keeps Better Auth app-owned and uses public Structure infrastructure exports", () => {
  expect(manifest.dependencies["better-auth"]).toBeTruthy()
  expect(manifest.dependencies["@gorth-com/structure"]).toBeTruthy()
  for (const dependency of [
    "axios",
    "zod",
    "jose",
    "pg",
    "uuid",
    "ably",
    "@supabase/supabase-js",
    "@supabase/ssr",
    "vaul",
  ]) {
    expect(manifest.dependencies[dependency], dependency).toBeUndefined()
  }
  expect(createIdentityCache).toBeTypeOf("function")
  expect(createOAuthIdentityValidator).toBeTypeOf("function")
  expect(new AuthError("rejected").code).toBe("rejected")
})

it("delegates identity cache and OAuth validation without wrapping the SDK exports", () => {
  expect(read("services/sso-userinfo.ts")).toContain("@gorth-com/structure/modules/auth/server/sso-userinfo");
  expect(read("lib/auth/server/index.ts")).toContain("@gorth-com/structure/modules/auth/server/gorth-provider");
})
