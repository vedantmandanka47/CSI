import { publicMetadata } from '@/lib/site-metadata';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { SectionHeader } from '@/components/ui/section-header';

export const metadata = publicMetadata(
  '/about',
  'About the student branch | CSI GCET SB',
  'How GCET students learn engineering skills, run events and document their projects through the Computer Society of India.',
);

const goals = [
  ['Learn from practitioners', 'Ask alumni and engineers how they design, test and maintain software in their day-to-day work.'],
  ['Practice in the lab', 'Work through technical workshops on web development, distributed systems, cloud infrastructure and security.'],
  ['Lead a student team', 'Plan a workshop, coordinate volunteers or help a committee run a campus competition.'],
  ['Document your work', 'Keep track of participation in your activity passport and share verifiable certificates when issued.'],
];

export default function AboutPage() {
  return (
    <div className="public-feedback mx-auto chapter-intro max-w-6xl space-y-8 px-4 py-12 sm:px-6 lg:px-8">
      <SectionHeader as="h1" title="About CSI GCET" />
      <div className="grid gap-5 rounded-xl bg-surface p-6 md:grid-cols-2 md:gap-10 md:p-9 leading-relaxed text-text-muted">
        <p>The Computer Society of India (CSI) was founded in 1965. It brings students, researchers, educators and computing professionals together through conferences, publications and local chapters.</p>
        <p>Our student branch is based at G H Patel College of Engineering &amp; Technology in Vallabh Vidyanagar, under Charutar Vidyamandal. Students work with faculty and alumni to turn classroom topics into hands-on labs, coding competitions and technical talks.</p>
      </div>
      <section className="space-y-6">
        <SectionHeader title="What students do here" />
        <div className="chapter-tiles grid sm:grid-cols-2">
          {goals.map(([title, description]) => (
            <Card key={title} className="space-y-2">
              <h3 className="font-display text-lg font-bold">{title}</h3>
              <p className="text-sm leading-relaxed text-text-muted">{description}</p>
            </Card>
          ))}
        </div>
      </section>
      <nav aria-label="Explore the branch" className="flex flex-wrap gap-3">
        <ButtonLink href="/events">Find an event</ButtonLink>
        <ButtonLink href="/team" variant="secondary">Meet the committees</ButtonLink>
        <ButtonLink href="/#join" variant="secondary">Membership information</ButtonLink>
      </nav>
    </div>
  );
}
