import "server-only"

import { requester } from "@gorth-com/structure/utils/requester"

const malformedImageHosts = new Set(["imgsmd.n123dx.xyz"])

function toArrayBuffer(value: Buffer) {
  return value.buffer.slice(
    value.byteOffset,
    value.byteOffset + value.byteLength
  ) as ArrayBuffer
}

export async function rawGetRouteMalformedRemoteImage(value: string) {
  const url = new URL(value)

  if (url.protocol !== "https:" || !malformedImageHosts.has(url.hostname)) {
    throw new Error("unsupported_image_host")
  }

  const upstream = await requester<ArrayBuffer>({
    url,
    method: "GET",
    responseType: "array-buffer",
    timeout: 15_000,
    maxResponseBytes: 10 * 1024 * 1024,
    redirect: "error",
    headers: { Accept: "image/webp,image/*;q=0.8" },
    cache: "no-cache",
    acceptStatus: (status) => status >= 200 && status < 300,
  })

  const encoded = Buffer.from(upstream.data).toString("utf8")
  const dataUrl = encoded.match(
    /^data:(image\/[a-z0-9.+-]+);base64,([a-z0-9+/=\s]+)$/i
  )

  if (!dataUrl) throw new Error("invalid_encoded_image")

  const body = Buffer.from(dataUrl[2].replace(/\s/g, ""), "base64")
  if (!body.length) throw new Error("empty_encoded_image")

  return new Response(toArrayBuffer(body), {
    headers: {
      "Cache-Control": "public, max-age=86400, stale-while-revalidate=604800",
      "Content-Length": String(body.length),
      "Content-Type": dataUrl[1],
    },
  })
}
