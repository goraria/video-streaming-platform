"use client"

import React from "react"
import {
  SidebarInset,
  SidebarProvider,
} from "@gorth-com/primitive/custom/sidebar"
import { AppSidebar } from "@gorth-com/primitive/dashboard/app-sidebar"
import { Footer } from "@gorth-com/primitive/layouts/footer"
import { Copyright } from "@/layouts/copyright"
import { Header } from "@/layouts/header"
import {
  mainFooter,
  mainPublicPrefixes,
  mainSidebar,
  visitor,
} from "@/utils/constant"
import { useAuth } from "@/hooks/use-auth"
import { useUser } from "@/hooks/use-user"
import { AuthGuard } from "@/layouts/guard"

export default function MainLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  const auth = useAuth()
  const { user } = useUser()

  return (
    <AuthGuard publicPrefixes={mainPublicPrefixes}>
      <SidebarProvider>
        <AppSidebar
          data={{ ...mainSidebar, user: user ?? visitor }}
          auth={auth}
        />
        <SidebarInset>
          <Header />
          <main className="flex flex-1 flex-col">
            <div className="container mx-auto p-6">{children}</div>
          </main>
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
