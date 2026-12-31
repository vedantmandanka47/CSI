'use client';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { RoleCode } from '@csi/shared';
import { useAuth } from '@/components/auth-context';
import { Button } from '@/components/ui/button';
import { Editor } from './editor';

export type Member = {
  id: string;
  name: string;
  position: string;
  committee: string;
  photoId: string | null;
};
export type Directory = { revision: number; cards: Member[] };

export function Person({ member: m, photo }: { member: Member; photo?: string }) {
  const src = photo || (m.photoId ? '/api/public/team/photos/' + m.photoId : null);
  return (
    <article className="team-person">
      <div className="team-frame" aria-hidden="true">
        {src ? (
          <Image width={600} height={800} unoptimized src={src} alt="" />
        ) : (
          <span>
            {m.name
              .split(/\s+/)
              .map((word) => word[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </span>
        )}
      </div>
      <div className="team-caption">
        <h3>{m.name}</h3>
        <span>{m.position}</span>
      </div>
    </article>
  );
}

function DirectoryView({ cards }: { cards: Member[] }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    if (
      !root.current ||
      motion.matches ||
      !window.IntersectionObserver ||
      !Element.prototype.animate
    )
      return;
    const animations: Animation[] = [];
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        Array.from(entry.target.children).forEach((card, i) => {
          animations.push(
            card.animate(
              [
                { opacity: 0, transform: 'translateY(12px)' },
                { opacity: 1, transform: 'translateY(0)' },
              ],
              {
                duration: 450,
                delay: Math.min(i * 50, 350),
                fill: 'backwards',
                easing: 'cubic-bezier(.23,1,.32,1)',
              },
            ),
          );
        });
      }
    });
    root.current.querySelectorAll('.team-grid').forEach((group) => observer.observe(group));
    const stop = () => {
      observer.disconnect();
      animations.forEach((a) => a.cancel());
    };
    motion.addEventListener('change', stop);
    return () => {
      stop();
      motion.removeEventListener('change', stop);
    };
  }, []);
  const groups = new Set(cards.map((m) => m.committee));
  const order = [
    'Leadership',
    ...[...groups].filter((g) => g !== 'Leadership' && g !== 'Mentors'),
    'Mentors',
  ];
  return (
    <div ref={root} className="space-y-12">
      {order
        .filter((g) => groups.has(g))
        .map((group) => (
          <section key={group}>
            <h2 className="mb-4 text-2xl font-semibold">{group}</h2>
            <div className={'team-grid' + (group === 'Leadership' ? ' team-leaders' : '')}>
              {cards
                .filter((m) => m.committee === group)
                .map((m) => (
                  <Person key={m.id} member={m} />
                ))}
            </div>
          </section>
        ))}
    </div>
  );
}

export function Team({ initial }: { initial: Directory }) {
  const { user } = useAuth();
  const [directory, setDirectory] = useState(initial);
  const [editing, setEditing] = useState(false);
  const president = user?.roles.includes(RoleCode.PRESIDENT);
  if (president && editing)
    return (
      <Editor
        directory={directory}
        close={(result) => {
          if (result) setDirectory(result);
          setEditing(false);
        }}
      />
    );
  return (
    <>
      {president && (
        <Button className="mb-6" onClick={() => setEditing(true)}>
          Manage team
        </Button>
      )}
      {directory.cards.length ? (
        <DirectoryView cards={directory.cards} />
      ) : (
        <p>No team members listed yet.</p>
      )}
    </>
  );
}
