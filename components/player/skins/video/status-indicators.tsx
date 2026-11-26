import type { ComponentProps } from "react"

import { cn } from "@/utils/resolve-class-name"
import { SeekIndicator } from "@/components/player/ui/seek-indicator"
import { StatusAnnouncer } from "@/components/player/ui/status-announcer"
import {
  PlaybackStatusIndicator,
  StatusIndicator,
} from "@/components/player/ui/status-indicator"
import { VolumeIndicator } from "@/components/player/ui/volume-indicator"

export type VideoStatusIndicatorsProps = Omit<ComponentProps<"div">, "children">

export function VideoStatusIndicators({
  className,
  ...props
}: VideoStatusIndicatorsProps = {}) {
  return (
    <>
      <StatusAnnouncer />
      <div
        className={cn(
          "pointer-events-none absolute inset-0 grid grid-cols-3 items-center justify-items-center text-media-controls-foreground",
          className
        )}
        {...props}
      >
        <VolumeIndicator />
        <StatusIndicator />
        <SeekIndicator />
        <PlaybackStatusIndicator />
      </div>
    </>
  )
}
