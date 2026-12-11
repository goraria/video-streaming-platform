"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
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
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@gorth-com/primitive/default/card"
import { Spinner } from "@gorth-com/primitive/default/spinner"
import { useSaveExternalOrigin } from "@/queries/external-origin"
import { externalOriginFormSchema } from "@/schemas/external-origin-form"
import type { ExternalOrigin } from "@/modules/utils/interface"

const originsPath = "/admin/external-origin"

export function ExternalOriginForm({
  origin,
}: { origin?: ExternalOrigin } = {}) {
  const save = useSaveExternalOrigin(origin?.id)
  const router = useRouter()
  const form = useForm({
    defaultValues: { url: origin?.url ?? "", enabled: origin?.enabled ?? true },
    validators: { onSubmit: externalOriginFormSchema },
    onSubmit: async ({ value }) => {
      try {
        await save.mutateAsync(value)
        router.push(originsPath)
      } catch {
        // The caller displays the server error in a toast.
      }
    },
  })

  return (
    <Card className="w-full max-w-2xl">
      <CardHeader>
        <CardTitle>
          {origin ? "Edit external origin" : "Add external origin"}
        </CardTitle>
        <CardDescription>
          Enter an HTTPS origin such as https://media.example.org.
        </CardDescription>
      </CardHeader>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void form.handleSubmit()
        }}
      >
        <CardContent className="pb-6">
          <FieldGroup>
            <form.Field name="url">
              {(field) => {
                const invalid =
                  field.state.meta.isTouched && !field.state.meta.isValid
                return (
                  <Field data-invalid={invalid}>
                    <FieldLabel htmlFor="external-origin-url">
                      Origin URL
                    </FieldLabel>
                    <Input
                      id="external-origin-url"
                      name={field.name}
                      type="url"
                      required
                      maxLength={2048}
                      value={field.state.value}
                      onBlur={field.handleBlur}
                      onChange={(event) =>
                        field.handleChange(event.target.value)
                      }
                      aria-invalid={invalid}
                      disabled={save.isPending}
                    />
                    {invalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
            <form.Field name="enabled">
              {(field) => (
                <Field orientation="horizontal">
                  <Checkbox
                    id="external-origin-enabled"
                    name={field.name}
                    checked={field.state.value}
                    onBlur={field.handleBlur}
                    onCheckedChange={(checked) =>
                      field.handleChange(checked === true)
                    }
                    disabled={save.isPending}
                  />
                  <FieldLabel htmlFor="external-origin-enabled">
                    Enabled
                  </FieldLabel>
                </Field>
              )}
            </form.Field>
          </FieldGroup>
        </CardContent>
        <CardFooter className="justify-end gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link href={originsPath} />}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending && <Spinner data-icon="inline-start" />}
            {origin ? "Save changes" : "Add origin"}
          </Button>
        </CardFooter>
      </form>
    </Card>
  )
}
