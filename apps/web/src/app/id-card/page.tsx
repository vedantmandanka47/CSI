'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { SingleIdCardResponseSchema } from '@csi/shared';
import { MemberPage } from '@/components/member/member-page';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Notice } from '@/components/ui/feedback';
import { apiClient } from '@/lib/api-client';
import { memberDate, membershipState } from '@/lib/member-records';

async function loadCard(signal: AbortSignal) {
  // Refresh before the API's 60-second pass expires, including network time.
  const refreshAt = Date.now() + 55000;
  const { data } = SingleIdCardResponseSchema.parse(
    await apiClient.get('/me/id-card', { signal, cache: 'no-store' }),
  );
  const { qr_token, ...profile } = data;
  const qr =
    membershipState(profile.status, profile.valid_until) === 'active'
      ? await (
          await import('qrcode')
        ).default.toDataURL(qr_token, { scale: 8, margin: 4, errorCorrectionLevel: 'M' })
      : null;
  return { profile, qr, refreshAt };
}

function Pass({
  card,
  reload,
}: {
  card: Awaited<ReturnType<typeof loadCard>>;
  reload: () => void;
}) {
  const { profile, qr, refreshAt } = card;
  const [now, setNow] = useState(Date.now);
  const status = membershipState(profile.status, profile.valid_until, now);
  useEffect(() => {
    if (!qr || status !== 'active') return;
    function tick() {
      const current = Date.now();
      if (current >= refreshAt) {
        reload();
        return;
      }
      setNow(current);
    }
    const timer = window.setInterval(tick, 1000);
    document.addEventListener('visibilitychange', tick);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [qr, status, refreshAt, reload]);
  if (status !== 'active' || !qr)
    return (
      <Notice error>
        Membership {status}. Contact the branch to review your eligibility before check-in.
      </Notice>
    );
  return (
    <Card className="identity-pass mx-auto max-w-md space-y-4 text-center">
      <Badge variant="success">Active member</Badge>
      <div className="space-y-1 break-words">
        <h2 className="font-display text-2xl font-bold">{profile.name}</h2>
        {profile.enrollment_no && <p className="font-mono text-base">{profile.enrollment_no}</p>}
        <p className="text-sm text-text-muted">
          {[profile.branch, profile.year && 'Year ' + profile.year].filter(Boolean).join(' · ')}
        </p>
      </div>
      {now < refreshAt && (
        <Image
          unoptimized
          src={qr}
          alt="Rotating membership QR code for attendance"
          width={336}
          height={336}
          className="mx-auto h-auto aspect-square w-full max-w-[336px]"
        />
      )}
      <p className="text-sm text-text-muted">
        New code in {Math.max(0, Math.ceil((refreshAt - now) / 1000))} seconds
      </p>
      <div className="space-y-2 rounded-xl bg-surface-raised p-4">
        <p className="font-semibold">Valid until {memberDate(profile.valid_until)}</p>
        <p className="text-sm text-text-muted">
          Show this screen at check-in. Keep your QR code private.
        </p>
        <Button variant="secondary" onClick={reload}>
          Refresh code
        </Button>
      </div>
    </Card>
  );
}
export default function IdCard() {
  return (
    <MemberPage title="Member ID" load={loadCard}>
      {(card, reload) => <Pass card={card} reload={reload} />}
    </MemberPage>
  );
}
