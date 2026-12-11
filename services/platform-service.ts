import "server-only";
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
      clientBindings: entry.clientBindings,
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
  return (await listPlatformResources()).find(({ identifier }) => identifier === entry.resourceIdentifier) ?? null;
}

export async function listOAuthPlatformResources() {
  const configured = await rawListEnabledPlatformServiceIdentifiers();
  if (configured.length === 0) return [];
  const identifiers = new Set(configured.map(({ identifier }) => identifier));
  return [...new Set((await listPlatformRegistrations())
    .filter(({ identifier, clientBindings }) =>
      identifiers.has(identifier) && Object.hasOwn(clientBindings ?? {}, oauthClientId))
    .map(({ identifier }) => identifier))].sort();
}

export async function resolvePlatformOrigin(endpoint: string) {
  const resource = await resolvePlatformResource(endpoint);
  const key = platformServiceKey(endpoint);
  return resource && resource.key === key ? resource.origin : undefined;
}
