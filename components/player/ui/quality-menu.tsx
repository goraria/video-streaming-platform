import "@videojs/react/video/skin.css"
import { qualityText } from "@videojs/react/i18n/text/menu"
import { Menu } from "@videojs/react"
import { Text as TextPrimitive } from "@videojs/react"
import { SwitchesIcon as SwitchesIconPrimitive } from "@videojs/react/icons"
import { QualityRadioGroup } from "@videojs/react/ui/quality-radio-group"

import { MenuChevron } from "@/components/player/ui/menu-chevron"
import { RadioItem } from "@/components/player/ui/radio-item"

export type QualityMenuProps = Omit<Menu.RootProps, "children">

export function QualityMenu({ ...props }: QualityMenuProps = {}) {
  return (
    <Menu.Root {...props}>
      <QualityRadioGroup.Root>
        <Menu.Trigger
          className={
            "group/menu-trigger-item relative flex cursor-pointer select-none items-center gap-1.5 rounded-media-menu-item px-2 py-1.5 text-start whitespace-nowrap focus-ring-media media-highlighted:highlight-media focus-visible:outline-media-ring focus-visible:outline-offset-2 text-shadow-media transition-[background-color,color] duration-media-fast ease-in-out media-anchored:duration-media-instant media-anchored:media-highlighted:duration-media-slow justify-between tabular-nums text-inherit data-[availability=unavailable]:hidden data-[availability=unsupported]:hidden aria-disabled:pointer-events-none aria-disabled:cursor-not-allowed aria-disabled:opacity-50 media-anchored:data-highlighted:[anchor-name:--media-menu-item-highlight-anchor] media-anchored:media-highlighted:bg-transparent"
          }
        >
          <SwitchesIconPrimitive
            className={
              "shrink-0 drop-shadow-media-icon text-media-muted-foreground size-media-icon group-media-highlighted/menu-trigger-item:text-inherit"
            }
          />
          <TextPrimitive token={qualityText.key}>
            {qualityText.text}
          </TextPrimitive>
          <span
            className={
              "ms-auto inline-flex min-w-0 items-center gap-1 ps-2 text-current/65"
            }
          >
            <QualityRadioGroup.Value className={"max-w-24 truncate"} />
            <MenuChevron />
          </span>
        </Menu.Trigger>
        <Menu.Content
          className={
            "[anchor-scope:--media-menu-item-highlight-anchor] media-anchored:before:anchor-media-highlight media-anchored:has-data-[highlighted=]:before:duration-0 absolute max-h-[inherit] overflow-auto overscroll-none outline-hidden not-data-submenu:flex not-data-submenu:flex-col not-data-submenu:gap-0.5 transition-[translate,filter] duration-media-menu ease-out not-data-submenu:inset-x-1 not-data-submenu:top-1 not-data-submenu:data-[child-open]:-translate-x-full not-data-submenu:data-[child-open]:[&:dir(rtl)]:translate-x-full not-data-submenu:data-[child-open]:blur-media-hidden not-data-submenu:data-[child-open]:before:hidden data-submenu:inset-x-0 data-submenu:top-0 data-submenu:z-10 data-submenu:[max-height:inherit] data-submenu:p-1 data-submenu:media-transitioning:pointer-events-none data-submenu:media-transitioning:overflow-hidden data-submenu:media-transitioning:translate-x-full data-submenu:media-transitioning:[&:dir(rtl)]:-translate-x-full data-submenu:media-transitioning:blur-media-hidden"
          }
        >
          <Menu.Item
            className={
              "group/menu-back-item relative flex cursor-pointer select-none items-center gap-1.5 rounded-media-menu-item px-2 py-1.5 text-start whitespace-nowrap focus-ring-media media-highlighted:highlight-media focus-visible:outline-media-ring focus-visible:outline-offset-2 text-shadow-media transition-[background-color,color] duration-media-fast ease-in-out media-anchored:duration-media-instant media-anchored:media-highlighted:duration-media-slow mb-0.5 w-full"
            }
          >
            <MenuChevron back />
            <TextPrimitive token={qualityText.key}>
              {qualityText.text}
            </TextPrimitive>
          </Menu.Item>
          <Menu.Separator
            className={
              "my-1 block border-b border-media-border media-opaque:border-media-foreground/25 shadow-media-separator"
            }
          />
          <QualityRadioGroup.Options
            className={
              "flex [max-height:inherit] flex-col gap-0.5 [anchor-scope:--media-menu-item-highlight-anchor] media-anchored:before:anchor-media-highlight media-anchored:has-data-[highlighted=]:before:duration-0"
            }
            renderItem={(props, item) => (
              <RadioItem {...props}>
                <span>
                  <span>{item.label}</span>
                  {item.tier ? (
                    <sup
                      className={
                        "ps-0.5 pt-px text-media-xs font-semibold leading-none text-current/70"
                      }
                    >
                      {item.tier}
                    </sup>
                  ) : null}
                </span>
                {item.badge ? (
                  <span
                    className={
                      "rounded-media-control bg-media-accent px-1.5 text-media-xs font-semibold"
                    }
                  >
                    {item.badge}
                  </span>
                ) : null}
              </RadioItem>
            )}
          ></QualityRadioGroup.Options>
        </Menu.Content>
      </QualityRadioGroup.Root>
    </Menu.Root>
  )
}
