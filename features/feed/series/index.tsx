import { VideoFeed } from "@/features/feed/videos"

export default function SeriesFeed() {
  return <VideoFeed initialType="episode" showFilters={false} />
}
