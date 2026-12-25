import type { z } from "@gorth-com/structure/cores/zod";
import type { platformServiceInputSchema, platformServiceOrderSchema } from "@/schemas/platform-service";

export type PlatformServiceInput = z.infer<typeof platformServiceInputSchema>;
export type PlatformServiceOrder = z.infer<typeof platformServiceOrderSchema>;

export interface PlatformService extends PlatformServiceInput {
  id: string;
  sortOrder: number;
}

export interface PlatformResource {
  key: string;
  identifier: string;
  environment: "local" | "production";
}

export function platformServiceAdminPath(endpoint: string) {
  return `/admin/service/config/${encodeURIComponent(endpoint)}`;
}
