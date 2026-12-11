import { describe, it, expect, vi } from "vitest";
import { parseHlsUrl, probeHls } from "@/utils/hls";
describe("HLS source admission", () => {
  it("accepts HTTPS playlists, including signed query strings", () => {
    expect(parseHlsUrl("https://cdn.example/movie.m3u8?token=abc")).toContain("?token=abc");
  });
  it.each(["http://cdn.example/a.m3u8", "https://a:b@cdn.example/a.m3u8", "https://cdn.example/a.mp4", "https://cdn.example/a.m3u8#x"])("rejects an invalid HLS URL %s", url => {
    expect(() => parseHlsUrl(url)).toThrow();
  });
  it("passes the playlist size limit to the transport", async () => {
    const request = vi.fn(async (_url: string, _options: { maxBytes: number }) => new Response("#EXTM3U\n#EXTINF:10,\nsegment.ts\n"));
    await probeHls("https://cdn.example/a.m3u8", request);
    expect(request.mock.calls[0]?.[1]).toEqual({ maxBytes: 262144 });
  });
  it("accepts master playlists", async () => {
    await probeHls("https://cdn.example/a.m3u8", async () => new Response("#EXTM3U\n#EXT-X-STREAM-INF:BANDWIDTH=2000000\n720.m3u8\n"));
  });
  it.each(["<html>missing</html>", "#EXTM3U\n"])("rejects invalid manifests", async body => {
    await expect(probeHls("https://cdn.example/a.m3u8", async () => new Response(body))).rejects.toThrow("invalid_hls_manifest");
  });
  it("rejects failed and oversized responses", async () => {
    await expect(probeHls("https://cdn.example/a.m3u8", async () => new Response("",{status:404}))).rejects.toThrow();
    await expect(probeHls("https://cdn.example/a.m3u8", async () => new Response("x".repeat(262145)))).rejects.toThrow("hls_manifest_too_large");
  });
});
