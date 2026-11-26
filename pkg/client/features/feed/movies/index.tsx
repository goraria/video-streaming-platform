import { VideoFeed } from "@/features/feed/videos"

export default function MoviesFeed() {
  return <VideoFeed initialType="movie" showFilters={false} />
}
