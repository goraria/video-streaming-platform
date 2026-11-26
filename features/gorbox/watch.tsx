"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useQuery } from "@gorth-com/primitive/cores/tanstack/query"
import { Button } from "@gorth-com/primitive/custom/button"
import { Spinner } from "@gorth-com/primitive/pattern/spinner"
import { VideoPlayer } from "@/components/player/view"
import {
  VideoComments,
  VideoInteractionActions,
} from "@/features/watch/interactions"
import { gorboxRequest } from "@/queries/gorbox"
import { useAuth } from "@/hooks/use-auth"
import { caller } from "@/utils/caller"
import { createVideoDeliveryRenewal } from "@/queries/gorbox-delivery"
interface Detail {
  data: {
    video: { id: string; title: string; description: string; duration: number }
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
    retry: 1,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnWindowFocus: false,
  })
  const d = detail.data?.data,
    s = playback.data?.data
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
      void caller({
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
    return (
      <div className="flex min-h-96 items-center justify-center">
        <Spinner variant="infinite" size={32} />
      </div>
    )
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
            : (detail.error?.message ??
              playback.error?.message ??
              "Video unavailable")}{" "}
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
    <div className="mx-auto w-full max-w-6xl space-y-5">
      <VideoPlayer
        key={s.sessionId}
        src={freshSource?.sessionId === s.sessionId ? freshSource.url : s.url}
        title={d.video.title}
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
      {next.data?.data && (
        <Link href={"/watch?id=" + next.data.data.video_id}>
          Next episode: {next.data.data.title}
        </Link>
      )}
      <Link href={"/channel/" + d.channel.handle}>{d.channel.name}</Link>
      <p className="whitespace-pre-wrap text-muted-foreground">
        {d.video.description}
      </p>
      <VideoInteractionActions
        videoId={id}
        channel={{
          id: d.channel.id,
          name: d.channel.name,
          handle: d.channel.handle,
          avatar: d.channel.avatarUrl ?? undefined,
        }}
      />
      <VideoComments videoId={id} />
    </div>
  )
}
