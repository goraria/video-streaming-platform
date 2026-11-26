import { readFileSync } from "node:fs"
import { expect, it } from "vitest"

const read = (path: string) =>
  readFileSync(new URL("../" + path, import.meta.url), "utf8")
it("uses the app caller for namespaced APIs and retains the upstream fetcher", () => {
  expect(read("utils/caller.tsx")).toContain("formatApiPath(url)")
  expect(read("utils/fetcher.ts")).toBe(
    read("pkg/client/utils/fetcher.ts").replaceAll("@gorth/", "@gorth-com/")
  )
})
it("builds with default Turbopack and excludes the archived apps from TypeScript", () => {
  expect(JSON.parse(read("package.json")).scripts.build).toBe("next build")
  expect(JSON.parse(read("tsconfig.json")).exclude).toContain("pkg")
  expect(read("app/(api)/internal/[[...route]]/route.ts")).toContain(
    "@hono/vercel"
  )
})
it("does not rebind local identities by email or allow externalUserId edits", () => {
  const source = read("models/user.ts")
  expect(source).not.toMatch(/\bor\(/)
  expect(source.split("updateFields:")[1]?.split("],")[0]).not.toContain(
    "externalUserId"
  )
})
it("does not enable central logout, password authorities or browser token endpoints", () => {
  expect(read("lib/auth/provider.ts")).toContain("disableProviderLogout: true")
  expect(read("lib/auth/provider.ts")).toContain('prompt: "select_account"')
  expect(read("lib/auth/server/index.ts")).toContain("encryptOAuthTokens: true")
  expect(read("lib/auth/server/index.ts")).toContain(
    "accountLinking: { enabled: false }"
  )
  expect(read("lib/auth/server/index.ts")).toContain('"/get-access-token"')
  expect(read("lib/auth/server/index.ts")).toContain(
    "emailAndPassword: { enabled: false }"
  )
})
