'use client';

import React from 'react';
import { Check, Circle } from 'lucide-react';

interface PasswordChecklistProps {
  hasValidLength: boolean;
  hasUppercase: boolean;
  hasLowercase: boolean;
  hasNumber: boolean;
  hasSpecial: boolean;
  hasStartedTyping: boolean;
}

export function PasswordChecklist({
  hasValidLength,
  hasUppercase,
  hasLowercase,
  hasNumber,
  hasSpecial,
  hasStartedTyping,
}: PasswordChecklistProps) {
  const rules = [
    { label: '10 to 128 characters', met: hasValidLength },
    { label: 'Uppercase letter', met: hasUppercase },
    { label: 'Lowercase letter', met: hasLowercase },
    { label: 'Number', met: hasNumber },
    { label: 'Special character', met: hasSpecial },
  ];

  const metCount = rules.filter((r) => r.met).length;
  const pct = hasStartedTyping ? (metCount / rules.length) * 100 : 0;

  const barColor =
    metCount <= 2 ? 'bg-danger' : metCount <= 4 ? 'bg-auth-accent' : 'bg-success';

  return (
    <div className="space-y-2.5 pt-1" aria-live="polite">
      {/* Thin Strength Bar */}
      <div className="h-1 w-full overflow-hidden rounded-sm bg-auth-border">
        <div
          className={`h-full transition-all duration-200 motion-reduce:transition-none ${barColor}`}
          style={{ width: `${pct}%` }}
        />
      </div>

      {/* Inline Rules */}
      <ul className="grid grid-cols-1 gap-x-4 gap-y-1.5 sm:grid-cols-2 text-xs">
        {rules.map((rule) => (
          <li
            key={rule.label}
            className={`flex items-center gap-1.5 transition-colors ${
              rule.met ? 'font-medium text-success' : 'text-text-muted'
            }`}
          >
            {rule.met ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-success" aria-hidden="true" />
            ) : (
              <Circle className="h-2.5 w-2.5 shrink-0 text-text-muted/60" aria-hidden="true" />
            )}
            <span>{rule.label}<span className="sr-only">{rule.met ? ' met' : ' required'}</span></span>
          </li>
        ))}
      </ul>
    </div>
  );
}
