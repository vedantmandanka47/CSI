'use client';
import { MotionInput, MotionDetails } from '@/components/ui/motion-controls';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { apiClient } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/field';
import { Notice } from '@/components/ui/feedback';
import { useAction } from '@/components/operations';
export function GuestPass({ id, end }: { id: string; end: string }) {
  const [qr, setQr] = useState('');
  const { busy, feedback, run } = useAction();
  useEffect(() => {
    let active = true;
    const token = location.hash.match(/^#guest-pass=(csi_guest\.[a-f0-9]{64})$/)?.[1];
    if (token)
      void import('qrcode')
        .then((q) => q.toDataURL(token, { width: 320 }))
        .then((url) => {
          if (active) setQr(url);
        })
        .catch(() => {
          if (active) setQr('failed');
        });
    return () => {
      active = false;
    };
  }, [id]);
  if (qr === 'failed') return <Notice error>Reopen your pass email to reload the QR.</Notice>;
  if (qr)
    return (
      <div className="space-y-2">
        <h3 className="font-bold">Guest attendance pass</h3>
        <Image unoptimized width={320} height={320} src={qr} alt="Guest attendance QR" />
        Show this private code at check-in.
      </div>
    );
  if (Date.parse(end) <= Date.now()) return null;
  return (
    <MotionDetails className="border-t pt-4">
      <summary className="cursor-pointer font-semibold">Get a guest attendance pass</summary>
      <form
        className="mt-4 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const values = Object.fromEntries(new FormData(e.currentTarget));
          void run(
            () =>
              apiClient.post('/events/' + id + '/guest-pass', {
                ...values,
                consent_data_processing: true,
              }),
            'Check your inbox for your pass. CSI account holders should use their member ID.',
          );
        }}
      >
        <p className="text-sm">
          For guests without a CSI account. This QR is for attendance only. Follow the organizer’s
          registration instructions separately.
        </p>
        <Input
          id="pass-name"
          label="Full name"
          name="name"
          required
          minLength={2}
          maxLength={100}
        />
        <Input id="pass-email" label="Email for pass delivery" name="email" type="email" required />
        <Input
          id="pass-college"
          label="College"
          name="college"
          required
          minLength={2}
          maxLength={150}
        />
        <Input
          id="pass-phone"
          label="Phone"
          name="phone"
          type="tel"
          required
          minLength={8}
          maxLength={20}
        />
        <label className="block text-sm">
          <MotionInput type="checkbox" required /> I agree to CSI processing my details for event
          attendance.
        </label>
        <Button type="submit" isLoading={busy}>
          Email my pass
        </Button>
        {feedback}
      </form>
    </MotionDetails>
  );
}
