"use client";

import Link from "next/link";
import { Button } from "@gorth-com/primitive/custom/button";
import { Badge } from "@gorth-com/primitive/custom/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@gorth-com/primitive/default/card";
import { Alert, AlertDescription } from "@gorth-com/primitive/default/alert";
import { Spinner } from "@gorth-com/primitive/default/spinner";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@gorth-com/primitive/default/table";
import { useExternalOrigin, useExternalOrigins } from "@/queries/external-origin";
import { ExternalOriginForm } from "@/components/form/external-origin";

const originsPath = "/admin/external-origin";

export function ExternalOriginList() {
  const origins = useExternalOrigins();
  return (
    <Card>
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <CardTitle>External origins</CardTitle>
            <CardDescription>Manage the HTTPS origins this app allows for external sources.</CardDescription>
          </div>
          <Button nativeButton={false} render={<Link href={originsPath + "/create"} />}>
            Add origin
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {origins.isPending && <Spinner aria-label="Loading external origins" />}
        {origins.isError && <OriginLoadError message={origins.error.message} retry={() => void origins.refetch()} />}
        {origins.data && (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Origin</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {origins.data.length === 0 && (
                <TableRow><TableCell colSpan={3} className="h-14 text-center">No external origins.</TableCell></TableRow>
              )}
              {origins.data.map((origin) => (
                <TableRow key={origin.id} className="h-14">
                  <TableCell className="break-all whitespace-normal">{origin.url}</TableCell>
                  <TableCell><Badge variant={origin.enabled ? "secondary" : "outline"}>{origin.enabled ? "Enabled" : "Disabled"}</Badge></TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" variant="outline" nativeButton={false}
                      aria-label={`Edit ${origin.url}`}
                      render={<Link href={`${originsPath}/edit/${origin.id}`} />}
                    >
                      Edit
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
}

export function EditExternalOrigin({ id }: { id: string }) {
  const origin = useExternalOrigin(id);
  if (origin.isPending) return <Spinner aria-label="Loading external origin" />;
  if (origin.isError) return <OriginLoadError message={origin.error.message} retry={() => void origin.refetch()} />;
  return <ExternalOriginForm key={id} origin={origin.data} />;
}

function OriginLoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <Alert variant="destructive">
      <AlertDescription className="flex flex-wrap items-center gap-3">
        {message}
        <Button size="sm" variant="outline" onClick={retry}>Retry</Button>
        <Button size="sm" variant="ghost" nativeButton={false} render={<Link href={originsPath} />}>Back to origins</Button>
      </AlertDescription>
    </Alert>
  );
}
