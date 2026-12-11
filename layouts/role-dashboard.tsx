import "server-only";

import type { ReactNode } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { RoleDashboardShell } from "@/layouts/role-dashboard-shell";
import { rawReadAppIdentity } from "@/models/session";
import { canAccessRoleDashboard } from "@/utils/admin-access";

export async function RoleDashboard({
  children,
  role,
}: {
  children: ReactNode;
  role: "user" | "vice";
}) {
  const identity = await rawReadAppIdentity(await headers());
  if (!identity) redirect("/auth/sign-in");
  if (!canAccessRoleDashboard(identity.user.role, role)) redirect("/dashboard");
  const defaultOpen = (await cookies()).get("sidebar_state")?.value !== "false";

  return <RoleDashboardShell role={role} defaultOpen={defaultOpen}>{children}</RoleDashboardShell>;
}
