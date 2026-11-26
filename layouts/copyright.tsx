"use client"

import Link from "next/link"
import {
  Clapperboard,
  Music,
  Rocket,
  Send,
} from "@gorth-com/primitive/cores/lucide"
import { Button } from "@gorth-com/primitive/custom/button"

import { appGlobal } from "@/utils/constant"

const socials = [
  { label: "GitHub", href: appGlobal.github, icon: Rocket },
  { label: "YouTube", href: appGlobal.youtube, icon: Clapperboard },
  { label: "Instagram", href: appGlobal.instagram, icon: Music },
  { label: "Community", href: "#", icon: Send },
]

export function Copyright() {
  return (
    <div className="flex size-full items-center justify-between gap-4">
      <p className="truncate text-sm">
        Copyright © 2020 - {new Date().getFullYear()} Gorth Inc.
      </p>
      <div className="flex items-center gap-2">
        {socials.map((social) => (
          <Button
            key={social.label}
            nativeButton={false}
            render={
              <Link
                href={social.href}
                aria-label={social.label}
                target={social.href.startsWith("http") ? "_blank" : undefined}
                rel={social.href.startsWith("http") ? "noreferrer" : undefined}
              />
            }
            variant="ghost"
            size="icon-sm"
          >
            <social.icon className="size-4" />
          </Button>
        ))}
      </div>
    </div>
  )
}
