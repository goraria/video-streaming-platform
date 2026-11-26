"use client"

import type { ReactNode } from "react"
import { AppBrand } from "@/components/app-brand"
import Link from "next/link"
import { SidebarProvider } from "@gorth-com/primitive/custom/sidebar"
import { Footer } from "@gorth-com/primitive/layouts/footer"

import { Copyright } from "@/layouts/copyright"
import { Header } from "@/layouts/header"
import { appGlobal, mainFooter } from "@/utils/constant"

export default function SharedLayout({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider>
      <div className="flex min-h-svh flex-1 flex-col overflow-x-hidden bg-background text-foreground">
        <Header mode="navbar" />

        <main className="flex flex-1 flex-col">
          <div className="container mx-auto flex-1 p-6">{children}</div>
        </main>

        <Footer
          nav={{ main: mainFooter.navDropdown, secondary: [] }}
          top={
            <Link
              href="/"
              aria-label="Home"
              className="flex items-center gap-2"
            >
              <AppBrand variant="footer" />
              <span className="text-2xl font-bold tracking-tight text-foreground">
                {appGlobal.name}
              </span>
            </Link>
          }
          middle={
            <p className="max-w-xs leading-6">
              Movies, series, shorts and creator videos in one beautifully
              connected entertainment experience.
            </p>
          }
          bottom={<Copyright />}
        />
      </div>
    </SidebarProvider>
  )
}
