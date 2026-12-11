import {
  rawCreateExternalOriginManagement,
  rawGetExternalOriginManagement,
  rawListExternalOriginsManagement,
  rawUpdateExternalOriginManagement,
} from "@/models/external-origin";
import { externalOriginIdSchema, externalOriginInputSchema } from "@/schemas/external-origin";

import type { Event } from "@/modules/utils/interface";

export async function actListExternalOrigins(context: Event) {
  return context.json({ data: await rawListExternalOriginsManagement() });
}

export async function actGetExternalOrigin(context: Event) {
  const id = externalOriginIdSchema.safeParse(context.req.param("id"));
  if (!id.success) return context.json({ error: "invalid_id" }, 400);
  const entry = await rawGetExternalOriginManagement(id.data);
  if (!entry) return context.json({ error: "external_origin_not_found" }, 404);
  return context.json({ data: entry });
}

export async function actCreateExternalOrigin(context: Event) {
  const input = await readInput(context);
  if (!input.success) return context.json({ error: "invalid_external_origin" }, 400);
  const entry = await rawCreateExternalOriginManagement(input.data);
  if (!entry) return context.json({ error: "external_origin_already_exists" }, 409);
  return context.json({ data: entry }, 201);
}

export async function actUpdateExternalOrigin(context: Event) {
  const id = externalOriginIdSchema.safeParse(context.req.param("id"));
  if (!id.success) return context.json({ error: "invalid_id" }, 400);
  const input = await readInput(context);
  if (!input.success) return context.json({ error: "invalid_external_origin" }, 400);
  try {
    const entry = await rawUpdateExternalOriginManagement(id.data, input.data);
    if (!entry) return context.json({ error: "external_origin_not_found" }, 404);
    return context.json({ data: entry });
  } catch (error) {
    const cause = error instanceof Error ? (error.cause ?? error) : error;
    if (cause && typeof cause === "object" && "code" in cause && cause.code === "23505")
      return context.json({ error: "external_origin_already_exists" }, 409);
    throw error;
  }
}

async function readInput(context: Event) {
  const body = await context.req.json().catch(() => undefined);
  return externalOriginInputSchema.safeParse(body);
}
