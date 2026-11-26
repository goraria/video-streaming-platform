import { describe, it, expect, vi } from "vitest";
import { parseHlsUrl, probeHls } from "@/utils/hls";
describe("HLS source admission", () => {
  it("accepts exact trusted HTTPS origins, including signed query strings", () => {
    expect(parseHlsUrl("https://cdn.example/movie.m3u8?token=abc", ["https://cdn.example"])).toContain("?token=abc");
  });
  it.each(["http://cdn.example/a.m3u8", "https://cdn.example.evil/a.m3u8", "https://a:b@cdn.example/a.m3u8", "https://cdn.example/a.mp4", "https://cdn.example/a.m3u8#x"])("rejects untrusted or ambiguous URL %s", url => {
    expect(() => parseHlsUrl(url, ["https://cdn.example"])).toThrow();
  });
  it("fails closed without operator origin configuration", () => {
    expect(() => parseHlsUrl("https://cdn.example/a.m3u8", [])).toThrow();
  });
  it("probes a bounded manifest without forwarding credentials or following redirects", async () => {
    const request = vi.fn(async (_url: RequestInfo | URL, _init?: RequestInit) => new Response("#EXTM3U\n#EXTINF:10,\nsegment.ts\n"));
    await probeHls("https://cdn.example/a.m3u8", request);
    expect(request.mock.calls[0]?.[1]).toMatchObject({ redirect:"error", cache:"no-store" });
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
