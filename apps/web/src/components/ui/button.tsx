import { MotionButton } from '@/components/ui/motion-controls';
import React from 'react';
import Link from 'next/link';
import { Loader2 } from 'lucide-react';
import { clsx } from 'clsx';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'tonal' | 'fab';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BASE_CLASSES =
  'md-action inline-flex items-center justify-center gap-2 font-semibold focus-visible:outline-offset-4 disabled:cursor-not-allowed disabled:opacity-50 text-center';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-foreground',
  tonal: 'bg-secondary-container text-on-secondary-container',
  fab: 'md-fab bg-primary-container text-on-primary-container',
  secondary: 'border border-control text-primary bg-surface',
  ghost: 'text-primary bg-transparent',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-10 px-4 text-md-label-md',
  md: 'min-h-11 px-5 text-md-label-lg',
  lg: 'min-h-14 px-7 text-md-title-md',
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  isLoading?: boolean;
  loadingText?: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  type = 'button',
  isLoading = false,
  loadingText,
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <MotionButton
      type={type}
      className={clsx(
        BASE_CLASSES,
        variant !== 'fab' && 'rounded-pill',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
      disabled={disabled || isLoading}
      aria-busy={isLoading || undefined}
    >
      {isLoading && (
        <Loader2 className="h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden="true" />
      )}
      {isLoading && loadingText ? loadingText : children}
    </MotionButton>
  );
}

export interface ButtonLinkProps extends React.ComponentPropsWithoutRef<typeof Link> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className = '',
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      className={clsx(
        BASE_CLASSES,
        variant !== 'fab' && 'rounded-pill',
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className,
      )}
      {...props}
    />
  );
}
