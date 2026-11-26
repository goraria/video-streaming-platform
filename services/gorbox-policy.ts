import "server-only"
import { rawVideoPlatform } from "@/services/gorbox-platform"
export async function rawFilterVideoPolicy<
  T extends { id: unknown; owner_subject?: unknown },
>(rows: T[]) {
  if (!rows.length) return rows
  const policy = await rawVideoPlatform<{
    removedResourceIds: string[]
    restrictedSubjects: string[]
  }>("insightPolicy", "/insight/video/policy", {
    resourceIds: rows.map((v) => String(v.id)),
    subjects: [
      ...new Set(
        rows
          .map((v) => v.owner_subject)
          .filter(Boolean)
          .map(String)
      ),
    ],
  })
  const hidden = new Set(policy.removedResourceIds),
    restricted = new Set(policy.restrictedSubjects)
  return rows.filter(
    (v) => !hidden.has(String(v.id)) && !restricted.has(String(v.owner_subject))
  )
}
