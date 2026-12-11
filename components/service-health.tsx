"use client";

import { useRef, useState } from "react";
import { Badge } from "@gorth-com/primitive/custom/badge";
import { Button } from "@gorth-com/primitive/custom/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card";
import { CodeBlock, CodeBlockContent } from "@gorth-com/primitive/default/code-block";
import { Spinner } from "@gorth-com/primitive/default/spinner";
import { useServiceHealth } from "@/queries/service-health";
import { healthServices, serviceHealthPath, type HealthService } from "@/utils/service-health";

interface HealthResult {
  status?: number;
  source?: unknown;
  body: unknown;
  duration: number;
}

export function ServiceHealth({ service }: { service?: HealthService } = {}) {
  const services = service ? [service] : healthServices;
  const { mutateAsync } = useServiceHealth();
  const running = useRef(false);
  const [pending, setPending] = useState(false);
  const [results, setResults] = useState<Partial<Record<HealthService, HealthResult>>>({});

  async function checkServices() {
    if (running.current) return;
    running.current = true;
    setPending(true);
    setResults({});

    try {
      await Promise.all(services.map(async (service) => {
        const started = performance.now();
        const result = await mutateAsync(service).catch(() => ({
          status: undefined,
          source: undefined,
          body: { error: "The app could not complete the request." },
        }));
        const duration = Math.round(performance.now() - started);
        setResults((previous) => ({ ...previous, [service]: { ...result, duration } }));
      }));
    } finally {
      running.current = false;
      setPending(false);
    }
  }

  return (
    <Card className="min-w-0 self-start">
      <CardHeader>
        <CardTitle>Service health</CardTitle>
        <CardDescription>
          {service ? "Check connectivity to this service." : "Check connectivity to the eight platform services."}
        </CardDescription>
        <CardAction>
          <Button type="button" disabled={pending} onClick={() => void checkServices()}>
            {pending && <Spinner data-icon="inline-start" aria-hidden="true" />}
            {pending ? "Fetching…" : "Fetch"}
          </Button>
        </CardAction>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-3" aria-busy={pending} aria-live="polite">
          {services.map((service) => {
            const result = results[service];
            const status = result?.status;
            const ok = status !== undefined && status >= 200 && status < 300;
            return (
              <li key={service} className="flex min-w-0 flex-col gap-2 rounded-lg border p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <code className="wrap-anywhere text-xs">GET {serviceHealthPath(service)}</code>
                  <Badge variant={result && !ok ? "destructive" : "secondary"}>
                    {status !== undefined
                      ? `HTTP ${status}`
                      : result ? "Request failed" : pending ? "Fetching…" : "Not fetched"}
                  </Badge>
                </div>
                {result && (
                  <>
                    <p className="text-xs text-muted-foreground">
                      {result.duration} ms
                      {result.source === "app" && " · App configuration"}
                      {result.source === "sso" && " · Via SSO"}
                    </p>
                    <CodeBlock size="sm">
                      <CodeBlockContent wrap className="max-h-72">
                        {typeof result.body === "string"
                          ? result.body
                          : JSON.stringify(result.body ?? null, null, 2)}
                      </CodeBlockContent>
                    </CodeBlock>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
