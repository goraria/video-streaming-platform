import { VideoFeed } from "@/features/feed/videos"
export default function Shorts() {
  return <VideoFeed initialType="short" showFilters={false} />
}
