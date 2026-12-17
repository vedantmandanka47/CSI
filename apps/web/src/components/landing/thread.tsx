'use client';

import React, { useState, useEffect } from 'react';

interface SectionKnot {
  id: string;
  label: string;
}

const BASE_SECTIONS: SectionKnot[] = [
  { id: 'hero', label: 'Top' },
  { id: 'about', label: 'Charter' },
  { id: 'activities', label: 'Activities' },
  { id: 'events', label: 'Events' },
  { id: 'gallery', label: 'Gallery' },
  { id: 'join', label: 'Join' },
  { id: 'faq', label: 'FAQ' },
  { id: 'footer', label: 'Contact' },
];

export function Thread({ showJoin = false }: { showJoin?: boolean }) {
  const sections = React.useMemo(
    () => (showJoin ? BASE_SECTIONS : BASE_SECTIONS.filter((s) => s.id !== 'join')),
    [showJoin],
  );
  const [activeSection, setActiveSection] = useState<string>('hero');
  const [scrollProgress, setScrollProgress] = useState<number>(0);
  const [knotProgress, setKnotProgress] = useState<number>(0);

  useEffect(() => {
    const updateProgress = () => {
      const totalHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        setScrollProgress(Math.min(1, Math.max(0, window.scrollY / totalHeight)));
      }

      const elements = sections
        .map((s, idx) => ({
          id: s.id,
          idx,
          el: document.getElementById(s.id),
        }))
        .filter((item): item is { id: string; idx: number; el: HTMLElement } => item.el !== null);

      if (elements.length === 0) return;

      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 24;
      if (atBottom) {
        const last = elements[elements.length - 1];
        if (last) {
          setActiveSection(last.id);
          setKnotProgress(last.idx / Math.max(1, sections.length - 1));
        }
        return;
      }

      const anchorY = window.innerHeight * 0.35;
      let currentPos = 0;
      for (let i = 0; i < elements.length; i++) {
        const item = elements[i];
        if (item && item.el.getBoundingClientRect().top <= anchorY) {
          currentPos = i;
        } else {
          break;
        }
      }

      const current = elements[currentPos];
      if (!current) return;
      setActiveSection(current.id);

      const next = elements[currentPos + 1];
      let subProgress = 0;
      if (next) {
        const currentTop = current.el.getBoundingClientRect().top;
        const nextTop = next.el.getBoundingClientRect().top;
        const span = nextTop - currentTop;
        if (span > 0) {
          subProgress = Math.min(1, Math.max(0, (anchorY - currentTop) / span));
        }
      }

      const interpolatedIdx = current.idx + subProgress * ((next ? next.idx : current.idx) - current.idx);
      setKnotProgress(Math.min(1, Math.max(0, interpolatedIdx / Math.max(1, sections.length - 1))));
    };

    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress, { passive: true });
    updateProgress();

    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [sections]);

  return (
    <>
      {/* Mobile Top Progress Bar (Under Header) */}
      <div
        className="fixed top-16 left-0 right-0 z-30 h-1 bg-border/40 md:hidden"
        aria-hidden="true"
      >
        <div
          className="h-full bg-primary transition-all duration-150"
          style={{ width: `${scrollProgress * 100}%` }}
        />
      </div>

      {/* Desktop Fixed Left Thread Navigation */}
      <aside
        className="fixed left-5 top-1/2 z-30 hidden -translate-y-1/2 flex-col items-center xl:flex"
        aria-label="Section Navigation"
      >
        <nav
          aria-label="Page sections"
          className="relative flex flex-col items-center rounded-full border border-border/80 bg-surface/80 px-2.5 py-3 shadow-sm backdrop-blur-md"
        >
          {/* Thread Track & Active Fill Line (from center of first knot to center of last knot) */}
          <div
            className="absolute top-5 bottom-5 w-0.5 bg-border-strong rounded-full overflow-hidden"
            aria-hidden="true"
          >
            <div
              className="w-full bg-primary rounded-full transition-all duration-150 origin-top"
              style={{ height: `${knotProgress * 100}%` }}
            />
          </div>

          {/* Knots on the Thread */}
          <div className="relative flex flex-col gap-6 py-1">
            {sections.map((section) => {
              const isActive = activeSection === section.id;
              return (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  aria-current={isActive ? 'location' : undefined}
                  className="group relative flex items-center rounded-full"
                  aria-label={`Jump to ${section.label}`}
                >
                  {/* Knot Indicator Dot */}
                  <span
                    className={`h-3 w-3 rounded-full border-2 transition-all duration-200 ${
                      isActive
                        ? 'border-primary bg-primary scale-125 shadow-sm'
                        : 'border-border-strong bg-surface hover:border-primary'
                    }`}
                  />

                  {/* Accessible Hover & Focus Tooltip Label */}
                  <span className="pointer-events-none absolute left-6 whitespace-nowrap rounded bg-surface border border-border px-2 py-0.5 text-xs font-medium text-text opacity-0 shadow-sm transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                    {section.label}
                  </span>
                </a>
              );
            })}
          </div>
        </nav>
      </aside>
    </>
  );
}
