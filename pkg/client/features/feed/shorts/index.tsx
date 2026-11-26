import { VideoPlaceHolder } from "@/components/video"
import { mockShorts } from "@/utils/video-faker"

export default function ShortPage() {
  return (
    <section className="grid w-full flex-1 gap-6 grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
      {mockShorts.map((item) => (
        <VideoPlaceHolder
          key={item.video.id}
          layout="below"
          orientation="vertical"
          size="md"
          badge={item.category}
          video={{
            id: item.video.id,
            title: item.video.title,
            thumbnail: item.video.thumbnail,
            duration: item.video.duration,
            publishedAt: item.video.publishedAt,
            views: 0,
          }}
          channel={item.channel}
        />
      ))}
    </section>
  )
}
