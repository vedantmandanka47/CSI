import { Card } from '@/components/ui/card';
import { Camera, Code2, FileText, Megaphone, Palette, Settings2 } from 'lucide-react';

const committees = [
  { title: 'Technical Committee', icon: Code2, work: 'Set up coding labs, mentor workshop teams and maintain the branch website.' },
  { title: 'Design & Media', icon: Palette, work: 'Design posters, visual identities and web graphics for student events.' },
  { title: 'Logistics & Operations', icon: Settings2, work: 'Book rooms, test equipment and run the check-in desk on event day.' },
  { title: 'Content & Documentation', icon: FileText, work: 'Write announcements, document workshops and keep the branch archive up to date.' },
  { title: 'Public Relations', icon: Megaphone, work: 'Connect with students across departments and spread the word about events.' },
  { title: 'Motion & Cinematography', icon: Camera, work: 'Photograph events, film student projects and edit video highlights.' },
];

export function CommitteeGrid({ preview = false }: { preview?: boolean }) {
  return (
    <div className="grid gap-5 md:grid-cols-3">
      {committees.slice(0, preview ? 3 : committees.length).map(({ title, work, icon: Icon }) => (
        <Card key={title} className="space-y-3">
          <Icon aria-hidden="true" className="h-6 w-6 text-primary" />
          <h3 className="font-display text-lg font-bold">{title}</h3>
          <p className="text-sm leading-relaxed text-text-muted">{work}</p>
        </Card>
      ))}
    </div>
  );
}
