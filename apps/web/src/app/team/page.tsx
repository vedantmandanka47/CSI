import { publicMetadata } from '@/lib/site-metadata';
import { CommitteeGrid } from '@/components/landing/committee-grid';
import { Card } from '@/components/ui/card';
import { SectionHeader } from '@/components/ui/section-header';

export const metadata = publicMetadata(
  '/team',
  'Team and committees | CSI GCET SB',
  'Meet the student committees and faculty advisors behind CSI GCET events.',
);

const faculty = [
  ['Student Branch Counselor', 'Guides the chapter, works with CSI Region III and reviews workshop plans and event certifications.'],
  ['Department Faculty Advisory Board', 'Faculty in Computer Engineering and Information Technology arrange lab access, advise student teams and judge competitions.'],
];

const executive = [
  ['Branch President', 'Leads branch initiatives, chairs meetings and represents the chapter.'],
  ['Vice President', 'Coordinates committees and keeps projects on schedule.'],
  ['General Secretary', 'Records decisions, communicates with students and coordinates event approvals.'],
  ['Treasurer', 'Plans event budgets, tracks spending and maintains annual financial records.'],
];

export default function TeamPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-14 px-4 py-12 sm:px-6 lg:px-8">
      <SectionHeader as="h1" title="The people behind the branch"
        description="Student committees run each event, from the first workshop idea to the final photo edit. Faculty advisors and student officers support their work." />
      <section className="space-y-6">
        <SectionHeader title="Working committees" actionHref="/events" actionLabel="Explore events" />
        <CommitteeGrid />
      </section>
      {[{ title: 'Student officers', roles: executive }, { title: 'Faculty advisors', roles: faculty }].map(({ title, roles }) => (
        <section key={title} className="space-y-6">
          <SectionHeader title={title} />
          <div className="grid gap-5 md:grid-cols-2">
            {roles.map(([role, description]) => (
              <Card key={role} className="space-y-2">
                <h3 className="font-display text-lg font-bold">{role}</h3>
                <p className="text-sm leading-relaxed text-text-muted">{description}</p>
              </Card>
            ))}
          </div>
        </section>
      ))}
      <SectionHeader title="Member directory" description="This directory describes roles. Individual profiles require a verified appointment and the member’s consent."
        actionHref="/about" actionLabel="About the branch" />
    </div>
  );
}
