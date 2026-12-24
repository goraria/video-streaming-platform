import "server-only";
import { logAuthFailure } from "@gorth-com/structure/modules/auth/server/diagnostics";
import { HTTPException } from "hono/http-exception";
import { parseDirectoryOrigin } from "@gorth-com/principle/utils/formatter";
import { createSsoDirectoryClient } from "@gorth-com/structure/modules/auth/server/sso-directory";
import { authUrl, oauthClientId, nodeEnv } from "@/utils/environment";
import { rawGetPlatformServiceByEndpoint, rawListEnabledPlatformServiceIdentifiers } from "@/models/platform-service";
import { healthServices } from "@/utils/service-health";

function directory(isProduction: boolean) {
  return createSsoDirectoryClient({
    authUrl,
    isProduction,
    HTTPError: class extends HTTPException {
      constructor({ status, message }: { status: number; message?: string }) {
        super(status === 403 ? 403 : 503, { message });
      }
    },
    parseOrigin: (value, allowLoopback) => parseDirectoryOrigin(value, {
      allowLoopback,
      isLoopback: (url) => ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname),
    }),
  });
}

const production = directory(true);
const local = directory(false);

function readResources(client: ReturnType<typeof directory>) {
  return client.getSsoDirectory().then(({ services, environment }) =>
    Object.entries(services).map(([key, entry]) => ({
      key,
      identifier: entry.audience,
      canAuthorize: userServices.has(key) && entry.clientBindings?.[oauthClientId] === "video",
      origin: entry.origin,
      environment,
    })),
  );
}

async function listPlatformRegistrations() {
  if (nodeEnv === "production") return readResources(production);
  const results = await Promise.allSettled([readResources(production), readResources(local)]);
  if (results.every((result) => result.status === "rejected")) {
    throw new HTTPException(503, { message: "sso_directory_unavailable" });
  }
  return results.flatMap((result) => result.status === "fulfilled" ? result.value : []);
}

export async function listPlatformResources() {
  return (await listPlatformRegistrations()).map(({ key, identifier, origin, environment }) => ({
    key, identifier, origin, environment,
  }));
}

export function platformServiceKey(endpoint: string) {
  const key = endpoint === "notification" ? "notify" : endpoint;
  return healthServices.find((service) => service === key);
}

export async function resolvePlatformResource(endpoint: string) {
  let entry = await rawGetPlatformServiceByEndpoint(endpoint);
  if (!entry && (endpoint === "notification" || endpoint === "notify")) {
    entry = await rawGetPlatformServiceByEndpoint(endpoint === "notification" ? "notify" : "notification");
  }
  if (!entry) return undefined;
  if (!entry.enabled || entry.deletedAt) return null;
  return (await listPlatformRegistrations()).find(({ identifier }) => identifier === entry.resourceIdentifier) ?? null;
}

// Only user-facing integrations belong in the interactive grant. Workers
// obtain their own audience via client_credentials.
const userServices = new Set(["media", "resource"]);

export async function listOAuthPlatformResources(): Promise<string[]> {
  try {
    const configured = await rawListEnabledPlatformServiceIdentifiers();
    if (!configured.length) return [];
    const enabled = new Set(configured.map(({ identifier }) => identifier));
    const resources = (await listPlatformRegistrations())
      .filter(({ identifier, canAuthorize }) => canAuthorize && enabled.has(identifier))
      .map(({ identifier }) => identifier);
    return [...new Set(resources)].sort();
  } catch (error) {
    // Directory or optional platform data must not block app-only sign-in.
    logAuthFailure(error, "sign-in-platform-resources");
    return [];
  }
}

export async function resolvePlatformOrigin(endpoint: string) {
  const resource = await resolvePlatformResource(endpoint);
  const key = platformServiceKey(endpoint);
  return resource && resource.key === key ? resource.origin : undefined;
}
