import { authorizeProxy } from "@/lib/auth/dal"
import type { NextRequest } from "next/server"

import { serverUrl } from "@/utils/environment"
import { forwardRouteRequest } from "@/services/route"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

interface ProxyContext {
  params: Promise<{ path: string[] }>
}

const requestBodyMethods = new Set(["POST", "PUT", "PATCH", "DELETE"])
const forwardedRequestHeaders = [
  "accept",
  "content-type",
  "if-match",
  "if-none-match",
  "if-modified-since",
  "range",
  "idempotency-key",
  "x-request-id",
  "cf-connecting-ip",
  "x-forwarded-for",
  "x-real-ip",
  "x-vercel-forwarded-for",
] as const

function isPublicResourceRequest(method: string, path: string[]) {
  if (
    method === "POST" &&
    path.length === 3 &&
    path[0] === "video" &&
    path[1] === "view" &&
    Boolean(path[2])
  ) {
    return true
  }

  if (method !== "GET" && method !== "HEAD") return false

  return (
    (path.length === 2 && path[0] === "video" && path[1] === "feed") ||
    (path.length === 3 &&
      path[0] === "video" &&
      path[1] === "view" &&
      Boolean(path[2])) ||
    (path.length === 3 &&
      path[0] === "video" &&
      Boolean(path[1]) &&
      (path[2] === "interaction" || path[2] === "comment")) ||
    (path.length === 3 &&
      path[0] === "channel" &&
      path[1] === "handle" &&
      Boolean(path[2])) ||
    (path.length === 1 && path[0] === "search") ||
    (path.length === 1 && path[0] === "recommendation")
  )
}

function hasValidMutationOrigin(request: NextRequest) {
  const origin = request.headers.get("origin")
  return !origin || origin === request.nextUrl.origin
}

async function proxyResourceRequest(
  request: NextRequest,
  context: ProxyContext
) {
  const { path } = await context.params
  const authorization = await authorizeProxy(request)
  if (
    authorization.response &&
    (!isPublicResourceRequest(request.method, path) ||
      authorization.response.status !== 401)
  )
    return authorization.response
  const accessToken = authorization.token

  if (
    requestBodyMethods.has(request.method) &&
    !hasValidMutationOrigin(request)
  ) {
    return Response.json({ error: "invalid_origin" }, { status: 403 })
  }

  if (!accessToken && !isPublicResourceRequest(request.method, path)) {
    return Response.json({ error: "missing_access_token" }, { status: 401 })
  }

  if (!serverUrl) {
    return Response.json({ error: "missing_app_server_url" }, { status: 500 })
  }

  const endpoint = new URL(
    `/${path.map(encodeURIComponent).join("/")}`,
    serverUrl
  )
  endpoint.search = request.nextUrl.search

  const headers = new Headers()
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`)
  for (const name of forwardedRequestHeaders) {
    const value = request.headers.get(name)
    if (value) headers.set(name, value)
  }

  return forwardRouteRequest({
    url: endpoint,
    method: request.method,
    headers,
    body: requestBodyMethods.has(request.method)
      ? await request.arrayBuffer()
      : undefined,
  })
}

export function GET(request: NextRequest, context: ProxyContext) {
  return proxyResourceRequest(request, context)
}

export function HEAD(request: NextRequest, context: ProxyContext) {
  return proxyResourceRequest(request, context)
}

export function POST(request: NextRequest, context: ProxyContext) {
  return proxyResourceRequest(request, context)
}

export function PUT(request: NextRequest, context: ProxyContext) {
  return proxyResourceRequest(request, context)
}

export function PATCH(request: NextRequest, context: ProxyContext) {
  return proxyResourceRequest(request, context)
}

export function DELETE(request: NextRequest, context: ProxyContext) {
  return proxyResourceRequest(request, context)
}
