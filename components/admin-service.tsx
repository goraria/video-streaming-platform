import { Button } from "@gorth-com/primitive/custom/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@gorth-com/primitive/default/card";
import { ServiceHealth } from "@/components/service-health";
import type { HealthService } from "@/utils/service-health";

export function AdminService({ title, service, ssoUrl }: {
  title: string;
  service: HealthService;
  ssoUrl?: string;
}) {
  const registry = ssoUrl && URL.canParse(ssoUrl) ? new URL("/admin/oauth/resource", ssoUrl).href : undefined;

  return (
    <section className="flex min-w-0 flex-col gap-6">
      <h1 className="text-2xl font-semibold">{title}</h1>
      <Card>
        <CardHeader>
          <CardTitle>System configuration</CardTitle>
          <CardDescription>
            Manage the service audience, scopes and client access in the SSO OAuth registry.
            Provider and runtime settings are managed in the service&apos;s own deployment.
          </CardDescription>
        </CardHeader>
        {registry && (
          <CardContent className="flex flex-wrap gap-2">
            <Button variant="outline" nativeButton={false} render={<a href={registry} />}>
              Open OAuth resources
            </Button>
            <Button variant="outline" nativeButton={false} render={<a href={new URL("/admin/oauth/client", registry).href} />}>
              Open OAuth clients
            </Button>
          </CardContent>
        )}
      </Card>
      <ServiceHealth service={service} />
    </section>
  );
}
