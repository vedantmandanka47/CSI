'use client';

import { useEffect, useRef, useState, type ComponentPropsWithoutRef } from 'react';
import './file-picker.css';

function FolderArt({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 80 68" className="upload-art" aria-hidden="true" focusable="false">
      <path
        fill="var(--color-primary-container)"
        d="M4 35C1 14 20 4 38 6c18 2 34 11 35 28s-16 29-33 29S7 56 4 35Z"
      />
      <path
        fill="var(--color-primary)"
        d="M10 22a6 6 0 0 1 6-6h13l7 7h22a5 5 0 0 1 5 5v21a6 6 0 0 1-6 6H17a6 6 0 0 1-6-6Z"
      />
      <g transform="rotate(-10 39 30)">
        <rect
          x="23"
          y="9"
          width="34"
          height="40"
          rx="5"
          fill="var(--color-surface)"
          stroke="var(--color-primary)"
          strokeWidth="1.6"
        />
        <path
          d="M30 18h12m-12 6h20m-20 6h16"
          fill="none"
          stroke="var(--color-primary)"
          opacity=".65"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </g>
      <path
        className="upload-folder-front"
        d="M11 34a4 4 0 0 1 4-5h19l5 4h23a4 4 0 0 1 4 5l-4 14a6 6 0 0 1-6 4H20a6 6 0 0 1-6-5Z"
        fill="var(--color-primary-container)"
        stroke="var(--color-primary)"
        strokeWidth="2"
      />
      <circle
        cx="60"
        cy="49"
        r="14"
        fill="var(--color-primary)"
        stroke="var(--color-surface-low)"
        strokeWidth="2"
      />
      <path
        d={filled ? 'M55 42h7l4 4v10H55ZM62 42v5h4' : 'M60 55V43m-5 5 5-5 5 5'}
        fill="none"
        stroke="var(--color-on-primary)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function fileSize(bytes: number) {
  if (bytes < 1024) return bytes + ' B';
  return bytes < 1048576 ? Math.ceil(bytes / 1024) + ' KB' : (bytes / 1048576).toFixed(1) + ' MB';
}

export function FilePicker({
  ready = true,
  onChange,
  accept,
  className,
  ...props
}: ComponentPropsWithoutRef<'input'> & { ready?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<Pick<File, 'name' | 'size'>>();
  const [drag, setDrag] = useState(false);
  const [revision, setRevision] = useState(0);
  const [fade, setFade] = useState(false);
  function removeSelection() {
    const control = input.current;
    if (!control || control.matches(':disabled')) return;
    control.value = '';
    // Notify the form's existing preview handler without calling a saved-file action.
    control.dispatchEvent(new Event('change', { bubbles: true }));
    control.focus({ preventScroll: true });
    if (control.required) control.reportValidity();
  }
  const kind =
    accept === 'application/pdf' ? 'PDF' : accept?.startsWith('image/') ? 'photo' : 'file';
  useEffect(() => {
    const control = input.current;
    const form = control?.form;
    if (!form) return;
    const sync = () => queueMicrotask(() => setFile(control.files?.[0]));
    const omitEmpty = (event: FormDataEvent) => {
      const name = control.name;
      if (!name || control.files?.length) return;
      const values = event.formData.getAll(name);
      if (values.length === 1 && values[0] instanceof File && !values[0].name)
        event.formData.delete(name);
    };
    form.addEventListener('reset', sync);
    form.addEventListener('formdata', omitEmpty);
    return () => {
      form.removeEventListener('reset', sync);
      form.removeEventListener('formdata', omitEmpty);
    };
  }, [ready]);
  return (
    <div
      className="upload-control"
      data-drag={drag || undefined}
      onPointerDownCapture={(event) => {
        event.currentTarget.dataset.pointer = 'true';
      }}
      onKeyDownCapture={(event) => {
        delete event.currentTarget.dataset.pointer;
      }}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget))
          delete event.currentTarget.dataset.pointer;
      }}
    >
      <div className="upload-surface" data-selected={!!file || undefined}>
        <FolderArt filled={!!file} />
        {file ? (
          <div
            key={revision}
            data-fade={fade || undefined}
            className="upload-details min-w-0 flex-1 text-sm"
          >
            <bdi className="block font-semibold [overflow-wrap:anywhere]">{file.name}</bdi>
            <span className="text-xs text-text-muted">{fileSize(file.size)}</span>
          </div>
        ) : (
          <span className="upload-prompt text-sm text-text-muted" aria-hidden="true">
            Drop {kind === 'PDF' ? 'a PDF' : kind === 'photo' ? 'a photo' : 'a file'} here
          </span>
        )}
        <div className="upload-actions">
          {ready && (
            <input
              {...props}
              ref={input}
              type="file"
              accept={accept}
              className={'upload-input ' + (className ?? '')}
              onDragEnter={() => setDrag(true)}
              onDragLeave={() => setDrag(false)}
              onDrop={() => setDrag(false)}
              onChange={(event) => {
                // A roster preview clears the native input as soon as it starts reading.
                const selected = event.currentTarget.files?.[0];
                setFile(selected && { name: selected.name, size: selected.size });
                setFade(!!event.currentTarget.closest('[data-input=pointer]'));
                setRevision((n) => n + 1);
                onChange?.(event);
                setDrag(false);
              }}
            />
          )}
          <div className="upload-action text-sm font-semibold" aria-hidden="true">
            {file ? 'Change' : 'Choose'} {kind}
          </div>
          {file && (
            <button
              type="button"
              className="upload-remove text-sm font-semibold"
              onDragEnter={() => setDrag(true)}
              disabled={props.disabled}
              onClick={removeSelection}
            >
              Remove
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
