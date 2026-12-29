import type { ComponentProps } from 'react';

// Preserve native validation, form submission, refs and browser pickers.
export function MotionButton(props: ComponentProps<'button'>) {
  return <button data-motion-action="" {...props} />;
}
export function MotionInput(props: ComponentProps<'input'>) {
  return <input {...props} data-motion-field="" />;
}
export function MotionSelect(props: ComponentProps<'select'>) {
  return <select {...props} data-motion-field="" />;
}
export function MotionTextarea(props: ComponentProps<'textarea'>) {
  return <textarea {...props} data-motion-field="" />;
}
export function MotionDetails(props: ComponentProps<'details'>) {
  return <details data-motion-disclosure="" {...props} />;
}
