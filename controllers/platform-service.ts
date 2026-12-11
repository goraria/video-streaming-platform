import type { Event } from "@/modules/utils/interface";
import {
  rawCreatePlatformServiceManagement, rawDeletePlatformServiceManagement,
  rawGetPlatformServiceManagement, rawListPlatformServicesManagement, rawReorderPlatformServicesManagement,
  rawUpdatePlatformServiceManagement,
} from "@/models/platform-service";
import {
  platformServiceIdSchema, platformServiceInputSchema, platformServiceOrderSchema,
} from "@/schemas/platform-service";
import { listPlatformResources, platformServiceKey } from "@/services/platform-service";

async function isRegisteredResource({ endpoint, resourceIdentifier }: { endpoint: string; resourceIdentifier: string }) {
  const canonicalKey = platformServiceKey(endpoint);
  return (await listPlatformResources()).some(({ identifier, key }) =>
    identifier === resourceIdentifier && (!canonicalKey || key === canonicalKey),
  );
}

export async function actListPlatformServices(context: Event) {
  return context.json({ data: await rawListPlatformServicesManagement() });
}

export async function actListPlatformResources(context: Event) {
  const resources = await listPlatformResources();
  return context.json({ data: resources.map(({ key, identifier, environment }) => ({ key, identifier, environment })) });
}

export async function actCreatePlatformService(context: Event) {
  const input = platformServiceInputSchema.safeParse(await context.req.json().catch(() => undefined));
  if (!input.success) return context.json({ error: "invalid_platform_service" }, 400);
  if (!(await isRegisteredResource(input.data))) {
    return context.json({ error: "platform_resource_unavailable" }, 400);
  }
  const entry = await rawCreatePlatformServiceManagement(input.data);
  if (!entry) return context.json({ error: "platform_endpoint_already_exists" }, 409);
  return context.json({ data: entry }, 201);
}

export async function actUpdatePlatformService(context: Event) {
  const id = platformServiceIdSchema.safeParse(context.req.param("id"));
  const input = platformServiceInputSchema.safeParse(await context.req.json().catch(() => undefined));
  if (!id.success || !input.success) return context.json({ error: "invalid_platform_service" }, 400);

  const current = await rawGetPlatformServiceManagement(id.data);
  if (!current) return context.json({ error: "platform_service_not_found" }, 404);
  const requiresRegistration = input.data.enabled || input.data.resourceIdentifier !== current.resourceIdentifier;
  if (requiresRegistration && !(await isRegisteredResource(input.data))) {
    return context.json({ error: "platform_resource_unavailable" }, 400);
  }
  try {
    const entry = await rawUpdatePlatformServiceManagement(id.data, input.data);
    if (!entry) return context.json({ error: "platform_service_not_found" }, 404);
    return context.json({ data: entry });
  } catch (error) {
    const cause = error instanceof Error ? (error.cause ?? error) : error;
    if (cause && typeof cause === "object" && "code" in cause && cause.code === "23505") {
      return context.json({ error: "platform_endpoint_already_exists" }, 409);
    }
    throw error;
  }
}

export async function actDeletePlatformService(context: Event) {
  const id = platformServiceIdSchema.safeParse(context.req.param("id"));
  if (!id.success) return context.json({ error: "invalid_platform_service" }, 400);
  if (!(await rawDeletePlatformServiceManagement(id.data))) {
    return context.json({ error: "platform_service_not_found" }, 404);
  }
  return context.json({ data: null });
}

export async function actReorderPlatformServices(context: Event) {
  const order = platformServiceOrderSchema.safeParse(await context.req.json().catch(() => undefined));
  if (!order.success) return context.json({ error: "invalid_platform_service_order" }, 400);
  if (!(await rawReorderPlatformServicesManagement(order.data))) {
    return context.json({ error: "platform_service_order_changed" }, 409);
  }
  return context.json({ data: null });
}
