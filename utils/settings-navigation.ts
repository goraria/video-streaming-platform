import { isAbsoluteHttpUrl, normalizeOrigin } from "@gorth-com/structure/utils/formatter";
import { authUrl } from "@/utils/environment";
import { BadgeCheck, Bell, Bolt, ChartBar, CreditCard, Database, FileBox, Home, Images, LayoutDashboard, Receipt, Search, Store } from "@gorth-com/primitive/cores/lucide";

const dashboard = { title: "Dashboard", url: "/dashboard", icon: LayoutDashboard, isActive: false };
const settings = { title: "Settings", url: "/settings", icon: Bolt, isActive: false };

export const secondary = [
  { title: "Home", url: "/", icon: Home, isActive: false },
  dashboard,
  settings,
  { title: "Demo", url: "/demo", icon: FileBox, isActive: false },
];

const accountOrigin = (isAbsoluteHttpUrl(authUrl) && normalizeOrigin(authUrl)) || "https://gorth-auth.vercel.app";

export const tertiary = [
  { title: "Account", url: new URL("/settings", accountOrigin).href, icon: BadgeCheck },
  dashboard,
  settings,
];

export const serviceSettingsNavigation = [
  { title: "Notification", url: "/settings/notification", icon: Bell },
  { title: "Resource", url: "/settings/resource", icon: Database },
  { title: "Discovery", url: "/settings/discovery", icon: Search },
  { title: "Payment", url: "/settings/payment", icon: CreditCard },
  { title: "Billing", url: "/settings/billing", icon: Receipt },
  { title: "Media", url: "/settings/media", icon: Images },
  { title: "Insight", url: "/settings/insight", icon: ChartBar },
  { title: "Commerce", url: "/settings/commerce", icon: Store },
] as const;
