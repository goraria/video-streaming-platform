"use client";

import { useCallback, useRef, useState } from "react";
import { Badge } from "@gorth-com/primitive/custom/badge";
import { Button } from "@gorth-com/primitive/custom/button";
import { DataTable, dataTableFeatures } from "@gorth-com/primitive/custom/data-table";
import { DragDropProvider, useDraggable, useDroppable } from "@gorth-com/primitive/cores/dnd-kit/react/index";
import { GripVertical, Pencil, Trash2 } from "@gorth-com/primitive/cores/lucide";
import { useQueryClient } from "@gorth-com/primitive/cores/tanstack/query";
import type { ColumnDef } from "@gorth-com/primitive/cores/tanstack/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@gorth-com/primitive/default/alert-dialog";
import {
  Dialog,
} from "@gorth-com/primitive/default/dialog";
import {
  platformServicesQueryKey, useDeletePlatformService, usePlatformServices,
  useReorderPlatformServices,
} from "@/queries/platform-service";
import { PlatformServiceForm } from "@/components/form/platform-service";
import type { PlatformService } from "@/utils/platform-service";

function ServiceDragHandle({ service, disabled }: { service: PlatformService; disabled: boolean }) {
  const { ref: setSource, handleRef } = useDraggable({ id: service.id, disabled });
  const { ref: setTarget, isDropTarget } = useDroppable({ id: service.id, disabled });
  const connectHandle = useCallback((button: HTMLButtonElement | null) => {
    const row = button?.closest("tr") ?? null;
    setSource(row);
    handleRef(button);
    setTarget(row);
  }, [setSource, handleRef, setTarget]);
  return (
    <Button
      ref={connectHandle}
      type="button"
      size="icon-sm"
      variant={isDropTarget ? "secondary" : "ghost"}
      className="touch-none cursor-grab active:cursor-grabbing"
      disabled={disabled}
      aria-label={`Reorder ${service.name}`}
    >
      <GripVertical aria-hidden="true" />
    </Button>
  );
}

const emptyServices: PlatformService[] = [];

export function PlatformServicesTable({ endpoint }: { endpoint?: string }) {
  const services = usePlatformServices(true);
  const cache = useQueryClient();
  const [move, moving] = useReorderPlatformServices();
  const [remove, removing] = useDeletePlatformService();
  const [editor, setEditor] = useState<PlatformService | "new" | null>(null);
  const [deletion, setDeletion] = useState<PlatformService | null>(null);
  const [optimistic, setOptimistic] = useState<PlatformService[] | null>(null);
  const reorderPending = useRef(false);
  const rows = optimistic ?? services.data ?? emptyServices;
  const visibleRows = endpoint ? rows.filter((row) => row.endpoint === endpoint) : rows;

  async function reorder(source: string, target: string) {
    if (endpoint || reorderPending.current || source === target) return;
    const from = rows.findIndex(({ id }) => id === source);
    const to = rows.findIndex(({ id }) => id === target);
    if (from < 0 || to < 0) return;
    const next = [...rows];
    const [entry] = next.splice(from, 1);
    if (!entry) return;
    next.splice(to, 0, entry);
    reorderPending.current = true;
    setOptimistic(next);
    try {
      await move({ before: rows.map(({ id }) => id), after: next.map(({ id }) => id) }).unwrap();
    } catch {
      await cache.invalidateQueries({ queryKey: platformServicesQueryKey });
    } finally {
      reorderPending.current = false;
      setOptimistic(null);
    }
  }

  const columns: ColumnDef<typeof dataTableFeatures, PlatformService>[] = [
    {
      id: "drag",
      size: 52,
      header: () => <span className="sr-only">Reorder</span>,
      cell: ({ row }) => <ServiceDragHandle service={row.original} disabled={Boolean(endpoint) || moving.isPending || !!optimistic} />,
    },
    { accessorKey: "name", header: "Service" },
    { accessorKey: "endpoint", header: "Endpoint" },
    { accessorKey: "resourceIdentifier", header: "OAuth resource" },
    {
      accessorKey: "enabled", header: "Status",
      cell: ({ row }) => <Badge variant={row.original.enabled ? "secondary" : "outline"}>{row.original.enabled ? "Enabled" : "Disabled"}</Badge>,
    },
    {
      id: "actions",
      size: 96,
      header: () => <span className="sr-only">Actions</span>,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <Button size="icon-sm" variant="ghost" aria-label={`Edit ${row.original.name}`} onClick={() => setEditor(row.original)}>
            <Pencil aria-hidden="true" />
          </Button>
          <Button size="icon-sm" variant="destructive" aria-label={`Delete ${row.original.name}`} onClick={() => setDeletion(row.original)}>
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <>
      <DragDropProvider onDragEnd={({ canceled, operation }) => {
        const { source, target } = operation;
        if (!canceled && source && target) void reorder(String(source.id), String(target.id));
      }}>
        <DataTable
          columns={endpoint ? columns.slice(1) : columns}
          data={visibleRows}
          getRowId={(row) => row.id}
          rowCount={visibleRows.length}
          pageSizeOptions={[Math.max(visibleRows.length, 1)]}
          pagination={{ pageIndex: 0, pageSize: Math.max(visibleRows.length, 1) }}
          onPaginationChange={() => undefined}
          fluidColumn="resourceIdentifier"
          enableRowSelection={false}
          loading={services.isPending}
          emptyMessage={services.isError ? "Could not load the service list." : endpoint ? "Service not found." : "No services configured."}
          labels={{ add: "Add service" }}
          onCreate={endpoint ? undefined : () => setEditor("new")}
          onReload={() => void services.refetch()}
        />
      </DragDropProvider>
      <Dialog open={editor !== null} onOpenChange={(open) => { if (!open) setEditor(null); }}>
        {editor && <PlatformServiceForm service={editor === "new" ? undefined : editor} onClose={() => setEditor(null)} />}
      </Dialog>
      <AlertDialog open={deletion !== null} onOpenChange={(open) => { if (!open && !removing.isPending) setDeletion(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete service?</AlertDialogTitle>
            <AlertDialogDescription>Remove {deletion?.name} from this app’s service list.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={removing.isPending}>Cancel</AlertDialogCancel>
            <AlertDialogAction variant="destructive" disabled={removing.isPending} onClick={async () => {
              if (!deletion) return;
              try {
                await remove(deletion.id).unwrap();
                setDeletion(null);
              } catch {
                // The request's error toast displays the result.
              }
            }}>{removing.isPending ? "Deleting…" : "Delete"}</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
