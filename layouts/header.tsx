"use client"

import {
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react"
import { AppBrand } from "@/components/app-brand"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Search, X } from "@gorth-com/primitive/cores/lucide"
import { Button } from "@gorth-com/primitive/custom/button"
import { NavUser } from "@gorth-com/primitive/dashboard/nav-user"
import { SidebarTrigger } from "@gorth-com/primitive/custom/sidebar"
import { HeaderSearchForm } from "@/components/form/header-search"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@gorth-com/primitive/default/tooltip"
import { Header as PrimitiveHeader } from "@gorth-com/primitive/layouts/header"

import { useAuth } from "@/hooks/use-auth"
import { useUser } from "@/hooks/use-user"
import { headerNavigation, mainSidebar, visitor } from "@/utils/constant"
import { useSearchQuery, type SearchResult } from "@/queries/search"

interface HeaderProps {
  mode?: "navbar" | "dashboard"
  sidebarTrigger?: ReactNode
}

function getSearchResultHref(result: SearchResult) {
  return result.type === "series"
    ? `/watch?serie=${result.id}`
    : `/watch?id=${result.id}`
}

function NavbarHeader() {
  const auth = useAuth()
  const { user } = useUser()

  return (
    <PrimitiveHeader
      auth={auth}
      user={user ?? visitor}
      nav={{
        main: mainSidebar.navDropdown,
        secondary: mainSidebar.navSignal,
        navigation: mainSidebar.navShortcut,
      }}
      bottom={
        <Button
          nativeButton={false}
          render={<Link href="/" />}
          variant="ghost"
          className="gap-2 px-0 text-lg font-bold hover:bg-transparent"
        >
          <AppBrand />
        </Button>
      }
    />
  )
}

function DashboardHeader({
  sidebarTrigger,
}: Pick<HeaderProps, "sidebarTrigger">) {
  const auth = useAuth()
  const { user } = useUser()
  const router = useRouter()
  const [searching, setSearching] = useState(false)
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [debouncedQuery, setDebouncedQuery] = useState("")
  const inputRef = useRef<HTMLInputElement>(null)
  const searchBoxRef = useRef<HTMLDivElement>(null)
  const suggestions = useSearchQuery({
    query: debouncedQuery,
    limit: 8,
    offset: 0,
  })

  useEffect(() => {
    if (!searching) return

    inputRef.current?.focus()

    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return

      setDropdownOpen(false)
      setSearching(false)
    }

    document.addEventListener("keydown", closeOnEscape)
    return () => document.removeEventListener("keydown", closeOnEscape)
  }, [searching])

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setDebouncedQuery(query.trim())
    }, 250)

    return () => window.clearTimeout(timeout)
  }, [query])

  useEffect(() => {
    const closeOnOutsideClick = (event: PointerEvent) => {
      if (!searchBoxRef.current?.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
    }

    document.addEventListener("pointerdown", closeOnOutsideClick)
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsideClick)
  }, [])

  const trigger = sidebarTrigger ?? (
    <Tooltip>
      <TooltipTrigger
        render={<SidebarTrigger className="size-9 rounded-md" />}
      />
      <TooltipContent side="left">Toggle sidebar</TooltipContent>
    </Tooltip>
  )

  const handleSearch = (query: string) => {
    const value = query.trim()
    if (!value) return

    setDropdownOpen(false)
    router.push(`/search?query=${encodeURIComponent(value)}`)
  }

  return (
    <PrimitiveHeader
      mode="dashboard"
      user={user ?? visitor}
      auth={auth}
      nav={{
        main: mainSidebar.navDropdown,
        secondary: mainSidebar.navSignal,
        navigation: headerNavigation,
      }}
      right={
        searching ? (
          <>
            <Button
              type="submit"
              form="header-search-form"
              variant="outline"
              size="icon"
              aria-label="Search"
            >
              <Search />
            </Button>
            <NavUser
              user={user ?? visitor}
              auth={auth}
              nav={{ main: mainSidebar.navDropdown, secondary: mainSidebar.navSignal }}
              type="navbar"
              side="bottom"
              align="end"
              size="icon"
            />
          </>
        ) : undefined
      }
      left={
        searching ? (
          <HeaderSearchForm
            formId="header-search-form"
            className="flex min-w-0 flex-1 items-center gap-2"
            initialQuery={query}
            label="Search videos"
            onQueryChange={(value) => { setQuery(value); setDropdownOpen(true); }}
            onSearch={handleSearch}
            before={<Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Close search"
              onClick={() => {
                setDropdownOpen(false)
                setSearching(false)
              }}
            >
              <X className="size-4" />
            </Button>}
            resultsRef={searchBoxRef}
            inputProps={{ ref: inputRef, type: "text", inputMode: "search", placeholder: "Search videos...",
              autoComplete: "off", onFocus: () => setDropdownOpen(true) }}
            results={dropdownOpen ? (
                <div className="absolute inset-x-0 top-full z-50 mt-2 max-h-[298px] overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md">
                  {!debouncedQuery ? (
                    <p className="px-3 py-2 text-sm text-muted-foreground">
                      Type to search videos, channels, tags, movies and series.
                    </p>
                  ) : suggestions.isLoading || suggestions.isFetching ? (
                    <p className="px-3 py-2 text-sm text-muted-foreground">
                      Searching...
                    </p>
                  ) : suggestions.data?.data.length ? (
                    suggestions.data.data.map((result) => (
                      <Link
                        key={`${result.type}-${result.id}`}
                        href={getSearchResultHref(result)}
                        className="block h-9 truncate whitespace-nowrap rounded-sm px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
                        onClick={() => setDropdownOpen(false)}
                      >
                        {result.title}
                      </Link>
                    ))
                  ) : (
                    <p className="px-3 py-2 text-sm text-muted-foreground">
                      No results found.
                    </p>
                  )}
                </div>
              ) : null}
          />
        ) : (
          <div className="flex items-center gap-2">
            <Link href="/" aria-label="Gorth Video home">
              <AppBrand />
            </Link>
            {trigger}
            <Tooltip>
              <TooltipTrigger
                render={
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Open search"
                    onClick={() => setSearching(true)}
                  />
                }
              >
                <Search className="size-4" />
              </TooltipTrigger>
              <TooltipContent side="bottom">Search</TooltipContent>
            </Tooltip>
          </div>
        )
      }
    />
  )
}

export function Header({ mode = "dashboard", sidebarTrigger }: HeaderProps) {
  return mode === "navbar" ? (
    <NavbarHeader />
  ) : (
    <DashboardHeader sidebarTrigger={sidebarTrigger} />
  )
}
