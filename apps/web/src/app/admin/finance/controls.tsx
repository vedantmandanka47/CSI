import { useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react';
import { Check, Loader2 } from 'lucide-react';
import { Dialog } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useAction } from '@/components/operations';

function motion(node: Element) {
  return (
    node.closest('[data-input="pointer"]') &&
    !matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

// A native picker can flip above its field when there is little room below.
function alignPicker(event: PointerEvent) {
  const select = event.target;
  if (!(select instanceof HTMLSelectElement) || !motion(select)) return;
  requestAnimationFrame(() => {
    const option = select.options[0]?.getBoundingClientRect();
    if (option?.height)
      select.style.setProperty(
        '--picker-edge',
        option.top < select.getBoundingClientRect().top ? 'bottom' : 'top',
      );
  });
}

export function FinanceSections({
  tab,
  entries,
  buttons,
  children,
}: {
  tab: string;
  entries: { id: string }[];
  buttons: ReactNode;
  children: ReactNode;
}) {
  const nav = useRef<HTMLElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const previous = useRef(tab);
  const records = useRef(entries);
  // Approved entries disappear from Review. Highlight them on their first appearance in Ledger.
  const changes = useRef(new Set<string>());
  useLayoutEffect(() => {
    const bar = nav.current!,
      body = panel.current!;
    const active = bar.querySelector<HTMLButtonElement>('[aria-pressed=true]')!;
    const pill = bar.querySelector<HTMLElement>('span')!;
    function position() {
      const scale = active.offsetWidth / pill.offsetWidth;
      pill.style.transform = `translate(${active.offsetLeft}px, ${active.offsetTop}px) scaleX(${scale})`;
      pill.style.height = active.offsetHeight + 'px';
    }
    body.getAnimations().forEach((a) => a.cancel());
    const switchTab = previous.current !== tab;
    const start = getComputedStyle(pill).transform;
    pill.getAnimations().forEach((a) => a.cancel());
    position();
    if (switchTab && motion(bar)) {
      const options = {
        duration: 180,
        easing: getComputedStyle(bar).getPropertyValue('--finance-ease').trim(),
      };
      pill.animate([{ transform: start }, { transform: pill.style.transform }], options);
      body.animate([{ opacity: 0.45 }, { opacity: 1 }], options);
    }
    previous.current = tab;
    const observer = new ResizeObserver(position);
    observer.observe(bar);
    observer.observe(active);
    return () => observer.disconnect();
  }, [tab]);
  useLayoutEffect(() => {
    const body = panel.current!;
    if (records.current !== entries) {
      const old = new Map(records.current.map((row) => [row.id, JSON.stringify(row)]));
      records.current = entries;
      changes.current.clear();
      if (motion(body))
        for (const row of entries)
          if (old.get(row.id) !== JSON.stringify(row)) changes.current.add(row.id);
      if (document.activeElement === document.body)
        nav.current
          ?.querySelector<HTMLButtonElement>('[aria-pressed=true]')
          ?.focus({ preventScroll: true });
    }
    body.querySelectorAll<HTMLElement>('[data-entry]').forEach((row) => {
      if (changes.current.delete(row.dataset.entry!) && motion(body)) {
        row.firstElementChild?.animate(
          [
            { backgroundColor: 'var(--color-primary-container)' },
            { backgroundColor: 'var(--color-surface)' },
          ],
          { duration: 250, easing: 'ease-out' },
        );
      }
    });
  });
  return (
    <div onPointerDownCapture={alignPicker} className="finance-ui space-y-5">
      <nav
        ref={nav}
        aria-label="Finance sections"
        className="section-switcher relative flex flex-wrap gap-2"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-0 w-[140px] rounded-pill origin-left bg-primary-container"
        />
        {buttons}
      </nav>
      <div ref={panel} className="space-y-5">
        {children}
      </div>
    </div>
  );
}

export function FinanceDialog({
  title,
  confirm,
  onDismiss,
  onSubmit,
  onSaved,
  children,
}: {
  title: string;
  confirm: string;
  onDismiss: () => void;
  onSubmit: (form: FormData) => Promise<string>;
  onSaved: (state: string) => void;
  children: ReactNode;
}) {
  const { busy, run, feedback } = useAction();
  const form = useRef<HTMLFormElement>(null);
  const [saved, setSaved] = useState('');
  const [closing, setClosing] = useState(false);
  const locked = busy || !!saved || closing;
  useLayoutEffect(() => {
    if (!closing) return;
    const dialog = form.current!.closest('dialog')!;
    const finish = () => {
      onDismiss();
      if (saved) onSaved(saved);
    };
    if (!motion(dialog)) {
      finish();
      return;
    }
    const timer = setTimeout(finish, 180);
    return () => clearTimeout(timer);
  }, [closing, saved, onSaved, onDismiss]);
  useLayoutEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setClosing(true), 450);
    return () => clearTimeout(timer);
  }, [saved]);
  const cancel = () => setClosing(true);
  return (
    <Dialog
      label={title}
      onDismiss={cancel}
      busy={locked}
      className={'finance-dialog max-w-lg' + (closing ? ' exiting' : '')}
    >
      <form
        onPointerDownCapture={alignPicker}
        ref={form}
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (locked) return;
          const data = new FormData(e.currentTarget);
          await run(async () => setSaved(await onSubmit(data)));
        }}
      >
        <h2 className="select-none break-words font-display text-xl font-bold">{title}</h2>
        <fieldset disabled={locked} className="min-w-0 space-y-4 break-words">
          {children}
        </fieldset>
        {feedback}
        <div className="flex flex-wrap justify-end gap-3">
          <Button disabled={locked} variant="secondary" onClick={cancel}>
            Cancel
          </Button>
          <Button
            type="submit"
            className="relative select-none"
            disabled={locked}
            aria-live="polite"
          >
            <span className={busy || saved ? 'invisible' : ''}>{confirm}</span>
            {(busy || saved) && (
              <span className="absolute inset-0 flex items-center justify-center gap-2">
                {saved ? (
                  <>
                    <Check size={16} aria-hidden />
                    Saved
                  </>
                ) : (
                  <>
                    <Loader2
                      size={16}
                      className="animate-spin motion-reduce:animate-none"
                      aria-hidden
                    />
                    Saving…
                  </>
                )}
              </span>
            )}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
