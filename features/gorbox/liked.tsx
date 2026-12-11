import Link from "next/link"
import { ThumbsUp, Clock, ListVideo } from "@gorth-com/primitive/cores/lucide"
import { Badge } from "@gorth-com/primitive/custom/badge"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"

export function LikedVideos() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-3">
      <aside className="lg:sticky lg:top-20">
        <Card>
          <CardHeader>
            <div className="mb-4 grid aspect-video place-items-center rounded-lg bg-muted">
              <ThumbsUp className="size-10 text-muted-foreground" />
            </div>
            <Badge variant="secondary" className="w-fit">
              Private
            </Badge>
            <CardTitle>
              <h1>Liked videos</h1>
            </CardTitle>
            <CardDescription>Your collection of liked videos.</CardDescription>
          </CardHeader>
          <CardFooter className="flex flex-col items-start gap-2 border-t">
            <span className="font-medium">Library</span>
            <Button
              variant="ghost"
              className="w-full justify-start"
              nativeButton={false}
              render={<Link href="/playlist?list=save" />}
            >
              <Clock /> Watch later
            </Button>
            <Button
              variant="ghost"
              className="w-full justify-start"
              nativeButton={false}
              render={<Link href="/feed/playlists" />}
            >
              <ListVideo /> Playlists
            </Button>
          </CardFooter>
        </Card>
      </aside>
      <section className="lg:col-span-2" aria-label="Liked videos list">
        <Card className="border-dashed">
          <CardContent className="text-sm text-muted-foreground">
            The list of liked videos is currently unavailable.
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
