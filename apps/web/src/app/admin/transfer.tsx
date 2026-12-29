'use client';
import { MotionInput } from '@/components/ui/motion-controls';
import { useState } from 'react';
import { Select, Input } from '@/components/ui/field';
import { Button } from '@/components/ui/button';
import { apiClient } from '@/lib/api-client';
export function Transfer({
  people,
  emergency = false,
}: {
  people: { id: string; name: string; email: string }[];
  emergency?: boolean;
}) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setBusy(true);
        try {
          const result = await apiClient.post<{ message: string }>(
            emergency ? '/admin/emergency-handover' : '/admin/settings/transfer',
            {
              userId: f.get('successor'),
              end: new Date(String(f.get('end'))).toISOString(),
              reason: f.get('reason'),
            },
          );
          if (emergency) setMessage(result.message);
          else window.location.replace('/login');
        } catch (e) {
          setMessage(e instanceof Error ? e.message : 'Transfer failed.');
        } finally {
          setBusy(false);
        }
      }}
    >
      <p>
        The transfer takes effect immediately. Both Presidents must sign in again. The outgoing
        President becomes a Mentor.{' '}
        {!emergency && 'Outgoing Vice Presidents also become Mentors unless taking the presidency.'}
      </p>
      <Select label="Incoming President" id="successor" name="successor" required>
        <option value="">Select an active member</option>
        {people.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} · {p.email}
          </option>
        ))}
      </Select>
      <Input label="Tenure ends (local time)" type="datetime-local" id="end" name="end" required />
      <Input
        label="Reason"
        id="transfer-reason"
        name="reason"
        minLength={5}
        maxLength={300}
        required
      />
      <label className="block">
        <MotionInput type="checkbox" required /> I confirm the transfer of administrative authority.
      </label>
      <Button type="submit" disabled={busy}>
        Transfer presidency
      </Button>
      <p role="status">{message}</p>
    </form>
  );
}
