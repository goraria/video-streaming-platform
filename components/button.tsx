"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@gorth-com/primitive/default/dialog"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuPortal,
  DropdownMenuSubContent,
} from "@gorth-com/primitive/custom/dropdown"
import {
  Bell,
  BellDot,
  BellOff,
  BellRing,
  Calendar,
  CheckCircle,
  ChevronDown,
  Crown,
  Eye,
  Flag,
  Gift,
  Globe,
  Info,
  LinkIcon,
  MapPin,
  MessageSquare,
  Share,
  Sparkles,
  Users,
  UserX,
  Video,
  X,
} from "@gorth-com/primitive/cores/lucide"
import {
  CommunityButtonProps,
  MembershipButtonProps,
  SubscribeButtonProps,
} from "@/utils/interface"

export function SubscribeButton({
  defaultSubscribed = false,
  isSubscribed,
  disabled = false,
  className,
  onSubscribe,
  onUnsubscribe,
  onNotificationChange,
}: SubscribeButtonProps) {
  const [internalSubscribed, setInternalSubscribed] =
    React.useState(defaultSubscribed)
  const subscribed = isSubscribed ?? internalSubscribed

  const updateSubscribed = async (
    nextSubscribed: boolean,
    action: (() => void | Promise<void>) | undefined
  ) => {
    try {
      await action?.()
      if (isSubscribed === undefined) {
        setInternalSubscribed(nextSubscribed)
      }
    } catch {
      // The shared caller owns the error notification. Keep the current state.
    }
  }

  if (!subscribed) {
    return (
      <Button
        variant="default"
        className={`cursor-pointer ${className ?? ""}`}
        disabled={disabled}
        onClick={() => void updateSubscribed(true, onSubscribe)}
      >
        Subscribe
      </Button>
    )
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            className={`cursor-pointer ${className ?? ""}`}
            disabled={disabled}
          >
            <Bell className="size-4" />
            <ChevronDown className="size-4" />
          </Button>
        }
      />
      <DropdownMenuContent className="w-auto" align="end">
        <DropdownMenuGroup>
          <DropdownMenuItem
            onClick={() =>
              void updateSubscribed(true, () => onNotificationChange?.("all"))
            }
          >
            <BellRing className="size-4" />
            All
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              void updateSubscribed(true, () =>
                onNotificationChange?.("personalized")
              )
            }
          >
            <BellDot className="size-4" />
            Personalized
          </DropdownMenuItem>
          <DropdownMenuItem
            onClick={() =>
              void updateSubscribed(true, () => onNotificationChange?.("none"))
            }
          >
            <BellOff className="size-4" />
            None
          </DropdownMenuItem>
        </DropdownMenuGroup>
        {/*<DropdownMenuSeparator />*/}
        <DropdownMenuItem
          variant="destructive"
          onClick={() => void updateSubscribed(false, onUnsubscribe)}
        >
          <UserX className="size-4" />
          Unsubscribe
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function MembershipButton({
  channelName = "this channel",
  className,
}: MembershipButtonProps) {
  const perks = [
    "Member badge next to your name",
    "Exclusive access to behind-the-scenes content",
    "Priority comments and channel notifications",
  ]

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button variant="outline" className={className}>
            <Crown className="size-4" />
            Join
          </Button>
        }
      />
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Join {channelName}</DialogTitle>
          <DialogDescription>
            Get exclusive perks and directly support the channel.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border bg-muted/30 p-4">
            <div className="flex items-center gap-3">
              <Sparkles className="size-5 text-primary" />
              <div>
                <p className="font-medium">Waddles Member Plan</p>
                <p className="text-sm text-muted-foreground">$4.99 / month</p>
              </div>
            </div>
          </div>

          <div className="grid gap-3">
            {perks.map((perk) => (
              <div key={perk} className="flex items-center gap-3 text-sm">
                <CheckCircle className="size-4 text-primary" />
                <span>{perk}</span>
              </div>
            ))}
          </div>

          <Button className="w-full">
            <Gift className="size-4" />
            Join now
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function CommunityButton({
  channelSlug,
  className,
}: CommunityButtonProps) {
  const router = useRouter()

  return (
    <Button
      variant="outline"
      className={className}
      onClick={() =>
        router.push(`/channel/${encodeURIComponent(channelSlug)}/comunity`)
      }
    >
      <MessageSquare className="size-4" />
      Community
    </Button>
  )
}

export function MoreInfoButton({ channel }: { channel?: string }) {
  const channelProfile = {
    name: "Waddles",
    handle: "@waddles",
    subscribers: "248K subscribers",
    videos: "186 video",
    description: [
      "Welcome to the official Waddles YouTube channel, where every bite has a story.",
      "This is the place where you can find all the latest and greatest Waddles videos from your favorite restaurant moments, along with behind-the-scenes videos, exclusive sneak peeks, fan creations and more.",
      "Subscribe for non-stop Waddles fun!",
    ],
    links: [
      { title: "Waddles.com", href: "waddles.com" },
      {
        title: "Subscribe here!",
        href: "youtube.com/@waddles?sub_confirmation=1",
      },
      { title: "Waddles Facebook", href: "facebook.com/waddles" },
      { title: "Waddles Instagram", href: "instagram.com/waddles" },
      { title: "Waddles TikTok", href: "tiktok.com/@waddles" },
    ],
    url: "www.youtube.com/@waddles",
    location: "Vietnam",
    joined: "Joined May 10, 2026",
    views: "12,850,000 views",
  }

  const channelDescription = channelProfile.description.join(" ")
  const channelSlug = channelProfile.handle.replace("@", "")
  const channelMoreInfo = [
    { icon: Globe, value: channelProfile.url },
    { icon: MapPin, value: channelProfile.location },
    { icon: Calendar, value: channelProfile.joined },
    { icon: Users, value: channelProfile.subscribers },
    { icon: Video, value: channelProfile.videos },
    { icon: Eye, value: channelProfile.views },
  ]

  return (
    <Dialog>
      <div className="flex max-w-full min-w-0 items-center justify-center text-sm leading-6 text-muted-foreground md:justify-start">
        <p className="max-w-full min-w-0 flex-1 truncate">
          {channelDescription}
        </p>
        <DialogTrigger
          render={
            <Button
              variant="link"
              className="h-auto shrink-0 cursor-pointer font-medium text-foreground hover:no-underline"
            >
              ...more
            </Button>
          }
        />
      </div>
      <DialogContent
        showCloseButton={false}
        className="max-h-[calc(100vh-6rem)] scrollbar-none gap-0 overflow-y-auto p-0 sm:max-w-2xl [&::-webkit-scrollbar]:hidden"
      >
        <DialogHeader className="sticky top-0 z-10 flex-row items-center justify-between border-b bg-popover p-6">
          <DialogTitle className="text-xl">{channelProfile.name}</DialogTitle>
          <DialogDescription className="sr-only">
            About {channelProfile.name}
          </DialogDescription>
          <DialogClose
            render={
              <Button variant="ghost" size="icon-sm" className="-mr-2">
                <X className="size-5" />
                <span className="sr-only">Close</span>
              </Button>
            }
          />
        </DialogHeader>

        <div className="space-y-6 p-6">
          <section className="space-y-3">
            <h3 className="flex items-center gap-2 font-semibold">
              <Info className="size-5" />
              Description
            </h3>
            <div className="space-y-4 text-sm leading-6 text-foreground">
              {channelProfile.description.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </section>

          <section className="space-y-3 border-t pt-5">
            <h3 className="flex items-center gap-2 font-semibold">
              <LinkIcon className="size-5" />
              Links
            </h3>
            <div className="grid gap-4">
              {channelProfile.links.map((link) => (
                <a
                  key={link.title}
                  href={`https://${link.href}`}
                  target="_blank"
                  rel="noreferrer"
                  className="grid gap-1 text-sm"
                >
                  <span className="font-medium text-foreground">
                    {link.title}
                  </span>
                  <span className="break-all text-primary">{link.href}</span>
                </a>
              ))}
            </div>
          </section>

          <section className="space-y-3 border-t pt-5">
            <h3 className="flex items-center gap-2 font-semibold">
              <Info className="size-5" />
              More info
            </h3>
            <div className="grid gap-3 text-sm text-foreground">
              {channelMoreInfo.map(({ icon: Icon, value }) => (
                <div key={value} className="flex items-center gap-3">
                  <Icon className="size-5 text-muted-foreground" />
                  <span>{value}</span>
                </div>
              ))}
            </div>
          </section>
        </div>
        <DialogFooter className="flex flex-wrap gap-2 border-t p-6 sm:justify-start">
          <Button variant="outline">
            <Share className="size-4" />
            Share channel
          </Button>
          <Button variant="danger">
            <Flag className="size-4" />
            Report user
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

export function SubscribeButtonX({}) {
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button size="default" variant="outline">
              <Bell className="size-4" />
              <ChevronDown className="size-4" />
            </Button>
          }
        />
        <DropdownMenuContent className="w-auto" align="start">
          <DropdownMenuGroup>
            <DropdownMenuItem>
              <BellRing className="size-4" />
              All
              <DropdownMenuShortcut>⇧⌘P</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <BellOff className="size-4" />
              None
              <DropdownMenuShortcut>⌘N</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <BellDot className="size-4" />
              Personalized
              <DropdownMenuShortcut>⌘P</DropdownMenuShortcut>
            </DropdownMenuItem>
            <DropdownMenuItem>
              <UserX className="size-4" />
              Unsubscribe
              <DropdownMenuShortcut>⌘U</DropdownMenuShortcut>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuSub>
              <DropdownMenuSubTrigger>Invite users</DropdownMenuSubTrigger>
              <DropdownMenuPortal>
                <DropdownMenuSubContent>
                  <DropdownMenuItem>Email</DropdownMenuItem>
                  <DropdownMenuItem>Message</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem>More...</DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuPortal>
            </DropdownMenuSub>
            <DropdownMenuItem>
              New Team
              <DropdownMenuShortcut>⌘+T</DropdownMenuShortcut>
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  )
}
