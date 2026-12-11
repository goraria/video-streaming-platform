"use client"

import { useId, type ComponentProps, type ReactNode } from "react"
import { useForm } from "@gorth-com/primitive/cores/tanstack/form"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@gorth-com/primitive/default/field"
import { Input } from "@gorth-com/primitive/default/input"
import { headerSearchFormSchema } from "@/schemas/header-search-form"

export function HeaderSearchForm({
  initialQuery,
  label,
  onQueryChange,
  onSearch,
  before,
  after,
  inputProps,
  formId,
  className,
  results,
  resultsRef,
}: {
  initialQuery: string
  label: string
  onQueryChange: (value: string) => void
  onSearch: (value: string) => void
  before?: ReactNode
  after?: ReactNode
  inputProps?: ComponentProps<typeof Input>
  formId?: string
  className?: string
  results?: ReactNode
  resultsRef?: React.Ref<HTMLDivElement>
}) {
  const id = useId()
  const form = useForm({
    defaultValues: { query: initialQuery },
    validators: { onSubmit: headerSearchFormSchema },
    onSubmit: ({ value }) => onSearch(value.query),
  })

  return (
    <form
      id={formId}
      role="search"
      className={className}
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      {before}
      <FieldGroup className="min-w-0 flex-1">
        <form.Field name="query">
          {(field) => {
            const invalid =
              field.state.meta.isTouched && !field.state.meta.isValid
            return (
              <Field data-invalid={invalid}>
                <FieldLabel htmlFor={id} className="sr-only">
                  {label}
                </FieldLabel>
                <div className="relative min-w-0" ref={resultsRef}>
                  <Input
                    {...inputProps}
                    id={id}
                    name={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    aria-invalid={invalid}
                    onChange={(event) => {
                      field.handleChange(event.target.value)
                      onQueryChange(event.target.value)
                    }}
                  />
                  {results}
                </div>
                {invalid && <FieldError errors={field.state.meta.errors} />}
              </Field>
            )
          }}
        </form.Field>
      </FieldGroup>
      {after}
    </form>
  )
}
