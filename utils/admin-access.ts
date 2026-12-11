export function canManageApplication(role: string | null | undefined) {
  return role === "admin" || role === "master";
}
export function canAccessRoleDashboard(role: string | null | undefined, dashboard: "user" | "vice") {
  return role === dashboard || role === "master";
}
