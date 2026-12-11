import "server-only";
import { and, asc, eq, isNull, isNotNull } from "drizzle-orm";
import { getDatabase } from "@/database";
import { externalOriginTable } from "@/database/schema";

export async function hasExternalOriginByUrlEnabled(origin: string) {
  const [entry] = await getDatabase()
    .select({ id: externalOriginTable.id })
    .from(externalOriginTable)
    .where(
      and(
        eq(externalOriginTable.url, origin),
        eq(externalOriginTable.enabled, true),
        isNull(externalOriginTable.deletedAt),
      ),
    )
    .limit(1);
  return !!entry;
}

export function rawListExternalOriginsManagement() {
  return getDatabase()
    .select()
    .from(externalOriginTable)
    .where(isNull(externalOriginTable.deletedAt))
    .orderBy(asc(externalOriginTable.url));
}

export async function rawGetExternalOriginManagement(id: string) {
  const [entry] = await getDatabase()
    .select()
    .from(externalOriginTable)
    .where(and(eq(externalOriginTable.id, id), isNull(externalOriginTable.deletedAt)));
  return entry;
}

export async function rawCreateExternalOriginManagement(input: { url: string; enabled: boolean }) {
  const [entry] = await getDatabase()
    .insert(externalOriginTable)
    .values(input)
    .onConflictDoUpdate({
      target: externalOriginTable.url,
      set: { enabled: input.enabled, deletedAt: null, updatedAt: new Date() },
      setWhere: isNotNull(externalOriginTable.deletedAt),
    })
    .returning();
  return entry;
}

export async function rawUpdateExternalOriginManagement(id: string, input: { url: string; enabled: boolean }) {
  const [entry] = await getDatabase()
    .update(externalOriginTable)
    .set({ ...input, updatedAt: new Date() })
    .where(and(eq(externalOriginTable.id, id), isNull(externalOriginTable.deletedAt)))
    .returning();
  return entry;
}
