'use client';

import { useEffect, useRef } from 'react';
import { playCodeScene } from './code-scene';

const visitKey = 'csi:home-cue';

export function HomeCue() {
  const scene = useRef<SVGSVGElement>(null);
  useEffect(() => {
    return scene.current ? playCodeScene(scene.current) : undefined;
  }, []);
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
      ref={scene}
      aria-hidden="true"
      className="code-scene mx-auto block h-auto w-full max-w-sm lg:max-w-lg"
      viewBox="0 0 480 350"
      fill="none"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <defs>
        <g id="home-plane">
          <g stroke="var(--paper)" strokeWidth="5">
            <path fill="var(--shape-4)" d="m280 91 177-72-54 137-46-36-27 24-4-43Z" />
            <path fill="var(--shape-3)" d="m326 101 131-82-112 92-15 33Z" />
            <path fill="var(--brand)" d="m345 111 12 9-27 24Z" />
          </g>
        </g>
      </defs>
      <g data-layer="sky">
        <path
          fill="var(--shape-3)"
          opacity=".4"
          d="M73 165C48 75 169 2 266 34S466 115 424 226 232 341 166 308 92 232 73 165Z"
        />
      </g>
      <g data-layer="behind" opacity="0">
        <use href="#home-plane" />
      </g>
      <g data-layer="window">
        <g transform="rotate(-7 215 180)">
          <rect x="74" y="78" width="302" height="213" rx="28" fill="var(--brand)" />
          <rect
            x="74"
            y="68"
            width="302"
            height="213"
            rx="28"
            fill="var(--paper)"
            stroke="var(--shape-2)"
            strokeWidth="3"
          />
          <g className="home-cue">
            <path
              ref={stroke}
              d="M74 161V96A28 28 0 0 1 102 68H277"
              pathLength="1"
              stroke="currentColor"
              strokeWidth="5"
            />
          </g>
          <circle cx="102" cy="91" r="5" fill="var(--shape-4)" />
          <circle cx="119" cy="91" r="5" fill="var(--shape-2)" />
          <circle cx="136" cy="91" r="5" fill="var(--shape-3)" />
          <rect x="89" y="112" width="272" height="154" rx="16" fill="var(--art-ice)" />
          <path d="m176 164-31 25 31 25m80-50 31 25-31 25" stroke="var(--brand)" strokeWidth="14" />
          <path d="m229 149-26 80" stroke="var(--shape-2)" strokeWidth="13" />
        </g>
      </g>
      <g data-layer="trail">
        <defs>
          <path
            id="home-trail"
            d="M43 241C-6 307 181 356 309 293S435 176 401 177C360 178 392 255 451 185"
            stroke="var(--shape-2)"
            strokeWidth="3"
          />
        </defs>
        {/* Preserve the 6/9 dash pattern over 627 units. Fade each dash in path order. */}
        {Array.from({ length: 42 }, (_, i) => (
          <use key={i} href="#home-trail" strokeDasharray="6 700" strokeDashoffset={-15 * i} />
        ))}
      </g>
      <g data-layer="plane">
        <use href="#home-plane" />
      </g>
      <g data-layer="terminal">
        <g transform="translate(83 254) rotate(12)">
          <rect
            x="-50"
            y="-39"
            width="100"
            height="78"
            rx="25"
            fill="var(--shape-4)"
            stroke="var(--paper)"
            strokeWidth="4"
          />
          <path d="m-25-12 13 12-13 12m23 1h24" stroke="var(--paper)" strokeWidth="7" />
        </g>
      </g>
      <g data-layer="left">
        <path fill="var(--shape-2)" d="M49 70Q51 95 76 97Q51 99 49 124Q47 99 22 97Q47 95 49 70Z" />
      </g>
      <g data-layer="right">
        <path
          fill="var(--shape-2)"
          d="M410 253Q412 284 443 286Q412 288 410 319Q408 288 377 286Q408 284 410 253Z"
        />
      </g>
    </svg>
  );
}
