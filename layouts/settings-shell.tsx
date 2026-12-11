"use client";

import type { ReactNode } from "react";
import { AppSidebar } from "@gorth-com/primitive/dashboard/app-sidebar";
import { Header } from "@gorth-com/primitive/layouts/header";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@gorth-com/primitive/custom/sidebar";
import { useAuth } from "@/hooks/use-auth";
import { AuthGuard } from "@/layouts/guard";
import { settingsSidebar } from "@/utils/constant";

export function SettingsShell({ children, defaultOpen }: { children: ReactNode; defaultOpen: boolean }) {
  const auth = useAuth();
  const user = {
    name: auth.account?.name ?? "",
    email: auth.account?.email ?? "",
    avatar: auth.account?.image ?? "",
  };

  return (
    <AuthGuard redirectTo="/auth/sign-in">
      <SidebarProvider defaultOpen={defaultOpen}>
        <AppSidebar
          auth={auth}
          data={{
            ...settingsSidebar,
            user,
          }}
        />
        <SidebarInset className="min-w-0">
          <Header
            mode="dashboard"
            auth={auth}
            user={user}
            nav={{ main: settingsSidebar.navDropdown, secondary: settingsSidebar.navSignal }}
            left={
              <div className="flex items-center gap-3">
                <SidebarTrigger aria-label="Toggle sidebar" />
                <span className="text-sm font-medium">Settings</span>
              </div>
            }
          />
          <main className="container mx-auto flex w-full min-w-0 flex-1 flex-col gap-6 p-6">
            {children}
          </main>
        </SidebarInset>
      </SidebarProvider>
    </AuthGuard>
  );
}
