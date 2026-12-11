import { notFound } from "next/navigation"
import Link from "next/link"
import { Sparkles } from "@gorth-com/primitive/cores/lucide"
import { Badge } from "@gorth-com/primitive/custom/badge"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"
import { VideoFeed } from "@/features/feed/videos"
import { exploreCategoryDetails as categories } from "@/utils/renderer"


export default async function Page({
  params,
}: {
  params: Promise<{ category: string }>
}) {
  const { category } = await params
  const selected = categories.find(({ slug }) => slug === category)
  if (!selected) notFound()
  const Icon = selected.icon
  return (
    <section className="flex flex-col gap-6">
      <Card>
        <CardHeader className="flex flex-wrap items-center gap-4">
          <Badge variant="secondary" className="size-12">
            <Icon aria-hidden="true" />
          </Badge>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <CardTitle>
              <h1 className="text-3xl font-semibold">{selected.name}</h1>
            </CardTitle>
            <CardDescription>{selected.description}</CardDescription>
          </div>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href="/explore" />}
          >
            <Sparkles data-icon="inline-start" /> Explore all
          </Button>
        </CardHeader>
      </Card>
      <nav aria-label="Explore categories" className="flex flex-wrap gap-2">
        {categories.map((item) => (
          <Button
            key={item.slug}
            variant={item.slug === category ? "default" : "outline"}
            size="sm"
            nativeButton={false}
            render={
              <Link
                href={`/explore/${item.slug}`}
                aria-current={item.slug === category ? "page" : undefined}
              />
            }
          >
            <item.icon data-icon="inline-start" /> {item.name}
          </Button>
        ))}
      </nav>
      <VideoFeed category={category} showFilters={false} featured />
    </section>
  )
}
