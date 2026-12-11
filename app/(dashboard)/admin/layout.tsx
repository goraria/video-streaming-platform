import type { ReactNode } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { RoleDashboardShell } from "@/layouts/role-dashboard-shell";
import { rawReadAppIdentity } from "@/models/session";
import { canManageApplication } from "@/utils/admin-access";

export default async function AdminLayout({ children }: { children: ReactNode }) {
  const identity = await rawReadAppIdentity(await headers());
  if (!identity) redirect("/auth/sign-in");
  if (!canManageApplication(identity.user.role)) redirect("/");
  const defaultOpen = (await cookies()).get("sidebar_state")?.value !== "false";
  return <RoleDashboardShell role="admin" defaultOpen={defaultOpen}>{children}</RoleDashboardShell>;
}
