import "../../styles/theme.css"
import type { ComponentProps, ReactNode } from "react"

import { cn } from "@//utils/resolve-class-name"
import { BufferingIndicator } from "@/components/player/ui/buffering-indicator"
import { Container } from "@/components/player/ui/container"
import { ErrorDialog } from "@/components/player/ui/error-dialog"
import { Poster } from "@/components/player/ui/poster"

import { DefaultVideoControls } from "./controls"
import { VideoGestures } from "./gestures"
import { VideoHotkeys } from "./hotkeys"
import { VideoStatusIndicators } from "./status-indicators"

export interface DefaultVideoSkinProps extends Omit<
  NonNullable<ComponentProps<typeof Container>>,
  "children"
> {
  children?: ReactNode
  renderPoster?: NonNullable<ComponentProps<typeof Poster>>["renderImage"]
  renderThumbnail?: NonNullable<
    ComponentProps<typeof DefaultVideoControls>
  >["renderThumbnail"]
}

export function DefaultVideoSkin({
  children,
  className,
  renderPoster,
  renderThumbnail,
  ...props
}: DefaultVideoSkinProps = {}) {
  return (
    <Container
      className={cn(
        "pointer-fine:not-data-controls-visible:cursor-none",
        className
      )}
      data-theme="default"
      data-preset="video"
      {...props}
    >
      {children}
      <Poster renderImage={renderPoster} />
      <BufferingIndicator />
      <ErrorDialog />

      <DefaultVideoControls renderThumbnail={renderThumbnail} />

      <VideoHotkeys />
      <VideoGestures />
      <VideoStatusIndicators />
    </Container>
  )
}
