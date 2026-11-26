import { ProgressProvider } from "@/hooks/use-progress"
import { Geist_Mono, Inter } from "next/font/google"
import type { Metadata } from "next"

import "@/styles/globals.css"
import { ApplicationLayout } from "@gorth-com/primitive/layouts/application"

import { appGlobal } from "@/utils/constant"
import { AuthProvider } from "@/providers/auth"

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" })

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: {
    default: appGlobal.name,
    template: `%s | ${appGlobal.name}`,
  },
  description: appGlobal.description,
  icons: {
    icon: { url: "/icon.svg", type: "image/svg+xml" },
  },
}
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <ApplicationLayout
      className={`font-sans antialiased ${fontMono.variable} ${inter.variable}`}
    >
      <ProgressProvider pendingLabel="Opening Gorth SSO…">
        <AuthProvider>{children}</AuthProvider>
      </ProgressProvider>
    </ApplicationLayout>
  )
}
