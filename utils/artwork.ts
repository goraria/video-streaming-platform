const artworkPalettes = [
  ["#0f172a", "#7c3aed", "#f43f5e"],
  ["#082f49", "#0284c7", "#22d3ee"],
  ["#052e16", "#16a34a", "#bef264"],
  ["#431407", "#ea580c", "#facc15"],
  ["#312e81", "#6366f1", "#ec4899"],
  ["#3f0d2c", "#be185d", "#fb7185"],
  ["#172554", "#2563eb", "#a5b4fc"],
  ["#1c1917", "#78716c", "#e7e5e4"],
] as const

export function createArtworkSvg(seed: number, square = false): string {
  const palette = artworkPalettes[seed % artworkPalettes.length]
  const [start, middle, end] = palette ?? artworkPalettes[0]
  const width = square ? 96 : 960
  const height = square ? 96 : 540
  const offset = (seed * 37) % width

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}">
    <defs>
      <linearGradient id="background" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${start}"/>
        <stop offset="0.52" stop-color="${middle}"/>
        <stop offset="1" stop-color="${end}"/>
      </linearGradient>
      <filter id="blur"><feGaussianBlur stdDeviation="${square ? 8 : 45}"/></filter>
    </defs>
    <rect width="100%" height="100%" fill="url(#background)"/>
    <circle cx="${width * 0.78}" cy="${height * 0.2}" r="${height * 0.34}" fill="${end}" opacity="0.55" filter="url(#blur)"/>
    <circle cx="${width * 0.2}" cy="${height * 0.86}" r="${height * 0.42}" fill="${middle}" opacity="0.65" filter="url(#blur)"/>
    <path d="M${-width * 0.08 + offset} ${height} L${width * 0.42 + offset} 0 H${width * 0.72 + offset} L${width * 0.22 + offset} ${height}Z" fill="white" opacity="0.12"/>
    <rect x="${width * 0.07}" y="${height * 0.1}" width="${width * 0.86}" height="${height * 0.8}" rx="${square ? 18 : 52}" fill="none" stroke="white" stroke-opacity="0.16" stroke-width="${square ? 2 : 8}"/>
  </svg>`
}

export function createArtworkUrl(seed: number, square = false): string {
  const type = square ? "avatar" : "thumbnail"

  return `/media/${type}/${seed}.svg`
}

export function createArtworkFallbackUrl(value: string, square = false) {
  const seed = Array.from(value).reduce(
    (result, character) => (result * 31 + character.charCodeAt(0)) >>> 0,
    0
  )

  return createArtworkUrl(seed, square)
}

export function resolveArtworkUrl(
  source: string | null | undefined,
  fallbackValue: string
) {
  if (source?.startsWith("/catalog/video/")) return "/internal" + source
  if (!source || source.startsWith("/assets/logo/")) {
    return createArtworkFallbackUrl(fallbackValue)
  }

  try {
    const url = new URL(source)
    return url.hostname === "imgsmd.n123dx.xyz"
      ? `/media/remote?url=${encodeURIComponent(source)}`
      : source
  } catch {
    return source
  }
}
