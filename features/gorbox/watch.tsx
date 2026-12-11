"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useQuery } from "@gorth-com/primitive/cores/tanstack/query"
import { Button } from "@gorth-com/primitive/custom/button"
import { Card, CardContent } from "@gorth-com/primitive/default/card"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@gorth-com/primitive/default/accordion"
import { LoadingScreen } from "@/features/shared/loading"
import { VideoPlayer } from "@/components/player/view"
import { VideoPlaceHolder } from "@/components/video"
import {
  VideoComments,
  VideoInteractionActions,
} from "@/features/watch/interactions"
import { gorboxRequest } from "@/queries/gorbox"
import { useAuth } from "@/hooks/use-auth"
import { fetcher } from "@/utils/fetcher"
import { createVideoDeliveryRenewal } from "@/queries/gorbox-delivery"
import { createArtworkFallbackUrl } from "@/utils/artwork"
import { useVideoRecommendationsInfiniteQuery } from "@/queries/recommendations"
import {
  formatCompactNumber,
  formatRelativeDate,
  formatVideoDuration,
} from "@/utils/formatter"
interface Detail {
  data: {
    video: {
      id: string
      title: string
      description: string
      duration: number
      thumbnailUrl: string | null
      publishedAt: string | null
      views: number
    }
    channel: {
      id: string
      name: string
      handle: string
      avatarUrl: string | null
    }
    captions: Array<{ language: string; label: string }>
  }
}
interface Playback {
  data: { sessionId: string; url: string; expiresIn: number; position: number }
}
export function GorboxWatch({ id }: { id: string }) {
  const auth = useAuth(),
    actor = auth.account?.id ?? "guest",
    progress = useRef({ sequence: 0, last: 0, busy: false, position: 0 }),
    [failure, setFailure] = useState(false)
  const detail = useQuery({
    queryKey: ["gorbox", actor, "detail", id],
    queryFn: () => gorboxRequest<Detail>("/video/view/" + id),
    enabled: !!id,
    retry: 1,
  })
  const playback = useQuery({
    queryKey: ["gorbox", actor, "playback", id],
    queryFn: () =>
      gorboxRequest<Playback>("/video/" + id + "/playback", "POST"),
    enabled: !!detail.data,
    retry: (failures, error) =>
      failures < 1 && error.message !== "video_not_ready",
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  })
  const d = detail.data?.data,
    s = playback.data?.data
  const recommendations = useVideoRecommendationsInfiniteQuery(d?.video.id)
  const renewal = useMemo(
    () => (s ? createVideoDeliveryRenewal(id, s) : null),
    [id, s]
  )
  const [freshSource, setFreshSource] = useState<{
    sessionId: string
    url: string
  } | null>(null)
  const recovery = useRef<{
    sessionId: string
    position: number
    playing: boolean
    rate: number
  } | null>(null)
  const renewing = useRef(false)
  const wasPlaying = useRef(false)
  useEffect(() => {
    progress.current = {
      sequence: 0,
      last: 0,
      busy: false,
      position: s?.position ?? 0,
    }
    wasPlaying.current = false
    recovery.current = null
  }, [s])
  async function renewSource(media: HTMLVideoElement) {
    if (!s || !renewal || renewing.current) return
    renewing.current = true
    const restore = {
      sessionId: s.sessionId,
      position: media.currentTime,
      playing: wasPlaying.current,
      rate: media.playbackRate,
    }
    try {
      const delivery = await renewal.renew()
      recovery.current = restore
      progress.current.position = restore.position
      setFreshSource({ sessionId: s.sessionId, url: delivery.url })
      setFailure(false)
    } catch {
      setFailure(true)
    } finally {
      renewing.current = false
    }
  }
  const metrics = useRef({
    started: 0,
    startupMs: 0,
    waiting: 0,
    rebufferMs: 0,
    errors: 0,
  })
  useEffect(() => {
    if (!s || !auth.authenticated) return
    metrics.current = {
      started: 0,
      startupMs: 0,
      waiting: 0,
      rebufferMs: 0,
      errors: 0,
    }
    const report = () => {
      const m = metrics.current
      if (!m.started && !m.errors) return
      void fetcher({
        url:
          "/internal/catalog/video/" + id + "/playback/" + s.sessionId + "/qoe",
        method: "POST",
        keepalive: true,
        body: {
          startupMs: Math.min(600000, m.startupMs),
          rebufferMs: Math.min(
            21600000,
            m.rebufferMs + (m.waiting ? performance.now() - m.waiting : 0)
          ),
          errors: Math.min(100, m.errors),
        },
        toast: false,
      }).catch(() => {})
    }
    window.addEventListener("pagehide", report)
    return () => {
      window.removeEventListener("pagehide", report)
      report()
    }
  }, [s, id, auth.authenticated])
  const next = useQuery({
    queryKey: ["gorbox", actor, "next", id],
    queryFn: () =>
      gorboxRequest<{ data: { video_id: string; title: string } | null }>(
        "/video/" + id + "/next"
      ),
    enabled: !!detail.data,
    retry: false,
  })
  async function heartbeat(media: HTMLVideoElement, force = false) {
    const p = progress.current
    p.position = media.currentTime
    if (!s || p.busy || (!force && Date.now() - p.last < 5000)) return
    p.busy = true
    p.last = Date.now()
    try {
      await gorboxRequest("/video/" + id + "/playback/" + s.sessionId, "POST", {
        sequence: p.sequence++,
        position: media.currentTime,
        playing: !media.paused || force,
      })
    } catch {
      setFailure(true)
    } finally {
      p.busy = false
    }
  }
  if (!id) return <p>Select a published video to watch.</p>
  if (
    !detail.isError &&
    !playback.isError &&
    (detail.isPending || playback.isPending)
  )
    return <LoadingScreen />
  const unavailableReason = detail.error?.message ?? playback.error?.message
  if (detail.isError || playback.isError || !d || !s)
    return (
      <div role="alert">
        {unavailableReason === "insight_policy_not_configured" ||
        unavailableReason === "backend_oauth_not_configured"
          ? "Video services are not configured. Please contact the administrator."
          : unavailableReason === "insight_policy_access_unavailable" ||
              unavailableReason === "backend_grant_unavailable"
            ? "Video availability could not be checked right now. Please try again later."
            : detail.error?.message === "video_not_found"
              ? "This video is unavailable or has not been published."
              : unavailableReason === "video_not_ready"
                ? "This video does not have a playable source yet."
                : (unavailableReason ?? "Video unavailable")}{" "}
        <Button
          onClick={() => {
            if (detail.isError || !d) void detail.refetch()
            else void playback.refetch()
          }}
        >
          Retry
        </Button>
      </div>
    )
  return (
    <div className="mx-auto grid w-full max-w-screen-2xl items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(18rem,25%)]">
      <section className="min-w-0 space-y-5" aria-label="Video and comments">
        <VideoPlayer
          key={s.sessionId}
          src={freshSource?.sessionId === s.sessionId ? freshSource.url : s.url}
          title={d.video.title}
          poster={d.video.thumbnailUrl ?? undefined}
          captions={d.captions.map((c) => ({
            ...c,
            url: "/internal/catalog/video/" + id + "/caption/" + c.language,
          }))}
          onLoadedMetadata={(e) => {
            e.currentTarget.currentTime = Math.min(
              progress.current.position || s.position,
              e.currentTarget.duration || Infinity
            )
            const restore = recovery.current
            if (restore?.sessionId === s.sessionId) {
              recovery.current = null
              e.currentTarget.playbackRate = restore.rate
              if (restore.playing)
                void e.currentTarget.play().catch(() => setFailure(true))
            }
          }}
          onTimeUpdate={(e) => void heartbeat(e.currentTarget)}
          onPlay={() => {
            wasPlaying.current = true
            if (!metrics.current.started)
              metrics.current.started = performance.now()
          }}
          onWaiting={() => {
            if (!metrics.current.waiting)
              metrics.current.waiting = performance.now()
          }}
          onPlaying={() => {
            const m = metrics.current,
              now = performance.now()
            if (m.started && !m.startupMs) m.startupMs = now - m.started
            if (m.waiting) {
              m.rebufferMs += now - m.waiting
              m.waiting = 0
            }
          }}
          onPause={(e) => {
            wasPlaying.current = false
            void heartbeat(e.currentTarget, true)
          }}
          onEnded={(e) => {
            wasPlaying.current = false
            void heartbeat(e.currentTarget, true)
          }}
          onSeeking={(e) => {
            if (renewal?.expired()) void renewSource(e.currentTarget)
          }}
          onError={(e) => {
            metrics.current.errors++
            if (renewal?.expired()) void renewSource(e.currentTarget)
            else setFailure(true)
          }}
        />
        {failure && (
          <p role="status">
            Playback or progress sync needs a retry.{" "}
            <Button
              onClick={() => {
                setFailure(false)
                void playback.refetch()
              }}
            >
              Reload video
            </Button>
          </p>
        )}
        <h1 className="text-2xl font-bold tracking-tight">{d.video.title}</h1>
        <VideoInteractionActions
          videoId={id}
          channel={{
            id: d.channel.id,
            name: d.channel.name,
            handle: d.channel.handle,
            avatar: d.channel.avatarUrl ?? undefined,
          }}
        />
        <Card className="py-0">
          <CardContent>
            <Accordion>
              <AccordionItem value="description">
                <AccordionTrigger>
                  <span className="flex flex-wrap gap-x-3 text-sm">
                    <span>{formatCompactNumber(d.video.views)} views</span>
                    {d.video.publishedAt && (
                      <span suppressHydrationWarning>
                        {formatRelativeDate(d.video.publishedAt)}
                      </span>
                    )}
                    <span>Description</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent className="whitespace-pre-wrap break-words text-muted-foreground">
                  {d.video.description || "No description."}
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>
        <VideoComments videoId={id} />
      </section>
      <aside className="min-w-0 space-y-4" aria-labelledby="watch-up-next">
        <h2 id="watch-up-next" className="font-semibold">
          Up next
        </h2>
        {next.data?.data && (
          <Link
            className="block rounded-lg border p-3 hover:bg-muted"
            href={"/watch?id=" + next.data.data.video_id}
          >
            <span className="block text-xs text-muted-foreground">
              Next episode
            </span>
            {next.data.data.title}
          </Link>
        )}
        {recommendations.data?.pages
          .flatMap((page) => page.data)
          .filter(({ video }) => video.id !== next.data?.data?.video_id)
          .map(({ video, channel }) => (
            <VideoPlaceHolder
              key={video.id}
              layout="side"
              metadataPosition="right"
              showChannelAvatar={false}
              showActions={false}
              thumbnailClassName="w-2/5"
              video={{
                id: video.id,
                title: video.title,
                thumbnail:
                  video.thumbnailUrl ?? createArtworkFallbackUrl(video.id),
                duration: formatVideoDuration(video.duration),
                views: video.views,
                publishedAt: formatRelativeDate(video.publishedAt),
              }}
              channel={{
                id: channel.id,
                handle: channel.handle,
                name: channel.name,
              }}
            />
          ))}
        {recommendations.isError && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => void recommendations.refetch()}
          >
            Retry recommendations
          </Button>
        )}
        {recommendations.isSuccess &&
          recommendations.data.pages[0]?.data.length === 0 &&
          !next.data?.data && (
            <p className="text-sm text-muted-foreground">
              No recommendations available.
            </p>
          )}
      </aside>
    </div>
  )
}
