'use client';

import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Input, type InputProps } from '@/components/ui/field';

export function PasswordInput(props: Omit<InputProps, 'type' | 'endAction'>) {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <Input
      {...props}
      type={visible ? 'text' : 'password'}
      endAction={
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={`${visible ? 'Hide' : 'Show'} ${String(props.label).toLowerCase()}`}
          aria-controls={props.id}
          disabled={props.disabled}
          className="absolute right-1.5 top-1.5 focus-visible:!outline-offset-1 grid h-11 w-11 place-items-center rounded-[calc(var(--radius-md)-6px)] hover:bg-primary-container text-text-muted hover:text-text"
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </button>
      }
    />
  );
}
