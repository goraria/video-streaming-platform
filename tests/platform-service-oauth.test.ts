import { expect, it, vi } from "vitest";
import { listOAuthPlatformResources } from "@/services/platform-service";

const fixtures = vi.hoisted(() => ({ list: vi.fn(), directory: vi.fn() }));
vi.mock("@/models/platform-service", () => ({
  rawListEnabledPlatformServiceIdentifiers: fixtures.list,
  rawGetPlatformServiceByEndpoint: vi.fn(),
}));
vi.mock("@/utils/environment", () => ({
  authUrl: "https://sso.example.test", oauthClientId: "app-test", nodeEnv: "production",
}));
vi.mock("@gorth-com/structure/modules/auth/server/sso-directory", () => ({
  createSsoDirectoryClient: () => ({ getSsoDirectory: fixtures.directory }),
}));

it("excludes worker-only services and other namespaces from the interactive grant", async () => {
  const services = Object.fromEntries(["media", "resource", "discovery", "commerce", "insight"].map((key) => {
    const origin = "https://" + key + ".example.test";
    return [key, { origin, audience: origin, clientBindings: { "app-test": key === "resource" ? "other" : "video" } }];
  }));
  fixtures.list.mockResolvedValue(Object.values(services).map(({ origin }) => ({ identifier: origin })));
  fixtures.directory.mockResolvedValue({ services, environment: "production" });
  await expect(listOAuthPlatformResources()).resolves.toEqual([
    services.media.origin,
  ]);
});

it("keeps sign-in app-only on a platform DB or directory outage", async () => {
  fixtures.list.mockRejectedValueOnce(new Error("unavailable"));
  await expect(listOAuthPlatformResources()).resolves.toEqual([]);
  fixtures.list.mockResolvedValue([{ identifier: "https://media.example.test" }]);
  fixtures.directory.mockRejectedValue(new Error("unavailable"));
  await expect(listOAuthPlatformResources()).resolves.toEqual([]);
});
