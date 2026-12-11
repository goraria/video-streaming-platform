import type { ReactNode } from "react";
import { cookies } from "next/headers";
import { SettingsShell } from "@/layouts/settings-shell";

export default async function Layout({ children }: { children: ReactNode }) {
  const defaultOpen = (await cookies()).get("sidebar_state")?.value !== "false";
  return <SettingsShell defaultOpen={defaultOpen}>{children}</SettingsShell>;
}
