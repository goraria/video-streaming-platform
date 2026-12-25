"use client"

import { DatePickerInput } from "@/components/shared/date-picker"
import { useId } from "react"
import {
  useForm,
  type StandardSchemaV1,
} from "@gorth-com/primitive/cores/tanstack/form"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field"
import { Input } from "@gorth-com/primitive/default/input"
import { NativeSelect } from "@gorth-com/primitive/default/native-select"
import { studioFormSchemas } from "@/schemas/studio-forms"

type Values = Record<string, string | File | null>

export function StudioEditorForm({
  kind,
  fields,
  submitLabel,
  disabled,
  onSubmit,
}: {
  kind: keyof typeof studioFormSchemas
  fields: readonly {
    name: string
    label: string
    type?: string
    placeholder?: string
    initial?: string
    options?: readonly { value: string; label: string }[]
    accept?: string
    required?: boolean
  }[]
  submitLabel: string
  disabled?: boolean
  onSubmit: (values: FormData) => void | Promise<void>
}) {
  const id = useId()
  const defaultValues: Values = Object.fromEntries(
    fields.map((field) => [
      field.name,
      field.type === "file"
        ? null
        : (field.initial ?? field.options?.[0]?.value ?? ""),
    ])
  )
  const form = useForm({
    defaultValues,
    // The field names come from the studio action config and are validated by that action's schema.
    validators: {
      onSubmit: studioFormSchemas[kind] as StandardSchemaV1<Values, unknown>,
    },
    onSubmit: async ({ value }) => {
      if (disabled) return
      const payload = new FormData()
      for (const [key, item] of Object.entries(value)) {
        if (item !== null) payload.append(key, item)
      }
      await onSubmit(payload)
    },
  })

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        <div className="flex flex-wrap items-end gap-3">
          {fields.map((definition) => (
            <form.Field key={definition.name} name={definition.name}>
              {(field) => {
                const inputId = id + definition.name
                const invalid =
                  field.state.meta.isTouched && !field.state.meta.isValid
                const value =
                  typeof field.state.value === "string" ? field.state.value : ""
                return (
                  <Field data-invalid={invalid}>
                    <FieldLabel htmlFor={inputId}>
                      {definition.label}
                    </FieldLabel>
                    {definition.options ? (
                      <NativeSelect
                        id={inputId}
                        name={field.name}
                        value={value}
                        onBlur={field.handleBlur}
                        onChange={(event) =>
                          field.handleChange(event.target.value)
                        }
                        required={definition.required}
                        aria-invalid={invalid}
                      >
                        {definition.options.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </NativeSelect>
                    ) : definition.type === "date-time" ? (
                      <DatePickerInput
                        id={inputId}
                        name={field.name}
                        withTime
                        required={definition.required}
                        value={value}
                        onValueChange={field.handleChange}
                        onBlur={field.handleBlur}
                        aria-invalid={invalid}
                      />
                    ) : definition.type === "file" ? (
                      <Input
                        id={inputId}
                        name={field.name}
                        type="file"
                        required={definition.required}
                        accept={definition.accept}
                        onBlur={field.handleBlur}
                        aria-invalid={invalid}
                        onChange={(event) =>
                          field.handleChange(
                            event.currentTarget.files?.[0] ?? null
                          )
                        }
                      />
                    ) : (
                      <Input
                        id={inputId}
                        name={field.name}
                        value={value}
                        type={definition.type}
                        placeholder={definition.placeholder}
                        required={definition.required}
                        onBlur={field.handleBlur}
                        onChange={(event) =>
                          field.handleChange(event.target.value)
                        }
                        aria-invalid={invalid}
                      />
                    )}
                    {invalid && <FieldError errors={field.state.meta.errors} />}
                  </Field>
                )
              }}
            </form.Field>
          ))}
          <form.Subscribe selector={(state) => state.isSubmitting}>
            {(submitting) => (
              <Button type="submit" disabled={disabled || submitting}>
                {submitLabel}
              </Button>
            )}
          </form.Subscribe>
        </div>
      </FieldGroup>
    </form>
  )
}
