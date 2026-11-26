"use client"

import type { ReactNode } from "react"
import { DrawSidebar } from "@gorth-com/primitive/dashboard/draw-sidebar"
import { SidebarProvider } from "@gorth-com/primitive/custom/sidebar"
import { Footer } from "@gorth-com/primitive/layouts/footer"

import { AuthGuard } from "@/layouts/guard"
import { useAuth } from "@/hooks/use-auth"
import { useUser } from "@/hooks/use-user"
import { Copyright } from "@/layouts/copyright"
import { Header } from "@/layouts/header"
import {
  canvasPublicPrefixes,
  mainFooter,
  mainSidebar,
  visitor,
} from "@/utils/constant"

export default function CanvasLayout({ children }: { children: ReactNode }) {
  const auth = useAuth()
  const { user } = useUser()

  return (
    <AuthGuard publicPrefixes={canvasPublicPrefixes}>
      <SidebarProvider>
        <div className="flex min-h-svh min-w-0 flex-1 flex-col overflow-x-clip bg-background text-foreground">
          <Header
            sidebarTrigger={
              <DrawSidebar
                data={{ ...mainSidebar, user: user ?? visitor }}
                auth={auth}
              />
            }
          />
          <main className="flex min-w-0 flex-1 flex-col overflow-x-clip">
            <div className="container mx-auto min-w-0 flex-1 p-6">
              {children}
            </div>
          </main>
          <Footer
            mode="dashboard"
            nav={{ main: mainFooter.navDropdown, secondary: [] }}
            bottom={<Copyright />}
          />
        </div>
      </SidebarProvider>
    </AuthGuard>
  )
}
