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
import { accountSidebar, mainFooter, visitor } from "@/utils/constant"
import { Copyright } from "@/layouts/copyright"

export default function SettingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const auth = useAuth()
  const { user } = useUser()
  const sidebar = {
    ...accountSidebar,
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
