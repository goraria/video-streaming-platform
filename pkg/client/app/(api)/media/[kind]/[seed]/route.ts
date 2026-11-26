import { createArtworkSvg } from "@/utils/artwork"

interface ArtworkRouteContext {
  params: Promise<{
    kind: string
    seed: string
  }>
}

export async function GET(
  _request: Request,
  context: ArtworkRouteContext
): Promise<Response> {
  const { kind, seed } = await context.params
  const parsedSeed = Number.parseInt(seed.replace(/\.svg$/i, ""), 10)
  const artworkSeed = Number.isFinite(parsedSeed) ? Math.abs(parsedSeed) : 0
  const artwork = createArtworkSvg(artworkSeed, kind === "avatar")

  return new Response(artwork, {
    headers: {
      "Cache-Control": "public, max-age=31536000, immutable",
      "Content-Type": "image/svg+xml; charset=utf-8",
    },
  })
}
