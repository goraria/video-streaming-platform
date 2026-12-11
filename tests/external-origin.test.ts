import { EventEmitter } from "node:events";
import { Readable } from "node:stream";
import { beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  allowed: vi.fn(),
  lookup: vi.fn(),
  request: vi.fn(),
}));

vi.mock("@/models/external-origin", () => ({
  hasExternalOriginByUrlEnabled: state.allowed,
}));
vi.mock("node:dns/promises", () => ({ lookup: state.lookup }));
vi.mock("node:https", () => ({ request: state.request }));

import { rawFetchExternalHttps } from "@/services/external-origin";

const source = "https://cdn.example/a.m3u8?key=fixture";

beforeEach(() => {
  vi.resetAllMocks();
  state.allowed.mockResolvedValue(true);
  state.lookup.mockResolvedValue([{ address: "93.184.216.34", family: 4 }]);
});

function mockResponse(status: number, body: string) {
  state.request.mockImplementation((_options, callback) => {
    const req = new EventEmitter();
    return Object.assign(req, {
      end() {
        callback(Object.assign(Readable.from([body]), {
          statusCode: status,
          headers: { "content-type": "text/plain" },
        }));
      },
    });
  });
}

it("requires an enabled exact origin before resolving any address", async () => {
  state.allowed.mockResolvedValue(false);
  await expect(rawFetchExternalHttps(source)).rejects.toThrow("external_origin_not_allowed");
  expect(state.allowed).toHaveBeenCalledWith("https://cdn.example");
  expect(state.lookup).not.toHaveBeenCalled();
});

it("rejects a destination whose DNS response includes a private address", async () => {
  state.lookup.mockResolvedValue([
    { address: "93.184.216.34", family: 4 },
    { address: "127.0.0.1", family: 4 },
  ]);
  await expect(rawFetchExternalHttps(source)).rejects.toThrow("external_network_not_allowed");
  expect(state.request).not.toHaveBeenCalled();
});

it("pins the connection address while preserving the TLS hostname and URL query", async () => {
  mockResponse(200, "playlist");
  const result = await rawFetchExternalHttps(source);
  expect(await result.text()).toBe("playlist");
  expect(state.request.mock.calls[0]?.[0]).toMatchObject({
    hostname: "93.184.216.34",
    servername: "cdn.example",
    rejectUnauthorized: true,
    path: "/a.m3u8?key=fixture",
    headers: { host: "cdn.example", "accept-encoding": "identity" },
  });
});

it("rejects a redirect and does not issue a second request", async () => {
  mockResponse(302, "");
  await expect(rawFetchExternalHttps(source)).rejects.toThrow("external_https_request_failed");
  expect(state.request).toHaveBeenCalledTimes(1);
});

it("rejects a response above the requested size limit", async () => {
  mockResponse(200, "playlist");
  await expect(rawFetchExternalHttps(source, { maxBytes: 2 })).rejects.toThrow("external_response_too_large");
});
