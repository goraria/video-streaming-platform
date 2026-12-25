"use client";
import { useState } from "react";
import { DataTable } from "@gorth-com/primitive/custom/data-table";
import type { DataTableProps } from "@gorth-com/primitive/utils/interface";
import type { ExternalOrigin } from "@/modules/utils/interface";
import Link from "next/link";
import { Button } from "@gorth-com/primitive/custom/button";
import { Badge } from "@gorth-com/primitive/custom/badge";
import { Alert, AlertDescription } from "@gorth-com/primitive/default/alert";
import { Spinner } from "@gorth-com/primitive/default/spinner";
import { useExternalOrigin, useExternalOrigins } from "@/queries/external-origin";
import { ExternalOriginForm } from "@/components/form/external-origin";

const originsPath = "/admin/external-origin";

const columns: DataTableProps<ExternalOrigin>["columns"] = [
  { accessorKey: "url", header: "Origin", cell: ({ row }) => (
    <span className="break-all whitespace-normal">{row.original.url}</span>
  ) },
  { accessorKey: "enabled", header: "Status", cell: ({ row }) => (
    <Badge variant={row.original.enabled ? "secondary" : "outline"}>
      {row.original.enabled ? "Enabled" : "Disabled"}
    </Badge>
  ) },
  { id: "actions", size: 100, header: () => <span className="sr-only">Actions</span>, cell: ({ row }) => (
    <Button variant="outline" nativeButton={false} aria-label={`Edit ${row.original.url}`}
      render={<Link href={`${originsPath}/edit/${row.original.id}`} />}
    >
      Edit
    </Button>
  ) },
];

export function ExternalOriginList() {
  const origins = useExternalOrigins();
  const [pagination, setPagination] = useState({ pageIndex: 0, pageSize: 10 });
  const rows = origins.data ?? [];
  const start = pagination.pageIndex * pagination.pageSize;
  return (
    <section className="flex min-w-0 flex-col gap-6">
      <div>
        <h1 className="text-2xl font-semibold">External origins</h1>
        <p className="text-sm text-muted-foreground">Manage the HTTPS origins this app allows for external sources.</p>
      </div>
      {origins.isError ? (
        <OriginLoadError message={origins.error.message} retry={() => void origins.refetch()} />
      ) : (
        <DataTable
          inset
          columns={columns}
          data={rows.slice(start, start + pagination.pageSize)}
          rowCount={rows.length}
          getRowId={(row) => row.id}
          pagination={pagination}
          onPaginationChange={setPagination}
          enableRowSelection={false}
          fluidColumn="url"
          loading={origins.isPending}
          emptyMessage="No external origins."
          onReload={() => void origins.refetch()}
          render={
            <Button nativeButton={false} render={<Link href={originsPath + "/create"} />}>
              Add origin
            </Button>
          }
        />
      )}
    </section>
  );
}

export function EditExternalOrigin({ id }: { id: string }) {
  const origin = useExternalOrigin(id);
  return origin.isPending ? (
    <Spinner aria-label="Loading external origin" />
  ) : origin.isError ? (
    <OriginLoadError message={origin.error.message} retry={() => void origin.refetch()} />
  ) : (
    <ExternalOriginForm key={id} origin={origin.data} />
  );
}

function OriginLoadError({ message, retry }: { message: string; retry: () => void }) {
  return (
    <Alert variant="destructive">
      <AlertDescription className="flex flex-wrap items-center gap-3">
        {message}
        <Button variant="outline" onClick={retry}>Retry</Button>
        <Button variant="ghost" nativeButton={false} render={<Link href={originsPath} />}>Back to origins</Button>
      </AlertDescription>
    </Alert>
  );
}
