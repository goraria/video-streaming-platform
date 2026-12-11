"use client"

import { useId } from "react"
import { useForm } from "@gorth-com/primitive/cores/tanstack/form"
import { Button } from "@gorth-com/primitive/custom/button"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@gorth-com/primitive/custom/select"
import { DialogFooter } from "@gorth-com/primitive/default/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field"
import { Input } from "@gorth-com/primitive/default/input"
import { Spinner } from "@gorth-com/primitive/default/spinner"
import {
  playlistEditorFormSchema,
  type PlaylistEditorValues,
} from "@/schemas/playlist-form"
import { playlistVisibilityOptions as visibilityOptions } from "@/utils/renderer"



export function PlaylistEditorForm({
  creating,
  pending,
  error,
  onSubmit,
  onCancel,
}: {
  creating: boolean
  pending: boolean
  error?: string
  onSubmit: (value: PlaylistEditorValues) => Promise<unknown>
  onCancel: () => void
}) {
  const id = useId()
  const form = useForm({
    defaultValues: {
      name: "",
      visibility: "private",
      ids: "",
    } as PlaylistEditorValues,
    validators: { onSubmit: playlistEditorFormSchema(creating) },
    onSubmit: async ({ value }) => {
      if (!pending) await onSubmit(value)
    },
  })
  const textField = creating
    ? ({ name: "name", label: "Name" } as const)
    : ({ name: "ids", label: "Video IDs" } as const)

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        <form.Field name={textField.name}>
          {(field) => {
            const invalid =
              field.state.meta.isTouched && !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={id}>{textField.label}</FieldLabel>
                <Input
                  id={id}
                  value={field.state.value}
                  name={field.name}
                  onBlur={field.handleBlur}
                  onChange={(event) => field.handleChange(event.target.value)}
                  aria-invalid={invalid}
                  required={creating}
                  placeholder={
                    creating ? undefined : "Separate IDs with commas"
                  }
                />
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>
        {creating && (
          <form.Field name="visibility">
            {(field) => (
              <Field>
                <FieldLabel htmlFor={id + "-visibility"}>Visibility</FieldLabel>
                <Select
                  name={field.name}
                  value={field.state.value}
                  items={visibilityOptions}
                  onValueChange={(value) => {
                    if (value) field.handleChange(value)
                  }}
                >
                  <SelectTrigger
                    id={id + "-visibility"}
                    onBlur={field.handleBlur}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {visibilityOptions.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </Field>
            )}
          </form.Field>
        )}
      </FieldGroup>
      {error && <FieldError>{error}</FieldError>}
      <DialogFooter>
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={pending}>
          {pending && <Spinner data-icon="inline-start" />}
          {creating ? "Create playlist" : "Save order"}
        </Button>
      </DialogFooter>
    </form>
  )
}
