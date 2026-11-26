import { NextResponse } from "next/server"
import { serverUrl } from "@/utils/environment"
import { fetcher } from "@/utils/fetcher"

export const runtime = "nodejs"

// The Hono server verifies the SSO signature, independently of user cookies.
export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" }
  if (!serverUrl)
    return NextResponse.json(
      { error: "auth_unavailable" },
      { status: 503, headers }
    )
  if (
    !request.headers
      .get("content-type")
      ?.includes("application/x-www-form-urlencoded")
  )
    return new NextResponse(null, { status: 415, headers })
  try {
    const reader = request.body?.getReader()
    if (!reader) return new NextResponse(null, { status: 400, headers })
    const chunks: Uint8Array[] = []
    let size = 0
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > 32_768) {
        await reader.cancel()
        return new NextResponse(null, { status: 413, headers })
      }
      chunks.push(value)
    }
    const upstream = await fetcher({
      url: new URL("/auth/backchannel-logout", serverUrl),
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: Buffer.concat(chunks).toString("utf8"),
      cache: "no-store",
      timeout: 10_000,
      maxRedirects: 0,
      maxBodyLength: 32_768,
      maxContentLength: 32_768,
      validateStatus: () => true,
    })
    return new NextResponse(null, {
      status:
        upstream.status === 200 ? 200 : upstream.status >= 500 ? 503 : 400,
      headers,
    })
  } catch {
    return new NextResponse(null, { status: 503, headers })
  }
}
