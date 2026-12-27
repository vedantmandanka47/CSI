import { OfficialContact } from '@/components/official-contact';
import { publicMetadata } from '@/lib/site-metadata';
import React from 'react';
import Link from 'next/link';

export const metadata = publicMetadata(
  '/privacy',
  'Data Protection & Privacy — CSI GCET SB',
  'Data protection and student privacy governance of the Computer Society of India GCET Student Branch.',
);

export default function PrivacyPage() {
  return (
    <div className="mx-auto reading-page max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-5">
      {/* Header */}
      <div className="space-y-3">
        <h1 className="font-display text-3xl font-bold tracking-tight text-text sm:text-4xl">
          Data Protection &amp; Student Privacy Policy
        </h1>
        <p className="text-sm text-text-muted">
          G H Patel College of Engineering &amp; Technology
        </p>
      </div>

      {[
        ['Accounts and membership', 'The branch uses your name, enrollment number, verified email, optional phone and recovery address, and academic details to manage membership and account access. Profiles can include a photo and a photo consent preference. The system records applications, amounts, payment references, receipts and refunds.'],
        ['Events and guests', 'Event records include registration, attendance, certificates and skills. Guest registration may collect name, email, college, phone number and a consent response. Committees can upload event photos, videos and reports. Registration links may take you to an external organizer.'],
        ['Access and service providers', 'Authorized roles use records for their assigned work. The portal sends verification links, notices and records through its configured email service. Files use branch server storage or a configured object storage service. Authorized teams can download documents and keep separate branch archives.'],
        ['Cookies and logs', 'Session cookies keep you signed in. A separate security cookie protects form submissions. The service stores password hashes, sign-in sessions and activity records. Requests and security logs can include IP addresses, device information and timestamps.'],
        ['Retention', 'The standard recovery window lasts seven days after membership expiry. A pending paid renewal or Mentor appointment can delay deletion. Audit identifiers normally remain for one calendar month, and database backups rotate over seven days. Guest details are normally anonymized after a concluded event passes the 90-day retention period. Motion uploads expire within seven days. Shared reports follow annual handover decisions.'],
        ['Questions and deletion requests', 'For a correction, removal request or question about a photo, approach the branch President or Faculty Advisor. Identify the record or event and use your verified account email. Never share a password or verification code.'],
      ].map(([title, text]) => (
        <section key={title} className="reading-topic">
          <h2 className="font-display text-lg font-bold">{title}</h2>
          <p className="leading-relaxed text-text-muted">{text}</p>
        </section>
      ))}

      <OfficialContact subject="Correction, deletion, consent withdrawal or privacy complaint" />
      <div className="border-t border-border pt-4">
        <Link href="/" className="text-sm font-semibold text-primary hover:underline">
          Return to Branch Homepage
        </Link>
      </div>
    </div>
  );
}
