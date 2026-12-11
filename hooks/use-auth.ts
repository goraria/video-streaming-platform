"use client"

import { createContext, useContext } from "react"
import type { AuthUser } from "@/modules/utils/interface"

export interface AuthContextValue {
  account: AuthUser | null
  loading: boolean
  signingIn: boolean
  error: Error | null
  authenticated: boolean
  refresh: () => Promise<AuthUser | null>
  login: (returnTo?: string) => void
  register: (returnTo?: string) => void
  logout: (returnTo?: string) => Promise<void>
}

export const AuthContext = createContext<AuthContextValue>({
  account: null,
  loading: true,
  signingIn: false,
  error: null,
  authenticated: false,
  refresh: async () => null,
  login: () => undefined,
  register: () => undefined,
  logout: async () => undefined,
})

export function useAuth() {
  const auth = useContext(AuthContext)

  return {
    ...auth,
    username: auth.account?.username ?? null,
  }
}
