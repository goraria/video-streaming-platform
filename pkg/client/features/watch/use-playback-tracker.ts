"use client"

import { useCallback, useEffect, useRef } from "react"
import type { SyntheticEvent } from "react"

import {
  recordQualifiedVideoView,
  recordVideoWatchProgress,
  type VideoPlaybackInput,
} from "@/services/videos"

const qualifiedViewSeconds = 120
const historySyncSeconds = 15
const maximumTickSeconds = 5

interface PlaybackTrackerOptions {
  authenticated: boolean
  videoId: string | null
}

interface PlaybackTrackerState {
  videoId: string
  sessionId: string
  started: boolean
  playing: boolean
  counted: boolean
  activeSeconds: number
  lastHistorySeconds: number
  lastTickAt: number | null
  positionSeconds: number
  durationSeconds: number | null
}

function createTracker(videoId: string): PlaybackTrackerState {
  return {
    videoId,
    sessionId: crypto.randomUUID(),
    started: false,
    playing: false,
    counted: false,
    activeSeconds: 0,
    lastHistorySeconds: 0,
    lastTickAt: null,
    positionSeconds: 0,
    durationSeconds: null,
  }
}

function updateMediaState(
  tracker: PlaybackTrackerState,
  media: HTMLVideoElement
) {
  tracker.positionSeconds = Number.isFinite(media.currentTime)
    ? Math.max(0, media.currentTime)
    : 0
  tracker.durationSeconds = Number.isFinite(media.duration)
    ? Math.max(0, media.duration)
    : null
}

function accumulatePlayingTime(tracker: PlaybackTrackerState) {
  if (!tracker.playing || tracker.lastTickAt === null) return

  const now = performance.now()
  const elapsed = Math.max(0, (now - tracker.lastTickAt) / 1_000)
  tracker.activeSeconds += Math.min(elapsed, maximumTickSeconds)
  tracker.lastTickAt = now
}

function toPlaybackInput(tracker: PlaybackTrackerState): VideoPlaybackInput {
  return {
    videoId: tracker.videoId,
    sessionId: tracker.sessionId,
    positionSeconds: tracker.positionSeconds,
    watchedSeconds: tracker.activeSeconds,
    durationSeconds: tracker.durationSeconds,
  }
}

export function useVideoPlaybackTracker({
  authenticated,
  videoId,
}: PlaybackTrackerOptions) {
  const trackerRef = useRef<PlaybackTrackerState | null>(null)
  const authenticatedRef = useRef(authenticated)

  useEffect(() => {
    authenticatedRef.current = authenticated
  }, [authenticated])

  const getTracker = useCallback(() => {
    if (!videoId) return null

    if (trackerRef.current?.videoId !== videoId) {
      trackerRef.current = createTracker(videoId)
    }

    return trackerRef.current
  }, [videoId])

  const syncHistory = useCallback((tracker: PlaybackTrackerState) => {
    if (!authenticatedRef.current || !tracker.started) return

    tracker.lastHistorySeconds = tracker.activeSeconds
    void recordVideoWatchProgress(toPlaybackInput(tracker)).catch(() => {
      // A later playback tick, pause, or page exit will retry the sync.
    })
  }, [])

  const countQualifiedView = useCallback((tracker: PlaybackTrackerState) => {
    if (tracker.counted || tracker.activeSeconds < qualifiedViewSeconds) return

    tracker.counted = true
    const sessionId = tracker.sessionId

    void recordQualifiedVideoView(toPlaybackInput(tracker)).catch(() => {
      if (trackerRef.current?.sessionId === sessionId) {
        tracker.counted = false
      }
    })
  }, [])

  const onPlay = useCallback(
    (event: SyntheticEvent<HTMLVideoElement>) => {
      const tracker = getTracker()
      if (!tracker) return

      tracker.started = true
      tracker.playing = true
      tracker.lastTickAt = performance.now()
      updateMediaState(tracker, event.currentTarget)

      if (tracker.activeSeconds === 0) syncHistory(tracker)
    },
    [getTracker, syncHistory]
  )

  const onTimeUpdate = useCallback(
    (event: SyntheticEvent<HTMLVideoElement>) => {
      const tracker = getTracker()
      if (!tracker || !tracker.started) return

      accumulatePlayingTime(tracker)
      updateMediaState(tracker, event.currentTarget)

      if (
        tracker.activeSeconds - tracker.lastHistorySeconds >=
        historySyncSeconds
      ) {
        syncHistory(tracker)
      }
      countQualifiedView(tracker)
    },
    [countQualifiedView, getTracker, syncHistory]
  )

  const stopPlayback = useCallback(
    (event: SyntheticEvent<HTMLVideoElement>) => {
      const tracker = getTracker()
      if (!tracker || !tracker.started) return

      accumulatePlayingTime(tracker)
      updateMediaState(tracker, event.currentTarget)
      tracker.playing = false
      tracker.lastTickAt = null
      countQualifiedView(tracker)
      syncHistory(tracker)
    },
    [countQualifiedView, getTracker, syncHistory]
  )

  useEffect(() => {
    const handleVisibilityChange = () => {
      const tracker = trackerRef.current
      if (!tracker?.started || !tracker.playing) return

      if (document.visibilityState === "hidden") {
        accumulatePlayingTime(tracker)
        tracker.lastTickAt = null
        syncHistory(tracker)
        return
      }

      tracker.lastTickAt = performance.now()
    }

    const handlePageHide = () => {
      const tracker = trackerRef.current
      if (!tracker?.started) return
      accumulatePlayingTime(tracker)
      syncHistory(tracker)
    }

    document.addEventListener("visibilitychange", handleVisibilityChange)
    window.addEventListener("pagehide", handlePageHide)

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange)
      window.removeEventListener("pagehide", handlePageHide)
      const tracker = trackerRef.current
      if (tracker?.started) {
        accumulatePlayingTime(tracker)
        syncHistory(tracker)
      }
    }
  }, [syncHistory, videoId])

  return {
    onPlay,
    onPause: stopPlayback,
    onTimeUpdate,
    onEnded: stopPlayback,
  }
}
