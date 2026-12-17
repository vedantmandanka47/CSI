'use client';

import React, { useEffect, useState } from 'react';

interface HeadlineVariant {
  lead: string;
  accent: string;
}

const HEADLINES: HeadlineVariant[] = [
  {
    lead: 'Advancing Computing Excellence &',
    accent: 'Technical Leadership',
  },
  {
    lead: 'Building Systems, Skills &',
    accent: 'Engineering Rigor',
  },
  {
    lead: 'Empowering GCET Developers &',
    accent: 'Open Collaboration',
  },
  {
    lead: 'Turning Student Ideas into',
    accent: 'Working Software',
  },
  {
    lead: 'Connecting Campus Talent with',
    accent: 'Real-World Computing',
  },
];

const STORAGE_KEY = 'csi_hero_headline_idx';

export function HeroHeadline() {
  const [selected, setSelected] = useState<HeadlineVariant>(HEADLINES[0]!);
  const [typedCount, setTypedCount] = useState<number>(
    `${HEADLINES[0]!.lead} ${HEADLINES[0]!.accent}`.length,
  );
  const [isTyping, setIsTyping] = useState<boolean>(false);

  useEffect(() => {
    let nextIdx = 0;
    try {
      const prevRaw = window.sessionStorage.getItem(STORAGE_KEY);
      const prevIdx = prevRaw !== null ? Number.parseInt(prevRaw, 10) : -1;
      const candidates = HEADLINES.map((_, i) => i).filter((i) => i !== prevIdx);
      nextIdx = candidates[Math.floor(Math.random() * candidates.length)] ?? 0;
      window.sessionStorage.setItem(STORAGE_KEY, String(nextIdx));
    } catch {
      nextIdx = Math.floor(Math.random() * HEADLINES.length);
    }

    const chosen = HEADLINES[nextIdx] ?? HEADLINES[0]!;
    const fullText = `${chosen.lead} ${chosen.accent}`;
    setSelected(chosen);

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      setTypedCount(fullText.length);
      setIsTyping(false);
      return;
    }

    setTypedCount(0);
    setIsTyping(true);

    let current = 0;
    const interval = window.setInterval(() => {
      current += 1;
      setTypedCount(current);
      if (current >= fullText.length) {
        window.clearInterval(interval);
        setIsTyping(false);
      }
    }, 28);

    return () => {
      window.clearInterval(interval);
    };
  }, []);

  const leadWithSpace = `${selected.lead} `;
  const visibleLead = leadWithSpace.slice(0, Math.min(typedCount, leadWithSpace.length));
  const accentCount = Math.max(0, typedCount - leadWithSpace.length);
  const visibleAccent = selected.accent.slice(0, accentCount);

  return (
    <h1
      aria-label={`${selected.lead} ${selected.accent}`}
      className="font-display text-4xl font-extrabold tracking-tight text-text sm:text-5xl lg:text-6xl xl:text-[4rem] leading-[1.08]"
    >
      <span>{visibleLead}</span>
      <span className="text-primary">{visibleAccent}</span>
      {isTyping && (
        <span
          aria-hidden="true"
          className="ml-1 inline-block h-[0.9em] w-1 align-middle bg-primary animate-pulse"
        />
      )}
    </h1>
  );
}
