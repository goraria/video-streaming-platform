import "@videojs/react/video/skin.css"
import { StatusAnnouncer as StatusAnnouncerPrimitive } from "@videojs/react"

import { cn, resolveClassName } from "@/utils/resolve-class-name"

export type StatusAnnouncerProps = Omit<
  StatusAnnouncerPrimitive.Props,
  "children"
>

export function StatusAnnouncer({
  className,
  ...props
}: StatusAnnouncerProps = {}) {
  return (
    <StatusAnnouncerPrimitive
      className={(state) => cn("sr-only", resolveClassName(className, state))}
      {...props}
    />
  )
}
