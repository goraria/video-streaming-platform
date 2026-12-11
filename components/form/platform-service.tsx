"use client"

import { useForm } from "@gorth-com/primitive/cores/tanstack/form"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field"
import { Input } from "@gorth-com/primitive/default/input"
import { Checkbox } from "@gorth-com/primitive/default/checkbox"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select"
import {
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@gorth-com/primitive/default/dialog"
import {
  usePlatformResources,
  useSavePlatformService,
} from "@/queries/platform-service"
import { platformServiceInputSchema } from "@/schemas/platform-service"
import type { PlatformService } from "@/utils/platform-service"

export function PlatformServiceForm({
  service,
  onClose,
}: {
  service?: PlatformService
  onClose: () => void
}) {
  const resources = usePlatformResources(true)
  const [save, saving] = useSavePlatformService()
  const listedItems = Array.from(
    new Map(
      (resources.data ?? []).map(({ key, identifier, environment }) => [
        identifier,
        { value: identifier, label: `${key} · ${environment} · ${identifier}` },
      ])
    ).values()
  )
  const items =
    service &&
    !listedItems.some(({ value }) => value === service.resourceIdentifier)
      ? [
          ...listedItems,
          {
            value: service.resourceIdentifier,
            label: service.resourceIdentifier,
          },
        ]
      : listedItems
  const isAvailable = (identifier: string, enabled: boolean) =>
    listedItems.some(({ value }) => value === identifier) ||
    Boolean(service && !enabled && identifier === service.resourceIdentifier)

  const form = useForm({
    defaultValues: {
      name: service?.name ?? "",
      endpoint: service?.endpoint ?? "",
      resourceIdentifier: service?.resourceIdentifier ?? "",
      enabled: service?.enabled ?? true,
    },
    validators: { onSubmit: platformServiceInputSchema },
    onSubmit: async ({ value }) => {
      if (!isAvailable(value.resourceIdentifier, value.enabled)) return
      try {
        await save({
          id: service?.id,
          input: platformServiceInputSchema.parse(value),
        }).unwrap()
        onClose()
      } catch {
        // The request's error toast displays the result.
      }
    },
  })

  return (
    <DialogContent className="sm:max-w-lg">
      <DialogHeader>
        <DialogTitle>{service ? "Edit service" : "Add service"}</DialogTitle>
        <DialogDescription>
          Choose a registered SSO resource and the endpoint this app will use.
        </DialogDescription>
      </DialogHeader>
      <form
        className="flex min-w-0 flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          void form.handleSubmit()
        }}
      >
        <FieldGroup>
          {(["name", "endpoint"] as const).map((name) => (
            <form.Field key={name} name={name}>
              {(field) => {
                const id = `platform-service-${name}`
                const invalid =
                  field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={invalid}>
                    <FieldLabel htmlFor={id}>
                      {name === "name" ? "Name" : "Endpoint"}
                    </FieldLabel>
                    <Input
                      id={id}
                      name={field.name}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      placeholder={
                        name === "endpoint" ? "notification" : undefined
                      }
                      aria-invalid={invalid}
                      required
                      maxLength={name === "name" ? 128 : 64}
                    />
                    {invalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
          ))}
          <form.Field name="resourceIdentifier">
            {(field) => {
              const invalid =
                field.state.meta.isTouched && !field.state.meta.isValid
              return (
                <Field data-invalid={invalid}>
                  <FieldLabel htmlFor="platform-service-resource">
                    OAuth resource
                  </FieldLabel>
                  <Select
                    items={items}
                    value={field.state.value || null}
                    name={field.name}
                    onValueChange={(value) => field.handleChange(value ?? "")}
                  >
                    <SelectTrigger
                      id="platform-service-resource"
                      className="w-full min-w-0"
                      onBlur={field.handleBlur}
                      aria-invalid={invalid}
                    >
                      <SelectValue
                        placeholder={
                          resources.isPending
                            ? "Loading SSO resources…"
                            : "Select a resource"
                        }
                      />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        {items.map(({ label, value }) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectGroup>
                    </SelectContent>
                  </Select>
                  {invalid && <FieldError errors={field.state.meta.errors} />}
                  {resources.isError && (
                    <Button
                      className="self-start"
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => void resources.refetch()}
                    >
                      Reload SSO resources
                    </Button>
                  )}
                </Field>
              )
            }}
          </form.Field>
          <form.Field name="enabled">
            {(field) => (
              <Field orientation="horizontal">
                <Checkbox
                  id="platform-service-enabled"
                  name={field.name}
                  checked={field.state.value}
                  onBlur={field.handleBlur}
                  onCheckedChange={(enabled) => field.handleChange(enabled)}
                />
                <FieldLabel htmlFor="platform-service-enabled">
                  Enabled
                </FieldLabel>
              </Field>
            )}
          </form.Field>
        </FieldGroup>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={saving.isPending}
            onClick={onClose}
          >
            Cancel
          </Button>
          <form.Subscribe
            selector={(state) => [state.values, state.isSubmitting] as const}
          >
            {([value, submitting]) => (
              <Button
                type="submit"
                disabled={
                  submitting ||
                  saving.isPending ||
                  !isAvailable(value.resourceIdentifier, value.enabled)
                }
              >
                {saving.isPending ? "Saving…" : "Save"}
              </Button>
            )}
          </form.Subscribe>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
