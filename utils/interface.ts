import type { Channel } from "@/modules/utils/interface";
import type { VideoLayout } from "@/modules/utils/interface";
import type { VideoSize } from "@/modules/utils/interface";
import type { MetadataPosition } from "@/modules/utils/interface";


import type { ComponentProps } from "react"


export interface SubscribeButtonProps {
  defaultSubscribed?: boolean
  isSubscribed?: boolean
  disabled?: boolean
  className?: string
  onSubscribe?: () => void | Promise<void>
  onUnsubscribe?: () => void | Promise<void>
  onNotificationChange?: (
    value: "all" | "personalized" | "none"
  ) => void | Promise<void>
}

export type VideoOrientation = "horizontal" | "vertical"
export interface VideoProps extends Omit<ComponentProps<"article">, "title"> {
  video?: Video
  channel?: Channel
  layout?: VideoLayout
  size?: VideoSize
  orientation?: VideoOrientation
  metadataPosition?: MetadataPosition
  contentClassName?: string
  thumbnailClassName?: string
  thumbnailLoading?: "eager" | "lazy"
  showChannelAvatar?: boolean
  showChannel?: boolean
  showMetadata?: boolean
  showActions?: boolean
  showDescription?: boolean
  href?: string
  badge?: string
}

// =============================================================================
// =============================================================================
// =============================================================================

export interface Video {
  id?: string | undefined
  thumbnail: string
  title: string
  duration?: string
  publishedAt?: string
  description?: string
  views?: number | string
}

// =============================================================================

// =============================================================================

// export type CallerMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"
// export type CallerToastConfig =
//   | boolean
//   | {
//       loading?: string
//       success?: string
//       error?: string
//     }

// export type CallerConfig<TData = unknown> = CallerOptions<TData> &
//   CallerExtraOptions
// export type CallerRequestConfig<TData = unknown> = Omit<
//   CallerOptions<TData>,
//   "method" | "url"
// > &
//   CallerExtraOptions
