import "server-only"
import { commentPageInput } from "@/schemas/gorbox"
import { rawCheckVideoAccess, type VideoActor } from "@/models/index"
import { rawVideoPlatform } from "@/services/gorbox-platform"
export async function rawReadVideoSummary(id: string, actor: VideoActor | null) {
  await rawCheckVideoAccess(id, actor)
  return rawVideoPlatform("resource", "/resource/video/summary", { videoId: id })
}
export async function rawReadVideoComments(
  id: string,
  actor: VideoActor | null,
  raw: unknown
) {
  await rawCheckVideoAccess(id, actor)
  return rawVideoPlatform("resource", "/resource/video/comment", {
    videoId: id,
    ...commentPageInput.parse(raw),
  })
}
