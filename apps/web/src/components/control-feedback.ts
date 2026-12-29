// Use the same selection and result feedback for navigation, filters and forms.
export function watchControls(reduce: MediaQueryList, signal: AbortSignal) {
  const ease = 'cubic-bezier(0.16,1,0.3,1)';
  const indicators = new Set<Animation>();
  const stopIndicators = () => {
    for (const animation of indicators) animation.cancel();
    indicators.clear();
  };
  reduce.addEventListener('change', stopIndicators, { signal });
  signal.addEventListener('abort', stopIndicators, { once: true });
  let submitter: Element | null = null;
  document.addEventListener(
    'submit',
    (e) => {
      submitter = e.submitter;
    },
    { capture: true, signal },
  );
  document.addEventListener(
    'focusin',
    (event) => {
      const control = event.target;
      if (
        !(
          control instanceof HTMLInputElement ||
          control instanceof HTMLSelectElement ||
          control instanceof HTMLTextAreaElement
        )
      )
        return;
      if (control.matches('[type=checkbox],[type=radio]')) return;
      const label = control.labels?.[0];
      if (label && !label.closest('.motion-field'))
        label.animate([{ opacity: 0.72 }, { opacity: 1 }], { duration: 170, easing: ease });
      control.animate([{ outlineOffset: '0px' }, { outlineOffset: '3px' }], {
        duration: 170,
        easing: ease,
      });
    },
    { signal },
  );
  const observer = new MutationObserver((records) => {
    const previous = new Map<Element, Element>();
    const selected: Element[] = [];
    let outcome: Element | null = null;
    for (const record of records) {
      if (record.type === 'childList') {
        for (const node of record.addedNodes)
          if (node instanceof Element && node.matches('[data-outcome],[role=alert]'))
            outcome = node;
        continue;
      }
      const el = record.target as Element;
      if (record.attributeName === 'data-outcome') {
        outcome = el;
        continue;
      }
      if (record.attributeName === 'aria-busy') {
        if (el.matches('button[aria-busy=true]')) submitter = el;
        else if (el.matches('button'))
          el.animate([{ opacity: 0.6 }, { opacity: 1 }], { duration: 170 });
        continue;
      }
      const group = el.closest('nav,[role=tablist],[role=group]') ?? el.parentElement;
      if (!group) continue;
      if (record.oldValue === 'page' || record.oldValue === 'true') previous.set(group, el);
      if (el.matches('[aria-selected=true],[aria-current=page],[aria-pressed=true]'))
        selected.push(el);
    }
    if (outcome && submitter?.isConnected) {
      const form = submitter.closest('form');
      if (!form || form.contains(outcome)) {
        const error = outcome.matches('[role=alert],[data-outcome=error]');
        const color = getComputedStyle(outcome).color;
        submitter.animate(
          [
            { outline: '3px solid ' + color, outlineOffset: '1px' },
            { outline: '3px solid transparent', outlineOffset: error ? '6px' : '4px' },
          ],
          { duration: 240, easing: ease },
        );
        submitter = null;
      }
    }
    if (reduce.matches) return;
    for (const el of selected) {
      const group = el.closest('nav,[role=tablist],[role=group]') ?? el.parentElement;
      const from = group && previous.get(group);
      if (!from || from === el) continue;
      const old = from.getBoundingClientRect(),
        rect = el.getBoundingClientRect();
      if (!rect.width || !old.width) continue;
      // Only the selection bar moves. Text and hit targets stay in place.
      if (!('pseudoElement' in KeyframeEffect.prototype)) continue;
      const indicator = el.animate(
        [
          {
            transform:
              'translate(' +
              (old.x - rect.x) +
              'px,' +
              (old.y - rect.y) +
              'px) scaleX(' +
              old.width / rect.width +
              ')',
            opacity: 0.4,
          },
          { transform: 'none', opacity: 1 },
        ],
        { pseudoElement: '::before', duration: 220, easing: ease },
      );
      indicators.add(indicator);
      indicator.onfinish = indicator.oncancel = () => indicators.delete(indicator);
    }
  });
  observer.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeOldValue: true,
    attributeFilter: ['aria-current', 'aria-selected', 'aria-pressed', 'aria-busy', 'data-outcome'],
  });
  signal.addEventListener('abort', () => observer.disconnect(), { once: true });
}
