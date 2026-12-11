"use client"

import { useEffect, useId } from "react"
import { useForm } from "@gorth-com/primitive/cores/tanstack/form"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field"
import { Textarea } from "@gorth-com/primitive/default/textarea"
import { commentFormSchema } from "@/schemas/comment-form"
import type { ReactNode } from "react"

export function CommentForm({
  value,
  placeholder,
  submitting,
  onValueChange,
  onSubmit,
  children,
}: {
  value: string
  placeholder: string
  submitting: boolean
  onValueChange: (value: string) => void
  onSubmit?: () => void | Promise<void>
  children: ReactNode
}) {
  const id = useId()
  const form = useForm({
    defaultValues: { content: value },
    validators: { onSubmit: commentFormSchema },
    onSubmit: async () => {
      if (!submitting) await onSubmit?.()
    },
  })

  useEffect(() => {
    if (form.getFieldValue("content") !== value) form.reset({ content: value })
  }, [form, value])

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <FieldGroup>
        <form.Field name="content">
          {(field) => {
            const invalid =
              field.state.meta.isTouched && !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={id} className="sr-only">
                  Comment
                </FieldLabel>
                <Textarea
                  id={id}
                  name={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => {
                    field.handleChange(event.target.value)
                    onValueChange(event.target.value)
                  }}
                  aria-invalid={invalid}
                  placeholder={placeholder}
                  className="min-h-24 resize-y"
                  maxLength={10_000}
                />
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>
      </FieldGroup>
      {children}
    </form>
  )
}
