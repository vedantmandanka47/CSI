import { OfficialContact } from '@/components/official-contact';
import { publicMetadata } from '@/lib/site-metadata';
import { ButtonLink } from '@/components/ui/button';
import Link from 'next/link';

export const metadata = publicMetadata(
  '/terms',
  'Terms of Use — CSI GCET SB',
  'Terms of use and institutional code of conduct for the Computer Society of India GCET Student Branch platform.',
);

export default function TermsPage() {
  return (
    <div className="public-feedback mx-auto reading-page max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-5">
      {/* Header */}
      <div className="space-y-3">
        <h1 className="font-display text-3xl font-bold tracking-tight text-text sm:text-4xl">
          Platform Terms of Use &amp; Conduct
        </h1>
        <p className="text-sm text-text-muted">
          G H Patel College of Engineering &amp; Technology
        </p>
      </div>

      {/* Structured Terms Content */}
      <div className="space-y-6">
        <section className="reading-topic">
          <h2 className="font-display text-lg font-bold text-text">1. Membership &amp; Account Eligibility</h2>
          <p className="text-sm sm:text-base text-text-muted leading-relaxed">
            Access to the CSI GCET Student Branch portal is granted to enrolled students, faculty counselors, and
            authorized committee members of G H Patel College of Engineering &amp; Technology. Users must provide
            accurate institutional details during registration and maintain the confidentiality of their credentials.
          </p>
        </section>

        <section className="reading-topic">
          <h2 className="font-display text-lg font-bold text-text">2. Event Registration &amp; Attendance</h2>
          <p className="text-sm sm:text-base text-text-muted leading-relaxed">
            Event seats and workshop capacities are allocated on a registered-member basis. Attendance check-ins
            via digital ID QR codes or TOTP verification must be completed personally; proxy check-ins or sharing
            verification tokens are prohibited and subject to membership review.
          </p>
        </section>

        <section className="reading-topic">
          <h2 className="font-display text-lg font-bold text-text">3. Digital Credentials &amp; Certificates</h2>
          <p className="text-sm sm:text-base text-text-muted leading-relaxed">
            Digital ID passes, participation transcripts, and certificates issued by CSI GCET SB remain verifiable
            institutional records. Any tampering, misrepresentation, or unauthorized reproduction of issued
            certificates may result in revocation recorded in the branch audit log.
          </p>
        </section>

        <section className="reading-topic">
          <h2 className="font-display text-lg font-bold text-text">4. Acceptable Platform Use</h2>
          <p className="text-sm sm:text-base text-text-muted leading-relaxed">
            Users must not attempt to bypass role-based access controls, automate unauthorized requests, or disrupt
            branch services. Committee workspaces and administrative tools are restricted to assigned roles for
            official branch operations.
          </p>
        </section>

        <section className="reading-topic">
          <h2 className="font-display text-lg font-bold text-text">5. Membership fees and payment questions</h2>
          <p className="leading-relaxed text-text-muted">Each drive sets its fees and durations. Check the amount shown for your selected plan before paying. The Treasurer checks payment and the President or Vice President reviews the application. A rejected paid application is marked for a full refund. For a payment discrepancy, show your receipt or transaction reference to the Treasurer.</p>
        </section>
        <section className="reading-topic">
          <h2 className="font-display text-lg font-bold text-text">6. Governance &amp; Updates</h2>
          <p className="text-sm sm:text-base text-text-muted leading-relaxed">
            These terms are governed by the CSI GCET Student Branch executive board under faculty supervision and
            may be updated for each academic term. For questions, contact the branch secretariat or review our{' '}
            <Link href="/privacy" className="rounded-md font-semibold text-primary underline underline-offset-2 hover:text-primary-hover">
              Data Protection &amp; Privacy Policy
            </Link>
            .
          </p>
        </section>
      </div>

      <OfficialContact subject="Membership payment dispute" />
      <div className="border-t border-border pt-4">
        <ButtonLink href="/" variant="secondary">
          Return to Branch Homepage
        </ButtonLink>
      </div>
    </div>
  );
}
