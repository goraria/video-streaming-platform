export const healthServices = [
  "notify",
  "resource",
  "discovery",
  "payment",
  "billing",
  "media",
  "insight",
  "commerce",
] as const;

export type HealthService = (typeof healthServices)[number];

export function serviceHealthPath(service: HealthService) {
  return `/external/${service}/health`;
}
