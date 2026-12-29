'use client';

import { useEffect, useRef } from 'react';

const visitKey = 'csi:home-cue';

export function HomeCue() {
  const stroke = useRef<SVGPathElement>(null);
  useEffect(() => {
    const path = stroke.current;
    const hero = path?.closest('#hero');
    if (!hero || !path) return;

    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const controller = new AbortController();
    const { signal } = controller;
    const stop = () => {
      controller.abort();
      hero.removeAttribute('data-enter');
    };

    function start() {
      if (!hero || signal.aborted) return;
      try {
        if (sessionStorage.getItem(visitKey)) return;
        sessionStorage.setItem(visitKey, '1');
      } catch {
        return;
      }
      if (
        reduced.matches ||
        document.hidden ||
        hero.closest('[data-input="keyboard"]') ||
        hero.getBoundingClientRect().bottom <= 0
      )
        return;
      hero.setAttribute('data-enter', '');
      for (const event of ['keydown', 'pointerdown', 'pagehide', 'scroll']) {
        window.addEventListener(event, stop, { signal, capture: true, passive: true });
      }
      reduced.addEventListener('change', stop, { signal });
      document.addEventListener('visibilitychange', stop, { signal });
      path?.addEventListener('animationend', stop, { signal });
    }

    // Let the existing intro decide whether to run. Never hide content while waiting.
    const frame = requestAnimationFrame(() => {
      if (document.querySelector('#csi-preloader:not([hidden])')) {
        window.addEventListener('csi:done', start, { once: true, signal });
      } else start();
    });
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, []);

  return (
    <svg
      aria-hidden="true"
      className="home-cue"
      width="176"
      height="90"
      viewBox="0 0 176 90"
      fill="none"
    >
      <path
        ref={stroke}
        d="M1 86V28A27 27 0 0 1 28 1H172"
        pathLength="1"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
