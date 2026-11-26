"use client"

import "@videojs/react/video/skin.css"

import type { ReactEventHandler, ReactNode } from "react"
import { useEffect, useMemo, useState } from "react"
import {
  BufferingIndicator,
  Container,
  Controls,
  FullscreenButton,
  Gesture,
  Hotkey,
  MuteButton,
  PiPButton,
  PlayButton,
  Poster,
  SeekIndicator,
  SeekButton,
  StatusAnnouncer,
  StatusIndicator,
  Time,
  TimeSlider,
  VolumeSlider,
  usePlaybackRateOptions,
  useQualityOptions,
} from "@videojs/react"
import { MuxData } from "@videojs/react/extensions/mux-data"
import { HlsJsVideo } from "@videojs/react/media/hlsjs-video"
import { MuxVideo } from "@videojs/react/media/mux-video"
import {
  usePlayer,
  VideoPlayer as VideoJsPlayer,
} from "@videojs/react/video"
import { Button } from "@gorth/primitive/custom/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@gorth/primitive/custom/dropdown"
import {
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Maximize,
  Minimize,
  Pause,
  PictureInPicture,
  Play,
  RotateCcw,
  RotateCw,
  Settings,
  Minus,
  Volume,
  Volume1,
  Volume2,
  VolumeX,
} from "@gorth/primitive/cores/lucide"
import { cn } from "@gorth/primitive/cores/cn"

import {
  createArtworkFallbackUrl,
  resolveArtworkUrl,
} from "@/utils/artwork"

export interface VideoPlayerProps {
  playbackId?: string | null
  src?: string
  poster?: string
  title?: string
  viewerUserId?: string
  autoPlay?: boolean
  onPlay?: ReactEventHandler<HTMLVideoElement>
  onPause?: ReactEventHandler<HTMLVideoElement>
  onTimeUpdate?: ReactEventHandler<HTMLVideoElement>
  onEnded?: ReactEventHandler<HTMLVideoElement>
  className?: string
}

const controlButtonClassName =
  "size-9 shrink-0 text-white hover:bg-white/15 hover:text-white"

interface PlayerFullscreenState {
  fullscreen: boolean
}

type SettingsPanel = "main" | "playback" | "quality"

function PlayerViewport({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  const fullscreen =
    usePlayer((state) => (state as PlayerFullscreenState).fullscreen) ?? false

  return (
    <Container
      className={cn(
        "relative size-full overflow-hidden bg-black [&>video]:size-full [&>video]:object-contain",
        !fullscreen && "aspect-video rounded-xl",
        className,
        fullscreen &&
        "h-screen w-screen rounded-none border-0 outline-none ring-0 shadow-none"
      )}
    >
      {children}
    </Container>
  )
}

function SettingsMenu() {
  const playbackRate = usePlaybackRateOptions()
  const quality = useQualityOptions()
  const [panel, setPanel] = useState<SettingsPanel>("main")
  const playbackAvailable =
    playbackRate?.state.availability === "available" && !playbackRate.disabled
  const qualityAvailable =
    quality?.state.availability === "available" && !quality.disabled

  return (
    <DropdownMenu
      onOpenChange={(open) => {
        if (!open) setPanel("main")
      }}
    >
      <DropdownMenuTrigger
        render={
          <Button
            className={controlButtonClassName}
            size="icon"
            variant="ghost"
          />
        }
      >
        <Settings className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        side="top"
        sideOffset={8}
        className="min-w-52 rounded-lg"
      >
        {panel === "main" ? (
          <div className="grid gap-1">
            <Button
              className="w-full justify-between"
              disabled={!playbackAvailable}
              type="button"
              variant="ghost"
              onClick={() => setPanel("playback")}
            >
              <span>Playback speed</span>
              <span className="flex items-center gap-2">
                {playbackRate?.selectedLabel ?? "Unavailable"}
                <ChevronRight className="size-4" />
              </span>
            </Button>
            <Button
              className="w-full justify-between"
              disabled={!qualityAvailable}
              type="button"
              variant="ghost"
              onClick={() => setPanel("quality")}
            >
              <span>Quality</span>
              <span className="flex items-center gap-2">
                {quality?.selectedLabel ?? "Unavailable"}
                <ChevronRight className="size-4" />
              </span>
            </Button>
          </div>
        ) : (
          <div className="grid">
            <Button
              className="w-full justify-between"
              type="button"
              variant="ghost"
              onClick={() => setPanel("main")}
            >
              <span className="flex items-center gap-2 font-medium">
                <ChevronLeft className="size-4" />
                {panel === "playback" ? "Playback speed" : "Quality"}
              </span>
            </Button>
            <DropdownMenuSeparator />
            {panel === "playback" && playbackRate ? (
              <DropdownMenuRadioGroup
                className="grid gap-1"
                value={playbackRate.value}
                onValueChange={playbackRate.setValue}
              >
                {playbackRate.options.map((option) => (
                  <DropdownMenuRadioItem
                    key={option.value}
                    value={option.value}
                    disabled={option.disabled}
                    nativeButton
                    render={<Button variant="ghost" />}
                  >
                    {option.label}
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            ) : null}
            {panel === "quality" && quality ? (
              <DropdownMenuRadioGroup
                className="grid gap-1"
                value={quality.value}
                onValueChange={quality.setValue}
              >
                {quality.options.map((option) => (
                  <DropdownMenuRadioItem
                    key={option.value}
                    value={option.value}
                    disabled={option.disabled}
                    nativeButton
                    render={<Button variant="ghost" />}
                  >
                    <span>
                      {option.label}
                      {option.tier ? <sup>{option.tier}</sup> : null}
                    </span>
                  </DropdownMenuRadioItem>
                ))}
              </DropdownMenuRadioGroup>
            ) : null}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function PlayerTimer() {
  return (
    <Time.Group className="flex h-9 shrink-0 items-center gap-1 rounded-md px-2.5 text-xs text-white tabular-nums hover:bg-white/15">
      <Time.Value
        className="cursor-pointer rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-white"
        type="current"
        toggle
      />
      <Time.Separator>
        <Minus className="size-3 rotate-90" />
      </Time.Separator>
      <Time.Value type="duration" />
    </Time.Group>
  )
}

function PlayerVolumeSlider() {
  return (
    <VolumeSlider.Root
      aria-label="Volume"
      className="group/volume-slider relative flex h-9 w-24 cursor-pointer touch-none items-center outline-none focus-visible:ring-2 focus-visible:ring-white"
      step={5}
      thumbAlignment="edge"
    >
      <VolumeSlider.Track className="relative h-1 w-full overflow-hidden rounded-full bg-white/30 transition-[height] duration-150 data-[interactive]:h-1.5">
        <VolumeSlider.Fill className="absolute inset-y-0 left-0 w-(--media-slider-fill) rounded-full bg-white" />
      </VolumeSlider.Track>
      <VolumeSlider.Thumb className="absolute left-(--media-slider-fill) size-3 -translate-x-1/2 rounded-full bg-white shadow-sm transition-transform duration-150 data-[dragging]:scale-110" />
    </VolumeSlider.Root>
  )
}

function PlayerVolumeIcon({
  level,
}: {
  level: "off" | "low" | "medium" | "high"
}) {
  if (level === "off") return <VolumeX className="size-4" />
  if (level === "low") return <Volume className="size-4" />
  if (level === "medium") return <Volume1 className="size-4" />

  return <Volume2 className="size-4" />
}

function PlayerTimelineSlider() {
  return (
    <TimeSlider.Root
      className="group/timeline relative flex h-7 min-w-12 flex-1 cursor-pointer touch-none items-center outline-none focus-visible:ring-2 focus-visible:ring-white"
      changeThrottle={50}
      largeStep={30}
      step={10}
      thumbAlignment="edge"
    >
      <TimeSlider.Track className="relative h-1 w-full overflow-hidden rounded-full bg-white/30 transition-[height] duration-150 data-[interactive]:h-1.5">
        <TimeSlider.Buffer className="absolute inset-y-0 left-0 w-(--media-slider-buffer) rounded-full bg-white/45" />
        <TimeSlider.Fill className="absolute inset-y-0 left-0 w-(--media-slider-fill) rounded-full bg-white data-[dragging]:w-(--media-slider-pointer)" />
      </TimeSlider.Track>
      <TimeSlider.Thumb className="absolute left-(--media-slider-fill) size-3 -translate-x-1/2 scale-0 rounded-full bg-white shadow-sm transition-transform duration-150 data-[dragging]:left-(--media-slider-pointer) data-[dragging]:scale-110 data-[interactive]:scale-100" />
      <TimeSlider.Preview className="bottom-full z-40 mb-1 rounded-md bg-black/80 px-2 py-1 text-xs text-white opacity-0 transition-opacity data-[pointing]:opacity-100">
        <TimeSlider.Value type="pointer" />
      </TimeSlider.Preview>
    </TimeSlider.Root>
  )
}

function PlayerKeyboardShortcuts() {
  return (
    <>
      <Hotkey keys="Space" action="togglePaused" target="document" />
      <Hotkey keys="k" action="togglePaused" target="document" />
      <Hotkey keys="m" action="toggleMuted" target="document" />
      <Hotkey keys="f" action="toggleFullscreen" target="document" />
      <Hotkey keys="c" action="toggleSubtitles" target="document" />
      <Hotkey
        keys="p"
        action="togglePictureInPicture"
        target="document"
      />
      <Hotkey
        keys="ArrowLeft"
        action="seekStep"
        value={-10}
        target="document"
      />
      <Hotkey keys="j" action="seekStep" value={-10} target="document" />
      <Hotkey
        keys="ArrowRight"
        action="seekStep"
        value={10}
        target="document"
      />
      <Hotkey keys="l" action="seekStep" value={10} target="document" />
      <Hotkey
        keys="ArrowUp"
        action="volumeStep"
        value={0.05}
        target="document"
      />
      <Hotkey
        keys="ArrowDown"
        action="volumeStep"
        value={-0.05}
        target="document"
      />
      <Hotkey keys="0-9" action="seekToPercent" target="document" />
      <Hotkey keys="Home" action="seekToPercent" value={0} target="document" />
      <Hotkey keys="End" action="seekToPercent" value={100} target="document" />
      <Hotkey keys="<" action="speedDown" target="document" />
      <Hotkey keys=">" action="speedUp" target="document" />
    </>
  )
}

function PlayerGestures() {
  return (
    <>
      <Gesture
        type="tap"
        action="togglePaused"
        pointer="mouse"
        region="center"
      />
      <Gesture type="tap" action="toggleControls" pointer="touch" />
      <Gesture
        type="doubletap"
        action="seekStep"
        value={-10}
        region="left"
      />
      <Gesture
        type="doubletap"
        action="toggleFullscreen"
        region="center"
      />
      <Gesture
        type="doubletap"
        action="seekStep"
        value={10}
        region="right"
      />
    </>
  )
}

function PlayerFeedback() {
  return (
    <>
      <BufferingIndicator className="pointer-events-none absolute inset-0 z-30 grid place-items-center opacity-0 transition-opacity data-[visible]:opacity-100">
        <LoaderCircle className="size-10 animate-spin text-white drop-shadow-md" />
      </BufferingIndicator>

      <StatusIndicator.Root
        actions={["togglePaused"]}
        className="group/status pointer-events-none absolute left-1/2 top-1/2 z-30 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-black/60 text-white backdrop-blur-sm transition-[opacity,scale] duration-200 data-[ending-style]:scale-90 data-[starting-style]:scale-90 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
        closeDelay={600}
        aria-hidden
      >
        <Play className="hidden size-8 fill-current group-data-[status=play]/status:block" />
        <Pause className="hidden size-8 fill-current group-data-[status=pause]/status:block" />
      </StatusIndicator.Root>

      <SeekIndicator.Root
        className="group/seek pointer-events-none absolute top-1/2 z-30 -translate-y-1/2 text-white transition-[opacity,scale] duration-200 data-[direction=backward]:left-[20%] data-[direction=forward]:right-[20%] data-[ending-style]:scale-90 data-[starting-style]:scale-90 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0"
        closeDelay={700}
        aria-hidden
      >
        <div className="flex min-w-20 flex-col items-center gap-1 rounded-full bg-black/60 p-4 backdrop-blur-sm">
          <RotateCcw className="hidden size-7 group-data-[direction=backward]/seek:block" />
          <RotateCw className="hidden size-7 group-data-[direction=forward]/seek:block" />
          <SeekIndicator.Value className="text-xs font-medium tabular-nums" />
        </div>
      </SeekIndicator.Root>

      <StatusAnnouncer className="sr-only" />
    </>
  )
}

function PlayerControls() {
  return (
    <Controls.Root>
      <Controls.Backdrop className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/80 via-black/15 to-transparent opacity-0 transition-opacity data-[visible]:opacity-100" />
      <Controls.Content className="pointer-events-none absolute inset-x-0 bottom-0 z-40 flex flex-col justify-end px-2.5 pb-2.5 opacity-0 transition-opacity data-[visible]:opacity-100">
        <Controls.Group
          className="pointer-events-auto flex w-full items-center"
          aria-label="Timeline controls"
        >
          <PlayerTimelineSlider />
        </Controls.Group>

        <Controls.Group
          className="pointer-events-auto flex h-9 w-full items-center justify-between gap-2"
          aria-label="Playback controls"
        >
          <div className="flex shrink-0 items-center gap-2">
            <PlayButton
              render={(props, state) => (
                <Button
                  {...props}
                  className={controlButtonClassName}
                  size="icon"
                  variant="ghost"
                >
                  {state.paused || state.ended ? (
                    <Play className="size-4" />
                  ) : (
                    <Pause className="size-4" />
                  )}
                </Button>
              )}
            />
            <SeekButton
              seconds={-10}
              render={(props) => (
                <Button
                  {...props}
                  className={controlButtonClassName}
                  size="icon"
                  variant="ghost"
                >
                  <RotateCcw className="size-4" />
                </Button>
              )}
            />
            <SeekButton
              seconds={10}
              render={(props) => (
                <Button
                  {...props}
                  className={controlButtonClassName}
                  size="icon"
                  variant="ghost"
                >
                  <RotateCw className="size-4" />
                </Button>
              )}
            />
            <div className="group/volume flex h-9 items-center">
              <MuteButton
                render={(props, state) => (
                  <Button
                    {...props}
                    className={controlButtonClassName}
                    size="icon"
                    variant="ghost"
                    onPointerUp={(event) => event.currentTarget.blur()}
                  >
                    <PlayerVolumeIcon level={state.volumeLevel} />
                  </Button>
                )}
              />
              <div className="pointer-events-none h-9 w-0 overflow-hidden opacity-0 transition-[width,opacity] duration-300 ease-out group-hover/volume:pointer-events-auto group-hover/volume:w-26 group-hover/volume:opacity-100">
                <div className="ml-2 h-9 w-24 rounded-md bg-white/15">
                  <PlayerVolumeSlider />
                </div>
              </div>
            </div>
            <PlayerTimer />
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <SettingsMenu />
            <PiPButton
              render={(props) => (
                <Button
                  {...props}
                  className={controlButtonClassName}
                  size="icon"
                  variant="ghost"
                >
                  <PictureInPicture className="size-4" />
                </Button>
              )}
            />
            <FullscreenButton
              render={(props, state) => (
                <Button
                  {...props}
                  className={controlButtonClassName}
                  size="icon"
                  variant="ghost"
                >
                  {state.fullscreen ? (
                    <Minimize className="size-4" />
                  ) : (
                    <Maximize className="size-4" />
                  )}
                </Button>
              )}
            />
          </div>
        </Controls.Group>
      </Controls.Content>
    </Controls.Root>
  )
}

export function VideoPlayer({
  playbackId,
  src,
  poster,
  title = "Gorth video",
  viewerUserId,
  autoPlay = false,
  onPlay,
  onPause,
  onTimeUpdate,
  onEnded,
  className,
}: VideoPlayerProps) {
  const resolvedMuxPlaybackId = useMemo(() => {
    if (!playbackId || /^ext[-_]/i.test(playbackId)) return null
    if (!/^[a-z0-9]+$/i.test(playbackId) || playbackId.length < 20) return null
    return playbackId
  }, [playbackId])
  const sourceKey = resolvedMuxPlaybackId ?? src ?? title
  const fallbackPoster = useMemo(
    () => createArtworkFallbackUrl(sourceKey),
    [sourceKey]
  )
  const resolvedPoster = useMemo(
    () => resolveArtworkUrl(poster, sourceKey),
    [poster, sourceKey]
  )
  const muxSource = useMemo(
    () =>
      resolvedMuxPlaybackId
        ? { playbackId: resolvedMuxPlaybackId }
        : undefined,
    [resolvedMuxPlaybackId]
  )
  const metadata = useMemo(
    () => ({
      video_title: title,
      ...(viewerUserId ? { viewer_user_id: viewerUserId } : {}),
    }),
    [title, viewerUserId]
  )
  const [failedPoster, setFailedPoster] = useState<string | null>(null)
  const posterSource =
    failedPoster === resolvedPoster ? fallbackPoster : resolvedPoster

  useEffect(() => {
    const image = new Image()
    image.src = resolvedPoster
    image.onerror = () => setFailedPoster(resolvedPoster)

    return () => {
      image.onerror = null
    }
  }, [fallbackPoster, resolvedPoster])

  return (
    <VideoJsPlayer poster={posterSource} title={title}>
      <PlayerViewport className={className}>
        {resolvedMuxPlaybackId ? (
          <MuxVideo
            key={resolvedMuxPlaybackId}
            className="size-full object-contain"
            source={muxSource}
            preload="metadata"
            autoPlay={autoPlay}
            playsInline
            crossOrigin="anonymous"
            onPlay={onPlay}
            onPause={onPause}
            onTimeUpdate={onTimeUpdate}
            onEnded={onEnded}
          />
        ) : src ? (
          <HlsJsVideo
            key={src}
            className="size-full object-contain"
            source={{
              src,
              type: "application/vnd.apple.mpegurl",
              preferPlayback: "mse",
            }}
            preload="metadata"
            autoPlay={autoPlay}
            playsInline
            onPlay={onPlay}
            onPause={onPause}
            onTimeUpdate={onTimeUpdate}
            onEnded={onEnded}
          />
        ) : null}

        <Poster.Root className="pointer-events-none absolute inset-0 size-full transition-opacity [&:not([data-visible])]:opacity-0">
          <Poster.Image className="size-full object-cover" />
        </Poster.Root>
        <PlayerKeyboardShortcuts />
        <PlayerGestures />
        <PlayerFeedback />
        {resolvedMuxPlaybackId ? (
          <MuxData playerSoftwareName="Gorth Video" metadata={metadata} />
        ) : null}
        <PlayerControls />
      </PlayerViewport>
    </VideoJsPlayer>
  )
}
