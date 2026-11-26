import { afterEach, expect, it, vi } from "vitest"
import { NextRequest } from "next/server"

vi.mock("@/utils/environment", () => ({
  sessionAppCookie: "gorth.session_app",
}))
vi.mock("@/utils/constant", () => ({
  publicPrefixes: ["/feed/video", "/video", "/search"],
}))
import { proxy } from "../../client/proxy"

afterEach(() => vi.restoreAllMocks())

it.each(["", "legacy-cookie-token", "a".repeat(43)])(
  "keeps public home and OAuth pages public without self-fetch (%s)",
  (cookie) => {
    const fetch = vi.spyOn(globalThis, "fetch")
    for (const path of [
      "/",
      "/feed/video",
      "/auth/start",
      "/auth/exchange",
      "/.well-known/oauth-protected-resource",
    ])
      expect(
        proxy(
          new NextRequest("https://video.example.test" + path, {
            headers: {
              Accept: "text/html",
              Cookie: "gorth.session_app=" + cookie,
            },
          })
        ).headers.get("x-middleware-next")
      ).toBe("1")
    expect(fetch).not.toHaveBeenCalled()
  }
)

it("rejects malformed app cookies on protected navigation but never treats shape as authorization", () => {
  const fetch = vi.spyOn(globalThis, "fetch")
  const page = (cookie: string) =>
    new NextRequest("https://video.example.test/setting", {
      headers: { RSC: "1", Cookie: "gorth.session_app=" + cookie },
    })
  expect(proxy(page("legacy")).headers.get("Location")).toBe(
    "https://video.example.test/"
  )
  expect(proxy(page("a".repeat(43))).headers.get("x-middleware-next")).toBe("1")
  // API/DAL guards, not Proxy, authorize data requests.
  expect(
    proxy(new NextRequest("https://video.example.test/user")).headers.get(
      "x-middleware-next"
    )
  ).toBe("1")
  expect(fetch).not.toHaveBeenCalled()
})
