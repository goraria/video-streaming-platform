import { beforeEach, expect, it, vi } from "vitest";
const fixture = vi.hoisted(() => ({
  env: {} as Record<string, unknown>, request: vi.fn(),
}));
vi.mock("@/utils/environment", () => fixture.env);
vi.mock("@/utils/fetcher", () => ({ fetcher: fixture.request }));
beforeEach(() => {
  vi.resetModules();
  fixture.request.mockReset();
  Object.assign(fixture.env, {
    oauthMediaAudience: "https://media.example",
    oauthResourceAudience: "https://resource.example",
    oauthNotifyAudience: "https://notify.example",
    oauthDiscoveryAudience: "https://discovery.example",
    oauthAudience: "https://video.example",
    appUrl: "https://video.example",
    databaseUrl: "", pgPoolMax: "5",
    isProduction: true, authUrl: "https://sso.example",
    oauthInsightAudience: "https://insight.example",
    oauthClientId: "confidential-video",
    oauthClientSecret: "private-fixture-secret",
  });
});
it.each([
  ["oauthInsightAudience", "NEXT_OAUTH_INSIGHT_AUDIENCE"],
  ["oauthClientId", "NEXT_OAUTH_CLIENT_ID"],
  ["oauthClientSecret", "NEXT_OAUTH_CLIENT_SECRET"],
])("rejects missing %s before token/upstream requests and logs only variable names", async (field, variable) => {
  fixture.env[field] = "";
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  const { rawVideoPlatform: videoPlatform } = await import("@/services/gorbox-platform");
  await expect(videoPlatform("insightPolicy", "/insight/video/policy", {})).rejects.toMatchObject({status:503,code:"insight_policy_not_configured"});
  expect(fixture.request).not.toHaveBeenCalled();
  expect(log).toHaveBeenCalledWith("[video/platform/config]", {
    domain:"insightPolicy", missingVariables:[variable], invalidVariables:[],
  });
  expect(JSON.stringify(log.mock.calls)).not.toContain("private-fixture-secret");
  expect(JSON.stringify(log.mock.calls)).not.toContain("https://");
  log.mockRestore();
});
it("uses a confidential policy grant and still calls Insight when configured", async () => {
  fixture.request.mockResolvedValueOnce({status:200,data:{access_token:"machine-fixture",token_type:"Bearer",expires_in:120}})
    .mockResolvedValueOnce({status:200,data:{removedResourceIds:[],restrictedSubjects:[]}});
  const { rawVideoPlatform: videoPlatform } = await import("@/services/gorbox-platform");
  await expect(videoPlatform("insightPolicy", "/insight/video/policy", {resourceIds:["fixture"]})).resolves.toEqual({removedResourceIds:[],restrictedSubjects:[]});
  const token = fixture.request.mock.calls[0][0];
  const body = new URLSearchParams(String(token.body));
  expect(body.get("scope")).toBe("video:insight:policy");
  expect(body.get("resource")).toBe("https://insight.example");
  expect(fixture.request.mock.calls[1][0].headers.Authorization).toBe("Bearer machine-fixture");
});

it("reports a rejected machine grant without calling Insight", async () => {
  fixture.request.mockResolvedValueOnce({
    status: 400,
    data: { error: "unauthorized_client" },
  });
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  try {
    const { rawVideoPlatform } = await import("@/services/gorbox-platform");
    await expect(
      rawVideoPlatform("insightPolicy", "/insight/video/policy", {})
    ).rejects.toMatchObject({ status: 503, code: "backend_grant_unavailable" });
    expect(fixture.request).toHaveBeenCalledTimes(1);
    expect(log.mock.calls[0]?.[1]).toContain("unauthorized_client");
  } finally {
    log.mockRestore();
  }
});

it.each([401, 403])("reports Insight rejection %s as a service error", async (status) => {
  fixture.request
    .mockResolvedValueOnce({
      status: 200,
      data: { access_token: "machine-fixture", token_type: "Bearer", expires_in: 120 },
    })
    .mockResolvedValueOnce({ status, data: {} });
  const { rawVideoPlatform } = await import("@/services/gorbox-platform");
  await expect(
    rawVideoPlatform("insightPolicy", "/insight/video/policy", {})
  ).rejects.toMatchObject({ status: 503, code: "insight_policy_access_unavailable" });
});
