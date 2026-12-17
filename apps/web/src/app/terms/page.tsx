import React from 'react';
import Link from 'next/link';

export const metadata = {
  title: 'Terms of Use — CSI GCET SB',
  description: 'Terms of use and institutional code of conduct for the Computer Society of India GCET Student Branch platform.',
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="space-y-3">
        <div className="inline-flex items-center gap-2 rounded bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary border border-primary/20">
          Institutional Governance
        </div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-text sm:text-4xl">
          Platform Terms of Use &amp; Conduct
        </h1>
        <p className="text-xs text-text-muted">
          Last Reviewed: Academic Session 2026-27 &bull; G H Patel College of Engineering &amp; Technology
        </p>
      </div>

      {/* Structured Terms Content */}
      <div className="space-y-6">
        <section className="card space-y-3">
          <h2 className="font-display text-lg font-bold text-text">1. Membership &amp; Account Eligibility</h2>
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            Access to the CSI GCET Student Branch portal is granted to enrolled students, faculty counselors, and
            authorized committee members of G H Patel College of Engineering &amp; Technology. Users must provide
            accurate institutional details during registration and maintain the confidentiality of their credentials.
          </p>
        </section>

        <section className="card space-y-3">
          <h2 className="font-display text-lg font-bold text-text">2. Event Registration &amp; Attendance</h2>
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            Event seats and workshop capacities are allocated on a registered-member basis. Attendance check-ins
            via digital ID QR codes or TOTP verification must be completed personally; proxy check-ins or sharing
            verification tokens are prohibited and subject to membership review.
          </p>
        </section>

        <section className="card space-y-3">
          <h2 className="font-display text-lg font-bold text-text">3. Digital Credentials &amp; Certificates</h2>
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            Digital ID passes, participation transcripts, and certificates issued by CSI GCET SB remain verifiable
            institutional records. Any tampering, misrepresentation, or unauthorized reproduction of issued
            certificates may result in revocation recorded in the branch audit log.
          </p>
        </section>

        <section className="card space-y-3">
          <h2 className="font-display text-lg font-bold text-text">4. Acceptable Platform Use</h2>
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            Users must not attempt to bypass role-based access controls, automate unauthorized requests, or disrupt
            branch services. Committee workspaces and administrative tools are restricted to assigned roles for
            official branch operations.
          </p>
        </section>

        <section className="card space-y-3">
          <h2 className="font-display text-lg font-bold text-text">5. Governance &amp; Updates</h2>
          <p className="text-xs sm:text-sm text-text-muted leading-relaxed">
            These terms are governed by the CSI GCET Student Branch executive board under faculty supervision and
            may be updated for each academic term. For questions, contact the branch secretariat or review our{' '}
            <Link href="/privacy" className="font-semibold text-primary hover:underline">
              Data Protection &amp; Privacy Policy
            </Link>
            .
          </p>
        </section>
      </div>

      <div className="border-t border-border pt-4">
        <Link href="/" className="text-xs font-semibold text-primary hover:underline">
          Return to Branch Homepage
        </Link>
      </div>
    </div>
  );
}
