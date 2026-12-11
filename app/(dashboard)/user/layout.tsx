import type { ReactNode } from "react";
import { RoleDashboard } from "@/layouts/role-dashboard";

export default function Layout({ children }: { children: ReactNode }) {
  return <RoleDashboard role="user">{children}</RoleDashboard>;
}
