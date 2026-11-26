"use client"

import React from "react"
import { AuthGuard } from "@/layouts/guard"
import {
  SidebarProvider,
  SidebarInset,
} from "@gorth-com/primitive/custom/sidebar"
import { Header } from "@/layouts/header"
import { Footer } from "@gorth-com/primitive/layouts/footer"
import { AppSidebar } from "@gorth-com/primitive/dashboard/app-sidebar"
import { useAuth } from "@/hooks/use-auth"
import { useUser } from "@/hooks/use-user"
import { appGlobal, mainFooter, visitor } from "@/utils/constant"
import { Copyright } from "@/layouts/copyright"
import {
  BookOpen,
  Bot,
  Frame,
  LifeBuoy,
  Map,
  PieChart,
  Send,
  Settings2,
  SquareTerminal,
  GalleryVerticalEnd,
  AudioWaveform,
  Command,
  Home,
} from "@gorth-com/primitive/cores/lucide"

const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/assets/logo/icon.png",
  },
  teams: [
    {
      name: "Acme Inc",
      logo: GalleryVerticalEnd,
      plan: "Enterprise",
    },
    {
      name: "Acme Corp.",
      logo: AudioWaveform,
      plan: "Startup",
    },
    {
      name: "Evil Corp.",
      logo: Command,
      plan: "Free",
    },
  ],
  navMain: [
    {
      title: "Home",
      url: "/",
      icon: Home,
      isActive: true,
    },
    {
      title: "Playground",
      url: "#",
      icon: SquareTerminal,
      isActive: true,
      items: [
        {
          title: "History",
          url: "/feed/history",
        },
        {
          title: "Starred",
          url: "#",
        },
        {
          title: "Settings",
          url: "#",
        },
      ],
    },
    {
      title: "Models",
      url: "#",
      icon: Bot,
      items: [
        {
          title: "Genesis",
          url: "#",
        },
        {
          title: "Explorer",
          url: "#",
        },
        {
          title: "Quantum",
          url: "#",
        },
      ],
    },
    {
      title: "Documentation",
      url: "#",
      icon: BookOpen,
      items: [
        {
          title: "Introduction",
          url: "#",
        },
        {
          title: "Get Started",
          url: "#",
        },
        {
          title: "Tutorials",
          url: "#",
        },
        {
          title: "Changelog",
          url: "#",
        },
      ],
    },
    {
      title: "Settings",
      url: "#",
      icon: Settings2,
      items: [
        {
          title: "General",
          url: "#",
        },
        {
          title: "Team",
          url: "#",
        },
        {
          title: "Billing",
          url: "#",
        },
        {
          title: "Limits",
          url: "#",
        },
      ],
    },
  ],
  navSecondary: [
    {
      title: "Support",
      url: "#",
      icon: LifeBuoy,
    },
    {
      title: "Feedback",
      url: "#",
      icon: Send,
    },
  ],
  projects: [
    {
      name: "Design Engineering",
      url: "#",
      icon: Frame,
    },
    {
      name: "Sales & Marketing",
      url: "#",
      icon: PieChart,
    },
    {
      name: "Setting",
      url: "#",
      icon: Map,
    },
  ],
  navDropdown: [],
  navSignal: [],
}

export default function SettingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const auth = useAuth()
  const { user } = useUser()
  const sidebar = {
    ...data,
    teams: [],
    brand: { name: appGlobal.name, logo: "/brand/sidebar.svg" },
    user: user ?? visitor,
  }

  return (
    <AuthGuard>
      <SidebarProvider>
        <AppSidebar data={sidebar} auth={auth} />

        <SidebarInset>
          <Header />
          {children}
          <Footer
            mode="dashboard"
            nav={{ main: mainFooter.navDropdown, secondary: [] }}
            bottom={<Copyright />}
          />
        </SidebarInset>
      </SidebarProvider>
    </AuthGuard>
  )
}
