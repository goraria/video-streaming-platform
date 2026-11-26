import { getRouteMalformedRemoteImage } from "@/services/route"

export async function GET(request: Request) {
  const source = new URL(request.url).searchParams.get("url")
  if (!source) return new Response(null, { status: 400 })

  try {
    return await getRouteMalformedRemoteImage(source)
  } catch {
    return new Response(null, { status: 502 })
  }
}
