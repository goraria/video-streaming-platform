import { redirect } from "next/navigation"
import { LikedVideos } from "@/features/gorbox/liked"
import { VideoSaved } from "@/features/gorbox/saved"

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ list?: string }>
}) {
  const { list } = await searchParams
  if (list === "save" || list === "later") return <VideoSaved />
  if (list === "like") return <LikedVideos />
  redirect("/feed/playlists")
}
