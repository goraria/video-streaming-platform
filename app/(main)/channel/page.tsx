"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"

import { LoadingScreen } from "@/features/shared/loading"
import { useAuth } from "@/hooks/use-auth"
import { useMyChannelQuery } from "@/queries/channels"

export default function ChannelPage() {
  const router = useRouter()
  const auth = useAuth()
  const { account, authenticated, loading, login } = auth
  const channelQuery = useMyChannelQuery({
    enabled: authenticated,
    userId: account?.id,
  })

  useEffect(() => {
    if (loading) {
      return
    }

    if (!authenticated) {
      login("/channel")
      return
    }

    if (channelQuery.data?.handle) {
      router.replace(`/channel/${encodeURIComponent(channelQuery.data.handle)}`)
    }
    if (channelQuery.isError) router.replace("/studio")
  }, [
    authenticated,
    channelQuery.data?.handle,
    channelQuery.isError,
    loading,
    login,
    router,
  ])

  return <LoadingScreen />
}
