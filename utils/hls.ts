export function parseHlsUrl(raw: string, origins: string[]) {
  const url = new URL(raw);
  if (url.protocol !== "https:" || url.username || url.password || url.hash ||
      !/\.m3u8$/i.test(url.pathname) || !origins.includes(url.origin))
    throw new Error("hls_origin_not_allowed");
  return url.href;
}
export async function probeHls(url: string, request: typeof fetch = fetch) {
  const response = await request(url, { redirect: "error", cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!response.ok || !response.body) throw new Error("hls_source_unavailable");
  const reader = response.body.getReader();
  let size = 0, manifest = "";
  const decoder = new TextDecoder();
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      size += chunk.value.byteLength;
      if (size > 262144) throw new Error("hls_manifest_too_large");
      manifest += decoder.decode(chunk.value, { stream: true });
    }
    manifest += decoder.decode();
  } finally { void reader.cancel().catch(() => {}); reader.releaseLock(); }
  if (!/^\uFEFF?#EXTM3U(?:\r?\n|$)/.test(manifest) ||
      !/#EXT(?:INF:|-X-STREAM-INF:)/.test(manifest))
    throw new Error("invalid_hls_manifest");
}
