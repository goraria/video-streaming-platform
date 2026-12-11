"use client";

import Link from "next/link";
import { ChevronRight } from "@gorth-com/primitive/cores/lucide";
import { Item, ItemActions, ItemContent, ItemMedia, ItemTitle } from "@gorth-com/primitive/default/item";
import { serviceSettingsNavigation } from "@/utils/settings-navigation";

export function SettingsServices({ administration = false }: { administration?: boolean }) {
  return (
    <section className="flex flex-col gap-4" aria-label="Platform services">
      <h2 className="text-lg font-medium">Platform services</h2>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {serviceSettingsNavigation.map(({ title, url: settingsUrl, icon: Icon }) => {
          const url = administration
            ? settingsUrl.replace("/settings/", "/admin/service/")
            : settingsUrl;
          return (
          <li key={url} className="min-w-0">
            <Item variant="outline" className="p-4" render={<Link href={url} />}>
              <ItemMedia variant="icon"><Icon /></ItemMedia>
              <ItemContent><ItemTitle>{title}</ItemTitle></ItemContent>
              <ItemActions><ChevronRight aria-hidden="true" /></ItemActions>
            </Item>
          </li>
          );
        })}
      </ul>
    </section>
  );
}
