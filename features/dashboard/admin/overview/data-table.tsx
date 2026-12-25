"use client";

import * as React from "react";
import { DataTable, dataTableFeatures } from "@gorth-com/primitive/custom/data-table";
import { createColumnHelper } from "@gorth-com/primitive/cores/tanstack/table";
import { DragDropProvider, useDraggable, useDroppable } from "@gorth-com/primitive/cores/dnd-kit/react/index";
import {
  Area,
  AreaChart,
  CartesianGrid,
  XAxis,
} from "@gorth-com/primitive/cores/recharts";

import { useIsMobile } from "@gorth-com/primitive/hooks/use-mobile";
import { Badge } from "@gorth-com/primitive/custom/badge";
import { Button } from "@gorth-com/primitive/custom/button";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@gorth-com/primitive/default/chart";
import { Checkbox } from "@gorth-com/primitive/default/checkbox";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@gorth-com/primitive/custom/drawer";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@gorth-com/primitive/custom/dropdown";
import { Input } from "@gorth-com/primitive/default/input";
import { Label } from "@gorth-com/primitive/default/label";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@gorth-com/primitive/default/empty";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select";
import { Separator } from "@gorth-com/primitive/default/separator";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@gorth-com/primitive/custom/tabs";
import {
  GripVerticalIcon,
  CircleCheckIcon,
  LoaderIcon,
  EllipsisVerticalIcon,
  PlusIcon,
  TrendingUpIcon,
} from "@gorth-com/primitive/cores/lucide";
import type sections from "./data.json";
import { overviewDocumentChartConfig as chartConfig, overviewReviewerOptions as reviewerOptions, overviewViewOptions, overviewDocumentTypeOptions, overviewDocumentStatusOptions, overviewDocumentReviewerOptions } from "@/utils/renderer";

const columnHelper = createColumnHelper<typeof dataTableFeatures, Section>();

type Section = (typeof sections)[number];
type UpdateSection = (
  id: number,
  values: Partial<Pick<Section, "target" | "limit" | "reviewer">>,
) => void;

function DragHandle({ id }: { id: number }) {
  const { ref: setSource, handleRef } = useDraggable({ id });
  const { ref: setTarget, isDropTarget } = useDroppable({ id });
  const connectHandle = React.useCallback((button: HTMLButtonElement | null) => {
    const row = button?.closest("tr") ?? null;
    setSource(row);
    handleRef(button);
    setTarget(row);
  }, [setSource, handleRef, setTarget]);
  return (
    <Button
      ref={connectHandle}
      type="button"
      size="icon"
      variant={isDropTarget ? "secondary" : "ghost"}
      className="touch-none cursor-grab active:cursor-grabbing"
      aria-label={`Reorder ${id}`}
    >
      <GripVerticalIcon aria-hidden="true" />
    </Button>
  );
}

function createColumns(update: UpdateSection) {
  return columnHelper.columns([
    columnHelper.display({
      id: "drag", size: 60, enableHiding: false,
      header: () => null,
      cell: ({ row }) => <DragHandle id={row.original.id} />,
    }),
    columnHelper.display({
      id: "select", size: 52,
      header: ({ table }) => (
        <div className="flex items-center justify-center">
          <Checkbox
            checked={table.getIsAllPageRowsSelected()}
            indeterminate={
              table.getIsSomePageRowsSelected() &&
              !table.getIsAllPageRowsSelected()
            }
            onCheckedChange={(value) =>
              table.toggleAllPageRowsSelected(!!value)
            }
            aria-label="Select all"
          />
        </div>
      ),
      cell: ({ row }) => (
        <div className="flex items-center justify-center">
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(value) => row.toggleSelected(!!value)}
            aria-label="Select row"
          />
        </div>
      ),
      enableSorting: false,
      enableHiding: false,
    }),
    columnHelper.accessor("header", { size: 260,
      header: "Header",
      cell: ({ row }) => {
        return <TableCellViewer item={row.original} />;
      },
      enableHiding: false,
    }),
    columnHelper.accessor("type", {
      header: "Section Type",
      cell: ({ row }) => (
        <div className="w-32">
          <Badge variant="outline" className="px-1.5 text-muted-foreground">
            {row.original.type}
          </Badge>
        </div>
      ),
    }),
    columnHelper.accessor("status", {
      header: "Status",
      cell: ({ row }) => (
        <Badge variant="outline" className="px-1.5 text-muted-foreground">
          {row.original.status === "Done" ? (
            <CircleCheckIcon />
          ) : (
            <LoaderIcon />
          )}
          {row.original.status}
        </Badge>
      ),
    }),
    columnHelper.accessor("target", {
      header: () => <div className="w-full text-right">Target</div>,
      cell: ({ row }) => (
        <SectionNumber section={row.original} field="target" update={update} />
      ),
    }),
    columnHelper.accessor("limit", {
      header: () => <div className="w-full text-right">Limit</div>,
      cell: ({ row }) => (
        <SectionNumber section={row.original} field="limit" update={update} />
      ),
    }),
    columnHelper.accessor("reviewer", { size: 200,
      header: "Reviewer",
      cell: ({ row }) => {
        const isAssigned = row.original.reviewer !== "Assign reviewer";
        return isAssigned ? row.original.reviewer : (
          <>
            <Label htmlFor={`${row.original.id}-reviewer`} className="sr-only">
              Reviewer
            </Label>
            <Select<string>
              items={reviewerOptions}
              onValueChange={(value) => {
                if (value) update(row.original.id, { reviewer: value });
              }}
            >
              <SelectTrigger
                className="w-38 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate"
                size="sm"
                id={`${row.original.id}-reviewer`}
              >
                <SelectValue placeholder="Assign reviewer" />
              </SelectTrigger>
              <SelectContent align="end">
                <SelectGroup>
                  {reviewerOptions.map(({ label, value }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </>
        );
      },
    }),
    columnHelper.display({
      id: "actions", size: 64, enableHiding: false,
      cell: () => (
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <Button
                variant="ghost"

                size="icon"
              />
            }
          >
            <EllipsisVerticalIcon />
            <span className="sr-only">Open menu</span>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-32">
            <DropdownMenuGroup>
              <DropdownMenuItem disabled>Edit</DropdownMenuItem>
              <DropdownMenuItem disabled>Make a copy</DropdownMenuItem>
              <DropdownMenuItem disabled>Favorite</DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem variant="destructive" disabled>
                Delete
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    }),
  ]);
}

function SectionNumber({
  section,
  field,
  update,
}: {
  section: Section;
  field: "target" | "limit";
  update: UpdateSection;
}) {
  return (
    <Input
      aria-label={field === "target" ? "Target" : "Limit"}
      inputMode="numeric"
      className="h-8 w-16 text-right"
      defaultValue={section[field]}
      onBlur={(event) => {
        const value = event.currentTarget.value.trim();
        if (/^\d+$/.test(value)) update(section.id, { [field]: value });
        else event.currentTarget.value = section[field];
      }}
      onKeyDown={(event) => {
        if (event.key === "Enter") event.currentTarget.blur();
      }}
    />
  );
}

export function OverviewTable({ data: initialData }: { data: Section[] }) {
  const [data, setData] = React.useState(() => initialData);
  const update = React.useCallback<UpdateSection>((id, values) => {
    setData((current) =>
      current.map((section) =>
        section.id === id ? { ...section, ...values } : section,
      ),
    );
  }, []);
  const columns = React.useMemo(() => createColumns(update), [update]);
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 10,
  });
  const [view, setView] = React.useState("outline");
  const start = pagination.pageIndex * pagination.pageSize;
  const page = React.useMemo(() => data.slice(start, start + pagination.pageSize), [data, start, pagination.pageSize]);
  return (
    <Tabs
      value={view}
      onValueChange={setView}
      className="w-full flex-col justify-start gap-6"
    >
      <div className="flex items-center justify-between gap-2">
        <Label htmlFor="view-selector" className="sr-only">
          View
        </Label>
        <Select
          value={view}
          onValueChange={(value) => {
            if (value) setView(value);
          }}
          items={overviewViewOptions}
        >
          <SelectTrigger
            className="flex w-fit @4xl/main:hidden"
            size="sm"
            id="view-selector"
          >
            <SelectValue placeholder="Select a view" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {overviewViewOptions.map(({ value, label }) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <TabsList className="hidden **:data-[slot=badge]:size-5 **:data-[slot=badge]:rounded-full **:data-[slot=badge]:bg-muted-foreground/30 **:data-[slot=badge]:px-1 @4xl/main:flex">
          <TabsTrigger value="outline">Outline</TabsTrigger>
          <TabsTrigger value="past-performance">
            Past Performance <Badge variant="secondary">3</Badge>
          </TabsTrigger>
          <TabsTrigger value="key-personnel">
            Key Personnel <Badge variant="secondary">2</Badge>
          </TabsTrigger>
          <TabsTrigger value="focus-documents">Focus Documents</TabsTrigger>
        </TabsList>
        <Button variant="outline" disabled>
          <PlusIcon />
          <span className="hidden lg:inline">Add Section</span>
          <span className="sr-only lg:hidden">Add Section</span>
        </Button>
      </div>
      <TabsContent value="outline" className="min-w-0">
        <DragDropProvider onDragEnd={({ canceled, operation: { source, target } }) => {
          if (canceled || !source || !target || source.id === target.id) return;
          setData((current) => {
            const from = current.findIndex((row) => row.id === source.id);
            const to = current.findIndex((row) => row.id === target.id);
            if (from < 0 || to < 0) return current;
            const next = [...current];
            next.splice(to, 0, ...next.splice(from, 1));
            return next;
          });
        }}>
          <DataTable
            inset
            columns={columns}
            data={page}
            getRowId={(row) => String(row.id)}
            rowCount={data.length}
            pagination={pagination}
            onPaginationChange={setPagination}
            labels={{ toggle: "Columns" }}
            onToggle={() => {}}
          />
        </DragDropProvider>
      </TabsContent>
      {overviewViewOptions.slice(1).map(({ value, label }) => (
        <TabsContent key={value} value={value}>
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyTitle>{label}</EmptyTitle>
              <EmptyDescription>No sample entries.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </TabsContent>
      ))}
    </Tabs>
  );
}
const chartData = [
  {
    month: "January",
    desktop: 186,
    mobile: 80,
  },
  {
    month: "February",
    desktop: 305,
    mobile: 200,
  },
  {
    month: "March",
    desktop: 237,
    mobile: 120,
  },
  {
    month: "April",
    desktop: 73,
    mobile: 190,
  },
  {
    month: "May",
    desktop: 209,
    mobile: 130,
  },
  {
    month: "June",
    desktop: 214,
    mobile: 140,
  },
];
function TableCellViewer({ item }: { item: Section }) {
  const isMobile = useIsMobile();
  return (
    <Drawer swipeDirection={isMobile ? "down" : "right"}>
      <DrawerTrigger
        render={
          <Button
            variant="link"
            className="w-fit px-0 text-left text-foreground"
          />
        }
      >
        {item.header}
      </DrawerTrigger>
      <DrawerContent>
        <DrawerHeader className="gap-1">
          <DrawerTitle>{item.header}</DrawerTitle>
          <DrawerDescription>
            Showing total visitors for the last 6 months
          </DrawerDescription>
        </DrawerHeader>
        <div className="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
          {!isMobile && (
            <>
              <ChartContainer config={chartConfig}>
                <AreaChart
                  accessibilityLayer
                  data={chartData}
                  margin={{
                    left: 0,
                    right: 10,
                  }}
                >
                  <CartesianGrid vertical={false} />
                  <XAxis
                    dataKey="month"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    tickFormatter={(value) => value.slice(0, 3)}
                    hide
                  />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent indicator="dot" />}
                  />
                  <Area
                    dataKey="mobile"
                    type="natural"
                    fill="var(--color-mobile)"
                    fillOpacity={0.6}
                    stroke="var(--color-mobile)"
                    stackId="a"
                  />
                  <Area
                    dataKey="desktop"
                    type="natural"
                    fill="var(--color-desktop)"
                    fillOpacity={0.4}
                    stroke="var(--color-desktop)"
                    stackId="a"
                  />
                </AreaChart>
              </ChartContainer>
              <Separator />
              <div className="grid gap-2">
                <div className="flex gap-2 leading-none font-medium">
                  Trending up by 5.2% this month{" "}
                  <TrendingUpIcon className="size-4" />
                </div>
                <div className="text-muted-foreground">
                  Sample visitor counts across mobile and desktop.
                </div>
              </div>
              <Separator />
            </>
          )}
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-3">
              <Label htmlFor="header">Header</Label>
              <Input id="header" value={item.header} readOnly />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-3">
                <Label htmlFor="type">Type</Label>
                <Select
                  disabled
                  defaultValue={item.type}
                  items={overviewDocumentTypeOptions}
                >
                  <SelectTrigger id="type" className="w-full">
                    <SelectValue placeholder="Select a type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {overviewDocumentTypeOptions.map(({ value, label }) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex flex-col gap-3">
                <Label htmlFor="status">Status</Label>
                <Select
                  disabled
                  defaultValue={item.status}
                  items={overviewDocumentStatusOptions}
                >
                  <SelectTrigger id="status" className="w-full">
                    <SelectValue placeholder="Select a status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {overviewDocumentStatusOptions.map(({ value, label }) => (
                        <SelectItem key={value} value={value}>
                          {label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="flex flex-col gap-3">
                <Label htmlFor="target">Target</Label>
                <Input id="target" value={item.target} readOnly />
              </div>
              <div className="flex flex-col gap-3">
                <Label htmlFor="limit">Limit</Label>
                <Input id="limit" value={item.limit} readOnly />
              </div>
            </div>
            <div className="flex flex-col gap-3">
              <Label htmlFor="reviewer">Reviewer</Label>
              <Select
                disabled
                defaultValue={item.reviewer}
                items={overviewDocumentReviewerOptions}
              >
                <SelectTrigger id="reviewer" className="w-full">
                  <SelectValue placeholder="Select a reviewer" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {overviewDocumentReviewerOptions.map(({ value, label }) => (
                      <SelectItem key={value} value={value}>
                        {label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>
        <DrawerFooter>
          <DrawerClose render={<Button variant="outline" />}>Done</DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
