function seconds(value: string) {
  const parts = value.split(":")
  if (parts.length < 2 || parts.length > 3) return NaN
  const tail = parts.pop()!
  if (
    !/^\d{2}\.\d{3}$/.test(tail) ||
    Number(tail) >= 60 ||
    parts.some((p) => !/^\d{2,}$/.test(p))
  )
    return NaN
  const minutes = Number(parts.pop())
  if (minutes >= 60) return NaN
  return Number(parts[0] ?? 0) * 3600 + minutes * 60 + Number(tail)
}
export function captionEnd(vtt: string) {
  const blocks = vtt
    .replace(/^\uFEFF/, "")
    .replace(/\r/g, "")
    .split(/\n\s*\n/)
  if (!/^WEBVTT(?:\n|\s|$)/.test(blocks[0] ?? ""))
    throw new Error("invalid_webvtt")
  let end = 0,
    lastStart = -1
  for (const block of blocks.slice(1)) {
    if (!block.trim() || /^(NOTE|STYLE|REGION)(?:\s|$)/.test(block)) continue
    const line = block.split("\n").find((line) => line.includes("-->"))
    if (!line) throw new Error("invalid_caption_cue")
    const match = line.match(/^(\S+)\s+-->\s+(\S+)(?:\s+.*)?$/)
    if (!match) throw new Error("invalid_caption_timing")
    const start = seconds(match[1]!),
      finish = seconds(match[2]!)
    if (
      !Number.isFinite(start) ||
      !Number.isFinite(finish) ||
      start < lastStart ||
      finish <= start ||
      finish > 7200
    )
      throw new Error("invalid_caption_timing")
    lastStart = start
    end = Math.max(end, finish)
  }
  return end
}
