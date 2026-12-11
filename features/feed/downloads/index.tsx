import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"
import { FeedStatistic } from "@/components/statistic"

export default function Downloads() {
  return (
    <section className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">Downloads</h1>
        <p className="text-sm text-muted-foreground">
          Manage videos saved for offline viewing.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        <FeedStatistic title="Downloaded videos" description="0" icon={Video} />
        <FeedStatistic
          title="Storage used"
          description="0 B"
          icon={HardDrive}
        />
        <FeedStatistic
          title="Offline viewing"
          description="Unavailable on web"
          icon={Download}
        />
      </div>
      <Card>
        <CardHeader>
          <CardTitle>Download storage</CardTitle>
          <CardDescription>
            Offline downloads are not available in this web release.
          </CardDescription>
        </CardHeader>
      </Card>
      <Card className="border-dashed">
        <CardContent className="flex flex-col items-center gap-3 py-8 text-sm text-muted-foreground">
          <Download className="size-8" aria-hidden="true" />
          No downloaded videos.
        </CardContent>
      </Card>
    </section>
  )
}
import { Download, HardDrive, Video } from "@gorth-com/primitive/cores/lucide"
