import type { Metadata } from "next"

import { VideoFeed } from "@/features/feed/videos"

export const metadata: Metadata = {
  title: "Videos",
  description: "Discover videos from creators across the Gorth ecosystem.",
}

export default function VideosPage() {
  return <VideoFeed initialType="video" showFilters={false} />
}
