import { Card } from '@/components/ui/card';
import {
  Wallet,
  Camera,
  Code2,
  FileText,
  Megaphone,
  Palette,
  Settings2,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';

const committees = [
  {
    title: 'Technical Committee',
    icon: Code2,
    work: 'Set up coding labs, mentor workshop teams and maintain the branch website.',
  },
  {
    title: 'Design & Media',
    icon: Palette,
    work: 'Design posters, visual identities and web graphics for student events.',
  },
  {
    title: 'Logistics & Operations',
    icon: Settings2,
    work: 'Book rooms, test equipment and run the check-in desk on event day.',
  },
  {
    title: 'Content & Documentation',
    icon: FileText,
    work: 'Write announcements, document workshops and keep the branch archive up to date.',
  },
  {
    title: 'Public Relations',
    icon: Megaphone,
    work: 'Connect with students across departments and spread the word about events.',
  },
  {
    title: 'Motion & Cinematography',
    icon: Camera,
    work: 'Photograph events, film student projects and edit video highlights.',
  },
  {
    title: 'Finance Committee',
    icon: Wallet,
    work: 'Plan budgets, record payments and track event expenses.',
  },
];

export function TeamImage({
  label,
  icon: Icon = UsersRound,
}: {
  label: string;
  icon?: LucideIcon;
}) {
  return (
    <div
      role="img"
      aria-label={label + ' photo placeholder'}
      className="relative flex aspect-[5/2] items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-raised text-primary"
    >
      <span
        aria-hidden="true"
        className="absolute -left-8 -top-16 size-44 rounded-full border-[18px] border-primary/10"
      />
      <span
        aria-hidden="true"
        className="absolute -bottom-14 -right-8 size-40 rotate-12 rounded-3xl border-[16px] border-primary/10"
      />
      <span className="grid size-16 place-items-center rounded-2xl border border-border bg-surface">
        <Icon aria-hidden="true" size={32} strokeWidth={1.6} />
      </span>
    </div>
  );
}

export type Appointment = { name: string; role: string; committee: string | null };
export function CommitteeGrid({
  preview = false,
  roster = [],
}: {
  preview?: boolean;
  roster?: Appointment[];
}) {
  return (
    <div className="team-grid grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {committees.slice(0, preview ? 3 : committees.length).map(({ title, work, icon: Icon }) => (
        <Card key={title} className="space-y-3">
          <TeamImage label={title} icon={Icon} />
          <h3 className="font-display text-lg font-bold">{title}</h3>
          <p className="text-sm leading-relaxed text-text-muted">{work}</p>
          {['core', 'subcore', 'finance'].map((role) => {
            const names = roster
              .filter((a) => a.committee === title && a.role === role)
              .map((a) => a.name);
            return names.length ? (
              <div key={role} className="text-sm">
                <strong>
                  {role === 'core' ? 'Heads' : role === 'subcore' ? 'Executives' : 'Finance'}
                </strong>
                <p>{names.join(' · ')}</p>
              </div>
            ) : null;
          })}
        </Card>
      ))}
    </div>
  );
}
