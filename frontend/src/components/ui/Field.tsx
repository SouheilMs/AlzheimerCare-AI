import type { HTMLInputTypeAttribute } from 'react'
import { cn } from './cn'

interface FieldProps {
  id: string
  label: string
  value: string
  onChange?: (value: string) => void
  error?: string
  maxLength?: number
  readOnly?: boolean
  multiline?: boolean
  type?: HTMLInputTypeAttribute
  placeholder?: string
}

export const Field = ({
  id,
  label,
  value,
  onChange,
  error,
  maxLength,
  readOnly = false,
  multiline = false,
  type = 'text',
  placeholder,
}: FieldProps) => {
  const fieldClassName = cn(
    'mt-1 block min-h-11 w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm text-text focus-ring read-only:bg-page',
    error && 'border-brand-rose',
  )

  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-text">
        {label}
      </label>
      {multiline ? (
        <textarea
          id={id}
          value={value}
          placeholder={placeholder}
          maxLength={maxLength}
          readOnly={readOnly}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={fieldClassName}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        />
      ) : (
        <input
          id={id}
          value={value}
          type={type}
          placeholder={placeholder}
          maxLength={maxLength}
          readOnly={readOnly}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={fieldClassName}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        />
      )}
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-brand-rose" aria-live="polite">
          {error}
        </p>
      )}
    </div>
  )
}
