'use client';
import { MotionButton } from '@/components/ui/motion-controls';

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
        <MotionButton
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={`${visible ? 'Hide' : 'Show'} ${String(props.label).toLowerCase()}`}
          aria-controls={props.id}
          disabled={props.disabled}
          className="absolute inset-y-0 right-0 my-auto grid h-12 w-12 place-items-center rounded-md text-text-muted hover:text-text"
        >
          <Icon className="h-4 w-4" aria-hidden="true" />
        </MotionButton>
      }
    />
  );
}
