"use client";

import type { ReactNode } from "react";
import { AppSidebar } from "@gorth-com/primitive/dashboard/app-sidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@gorth-com/primitive/custom/sidebar";
import { Header } from "@gorth-com/primitive/layouts/header";
import { useAuth } from "@/hooks/use-auth";
import { adminSidebar, roleSidebars } from "@/utils/constant";
import { usePlatformServices } from "@/queries/platform-service";
import { platformServiceAdminPath } from "@/utils/platform-service";

export function RoleDashboardShell({
  children,
  role,
  defaultOpen,
}: {
  children: ReactNode;
  role: "admin" | "user" | "vice";
  defaultOpen: boolean;
}) {
  const auth = useAuth();
  const services = usePlatformServices(role === "admin");
  const sidebar = role === "admin" ? adminSidebar : roleSidebars[role];
  const navMain = sidebar.navMain.map((item) => item.url === "/admin/service"
    ? {
      ...item,
      url: "#",
      items: [
        { title: "All services", url: "/admin/service" },
        ...(services.data ?? []).filter(({ enabled }) => enabled)
          .map(({ name, endpoint }) => ({ title: name, url: platformServiceAdminPath(endpoint) })),
      ],
    }
    : item);
  const user = {
    name: auth.account?.name ?? "",
    email: auth.account?.email ?? "",
    avatar: auth.account?.image ?? "",
  };

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar data={{ ...sidebar, user, navMain }} auth={auth} />
      <SidebarInset className="min-w-0">
        <Header
          mode="dashboard"
          auth={auth}
          user={user}
          nav={{ main: sidebar.navDropdown, secondary: sidebar.navSignal }}
          left={<SidebarTrigger aria-label="Toggle sidebar" />}
        />
        <main className="container mx-auto flex w-full min-w-0 flex-1 flex-col gap-6 p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
