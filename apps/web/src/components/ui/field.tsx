import { FilePicker } from './file-picker';
import type { ComponentProps, ReactNode } from 'react';
import { AlertCircle } from 'lucide-react';
import { clsx } from 'clsx';

interface FieldProps {
  id: string;
  label: string;
  required?: boolean;
  optional?: boolean;
  error?: string;
  hint?: string;
  labelRight?: ReactNode;
}

export function Field({
  id,
  label,
  required,
  optional,
  error,
  hint,
  labelRight,
  children,
}: FieldProps & { children: ReactNode }) {
  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label
          htmlFor={id}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-text"
        >
          {label}
          {required && <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary" />}
        </label>
        {optional && <span className="text-xs text-text-muted">optional</span>}
        {labelRight}
      </div>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          role="alert"
          className="flex items-start gap-1.5 text-xs font-medium text-danger"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  );
}

type ControlProps = FieldProps & { className?: string; 'aria-describedby'?: string };

function fieldProps<T extends ControlProps>({
  id,
  label,
  required,
  optional,
  error,
  hint,
  labelRight,
  className,
  'aria-describedby': describedBy,
  ...rest
}: T) {
  const description = [describedBy, hint && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean)
    .join(' ');
  return {
    wrapper: { id, label, required, optional, error, hint, labelRight },
    control: {
      id,
      required,
      'aria-invalid': Boolean(error),
      'aria-describedby': description || undefined,
      className: clsx(
        'block w-full min-w-0 rounded-md border bg-surface-low text-md-body-lg text-text placeholder:text-text-muted transition-colors',
        error
          ? 'border-danger'
          : 'border-control enabled:hover:border-text focus:border-primary disabled:opacity-60',
        className,
      ),
    },
    rest,
  };
}

export type InputProps = FieldProps & ComponentProps<'input'> & { endAction?: ReactNode };

export function Input({ endAction, ...props }: InputProps) {
  const { wrapper, control, rest } = fieldProps(props);
  if (rest.type === 'file')
    return (
      <Field {...wrapper}>
        <FilePicker {...rest} {...control} className={props.className} />
      </Field>
    );
  return (
    <Field {...wrapper}>
      <div className="relative">
        <input
          {...rest}
          {...control}
          className={clsx(control.className, 'h-14 pl-3.5', endAction ? 'pr-14' : 'pr-3.5')}
        />
        {endAction}
      </div>
    </Field>
  );
}

export function Select(props: FieldProps & ComponentProps<'select'>) {
  const { wrapper, control, rest } = fieldProps(props);
  return (
    <Field {...wrapper}>
      <select {...rest} {...control} className={clsx(control.className, 'h-14 px-3.5')} />
    </Field>
  );
}

export function Textarea(props: FieldProps & ComponentProps<'textarea'>) {
  const { wrapper, control, rest } = fieldProps(props);
  return (
    <Field {...wrapper}>
      <textarea {...rest} {...control} className={clsx(control.className, 'h-auto px-3.5 py-3')} />
    </Field>
  );
}
