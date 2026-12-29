'use client';

import { watchControls } from './control-feedback';
import { useEffect } from 'react';

const interactive = 'button, a[href], [role="button"], [role="tab"], [role="menuitem"], summary';
const sections =
  'main.auth-entry, main section:not(.member-canvas, :has(section)), main header, main .md-card, main > div > :is(nav, dl, form, article), main > div > div:has(> div > h1), main > div > h1';

export function SiteMotion() {
  useEffect(() => {
    const enter = getComputedStyle(document.documentElement)
      .getPropertyValue('--ease-enter')
      .trim();
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    if (!enter || !window.IntersectionObserver || !Element.prototype.animate) return;
    const live = new Set<Animation>();
    const observe = (animation: Animation, complete?: () => void) => {
      live.add(animation);
      animation.onfinish = animation.oncancel = () => {
        live.delete(animation);
        complete?.();
      };
    };
    let pressed: HTMLElement | null = null;
    function release() {
      pressed?.removeAttribute('data-pressed');
      pressed = null;
    }
    function press(event: PointerEvent | KeyboardEvent) {
      if (!(event.target instanceof Element)) return;
      const target = event.target.closest<HTMLElement>(interactive);
      if (!target || target.matches(':disabled,[aria-disabled=true]')) return;
      const pointer = event instanceof PointerEvent;
      if (
        pointer
          ? event.button !== 0 || !event.isPrimary
          : event.repeat ||
            event.altKey ||
            event.metaKey ||
            event.ctrlKey ||
            (event.key !== 'Enter' && !(event.key === ' ' && !target.matches('a')))
      )
        return;

      release();
      if (reduced.matches) return;
      const rect = target.getBoundingClientRect();
      const borderX = target.clientLeft,
        borderY = target.clientTop;
      if (!rect.width || !rect.height) return;
      const x = pointer ? event.clientX - rect.left : rect.width / 2;
      const y = pointer ? event.clientY - rect.top : rect.height / 2;
      const radius = Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
      pressed = target;
      target.dataset.pressed = '';
      const clip = document.createElement('span');
      clip.className = 'motion-clip';
      clip.setAttribute('aria-hidden', 'true');
      const wave = document.createElement('span');
      wave.className = 'motion-wave';
      wave.style.width = wave.style.height = radius * 2 + 'px';
      wave.style.left = x - radius - borderX + 'px';
      wave.style.top = y - radius - borderY + 'px';
      clip.append(wave);
      target.append(clip);
      observe(
        wave.animate(
          [
            { transform: 'scale(0)', opacity: 0.25, easing: enter },
            { transform: 'scale(1)', opacity: 0.14, offset: 0.62, easing: 'ease-in' },
            { transform: 'scale(1)', opacity: 0 },
          ],
          { duration: 240 },
        ),
        () => clip.remove(),
      );
    }
    function keyup(e: KeyboardEvent) {
      if (e.key === 'Enter' || e.key === ' ') release();
    }
    function reset() {
      release();
      for (const animation of live) animation.cancel();
    }
    const seen = new WeakSet<Element>();
    const io = new IntersectionObserver((entries) => {
      let i = 0;
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target;
        io.unobserve(el);
        if (!el.isConnected || el.matches(':focus-within')) continue;
        const fade = reduced.matches;
        observe(
          el.animate(
            fade
              ? [{ opacity: 0 }, { opacity: 1 }]
              : [
                  { opacity: 0, transform: 'translateY(16px)' },
                  { opacity: 1, transform: 'translateY(0)' },
                ],
            {
              duration: fade ? 160 : 500,
              delay: fade ? 0 : 60 * Math.min(i++, 7),
              easing: enter,
              fill: 'backwards',
            },
          ),
        );
      }
    });
    // A panel and its children should never translate together.
    function register(el: Element) {
      if (seen.has(el) || el.parentElement?.closest(sections) || el.closest('dialog')) return;
      seen.add(el);
      io.observe(el);
    }
    const changes = new MutationObserver((records) => {
      for (const record of records)
        for (const node of record.addedNodes) {
          if (!(node instanceof Element) || node.matches('.motion-clip')) continue;
          if (node.matches(sections)) register(node);
          node.querySelectorAll(sections).forEach(register);
        }
    });
    function start() {
      document.querySelectorAll(sections).forEach(register);
      changes.observe(document.body, { subtree: true, childList: true });
    }
    if (document.querySelector('#csi-preloader:not([hidden])'))
      window.addEventListener('csi:done', start, { once: true });
    else start();
    const controller = new AbortController();
    watchControls(reduced,controller.signal);
    const opts = { capture: true, signal: controller.signal };
    window.addEventListener('pointerdown', press, opts);
    window.addEventListener('keydown', press, opts);
    window.addEventListener('keyup', keyup, opts);
    for (const name of ['pointerup', 'pointercancel', 'blur'])
      window.addEventListener(name, release, { signal: controller.signal });
    reduced.addEventListener('change', reset);
    return () => {
      controller.abort();
      window.removeEventListener('csi:done', start);
      reduced.removeEventListener('change', reset);
      changes.disconnect();
      io.disconnect();
      reset();
    };
  }, []);
  return null;
}
