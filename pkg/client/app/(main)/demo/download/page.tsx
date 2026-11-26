"use client"

import React from "react"
import Link from "next/link"
import Image from "next/image"
import { 
  ArrowDownCircle, 
  CheckCircle2, 
  Trash2, 
  Play, 
  HardDrive, 
  Settings2, 
  MoreVertical,
  WifiOff
} from "@gorth/primitive/cores/lucide"
import { Button } from "@gorth/primitive/custom/button"
import { Badge } from "@gorth/primitive/custom/badge"
import { Card, CardContent } from "@gorth/primitive/default/card"
import { VideoPlaceHolder } from "@/components/video"

export default function DownloadsPage() {
  const downloadedVideos = [
    {
      video: {
        id: "1001",
        thumbnail: "/logo/logo.png",
        title: "How to build a YouTube-style homepage video layout",
        duration: "08:42",
        size: "128 MB",
        downloadedAt: "10 hours ago"
      },
      channel: {
        name: "Gorth Studio",
        avatar: "/logo/icon.png"
      }
    },
    {
      video: {
        id: "1002",
        thumbnail: "/logo/icon.png",
        title: "Optimize layout component for video feed UI",
        duration: "12:48",
        size: "210 MB",
        downloadedAt: "Yesterday"
      },
      channel: {
        name: "Gorth UI",
        avatar: "/logo/icon.png"
      }
    },
    {
      video: {
        id: "1005",
        thumbnail: "/logo/logo.png",
        title: "YouTube-style video layout tutorial in Next.js",
        duration: "11:06",
        size: "185 MB",
        downloadedAt: "3 days ago"
      },
      channel: {
        name: "Frontend Notes",
        avatar: "/logo/icon.png"
      }
    }
  ]

  return (
    <div className="flex-1 space-y-6 p-4 md:p-6">
      {/* Header section with offline indicator */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b pb-6 border-border/40">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-foreground via-foreground/90 to-muted-foreground bg-clip-text text-transparent">
              Downloads
            </h1>
            <Badge variant="secondary" className="bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-semibold gap-1">
              <CheckCircle2 className="size-3" />
              Offline Ready
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm">
            Watch downloaded videos offline without an internet connection.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <Button variant="outline" size="sm" className="gap-1 text-xs">
            <Settings2 className="size-3.5" />
            Download Settings
          </Button>
        </div>
      </div>

      {/* Disk Storage Status Card */}
      <Card className="border-border/40 bg-card/45 backdrop-blur-xs">
        <CardContent className="p-4 flex flex-col md:flex-row items-center gap-6 justify-between">
          <div className="flex items-center gap-3 w-full md:w-auto">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <HardDrive className="size-5" />
            </div>
            <div className="flex-1 md:flex-none">
              <h4 className="font-semibold text-sm">Available Storage</h4>
              <p className="text-xs text-muted-foreground">523 MB used of 120 GB</p>
            </div>
          </div>
          <div className="flex-1 w-full md:max-w-md">
            <div className="w-full bg-muted h-2 rounded-full overflow-hidden">
              <div className="bg-primary h-full rounded-full" style={{ width: "0.5%" }} />
            </div>
          </div>
          <div className="text-right text-xs font-medium shrink-0">
            99.5% Free space
          </div>
        </CardContent>
      </Card>

      {/* Offline Mode Alert banner if no connection (simulated) */}
      <div className="flex items-center gap-3 p-4 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-500/90 text-sm">
        <WifiOff className="size-4 shrink-0" />
        <span>You are currently previewing <strong>Offline Playback Mode</strong>. Videos below are fully loaded in local cache storage.</span>
      </div>

      {/* Download list (grid format) */}
      <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-3">
        {downloadedVideos.map((item) => (
          <VideoPlaceHolder
            key={item.video.id}
            video={{
              id: item.video.id,
              thumbnail: item.video.thumbnail,
              title: item.video.title,
              duration: item.video.duration,
              publishedAt: `Downloaded ${item.video.downloadedAt}`,
            }}
            channel={{
              name: item.channel.name,
              handle: item.channel.name.toLowerCase().replaceAll(" ", "-"),
              avatar: item.channel.avatar,
            }}
          />
        ))}
      </div>
    </div>
  )
}
