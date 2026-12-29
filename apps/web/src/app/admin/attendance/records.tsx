'use client';
import { MotionInput, MotionDetails } from '@/components/ui/motion-controls';
import { MotionList } from '@/components/ui/motion-presence';
import { useState } from 'react';
import { ActionDialog, useAction, useRecords } from '@/components/operations';
import { apiClient } from '@/lib/api-client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Select } from '@/components/ui/field';
import { readFile } from '@/components/workspace/assets';
type Row = {
  version: string;
  status: string;
  id: string;
  name: string;
  session: string;
  date: string;
  type: string;
};
type Summary = {
  rights: {
    correct: boolean;
    manage: boolean;
    review: boolean;
    download: boolean;
    allowed: string[];
    mode: string;
    revision: number;
  };
  verified: number;
  imported?: number;
  choices?: string[];
  rejected: Row[];
  pending: Row[];
  records: Row[];
};
type Preview = { count: number; digest: string; sample: { email: string; enrollment: string }[] };
function description(row: Row) {
  return [row.name, row.type, row.session, new Date(row.date).toLocaleString()].join(' · ');
}
export function Records({ id }: { id: string }) {
  const path = '/attendance/events/' + id;
  const { data, feedback, error, reload } = useRecords<Summary>(path);
  const [review, setReview] = useState<Row>();
  const [correction, setCorrection] = useState<Row>();
  const [settings, setSettings] = useState(false);
  if (error?.status === 403) return null;
  if (!data) return feedback;
  const r = data.rights;
  const save = async (payload: object) => {
    await apiClient.post(path, { ...payload, revision: r.revision });
    reload();
  };
  return (
    <Card className="space-y-4 break-words">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-xl font-bold">{data.verified} verified attendees</h2>
        <Button variant="secondary" onClick={reload}>
          Refresh attendance
        </Button>
      </div>
      <p>
        {r.mode === 'list' ? 'External list check-in' : 'Open check-in'}
        {data.imported !== undefined && r.mode === 'list'
          ? ' · ' + data.imported + ' imported'
          : ''}
      </p>
      {r.manage && r.mode === 'list' && (
        <ImportList path={path} revision={r.revision} reload={reload} />
      )}
      {r.review && (
        <section className="space-y-2">
          <h3 className="font-bold">Registration mismatches ({data.pending.length})</h3>
          {data.pending.map((row) => (
            <div
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-2 border-t py-2"
            >
              <p>{description(row)}</p>
              <Button onClick={() => setReview(row)}>Review</Button>
            </div>
          ))}
        </section>
      )}
      {!!data.records.length && (
        <MotionDetails>
          <summary className="cursor-pointer font-semibold">Verified check-ins</summary>
          <MotionList as="ul" className="max-h-72 overflow-auto">
            {data.records.map((row) => (
              <li key={row.id} className="py-2">
                {description(row)}{' '}
                {r.correct && (
                  <Button variant="secondary" onClick={() => setCorrection(row)}>
                    Withdraw check-in
                  </Button>
                )}
              </li>
            ))}
          </MotionList>
        </MotionDetails>
      )}
      {r.correct && !!data.rejected.length && (
        <MotionDetails>
          <summary className="cursor-pointer font-semibold">Rejected check-ins</summary>
          {data.rejected.map((row) => (
            <p className="py-2" key={row.id}>
              {description(row)}{' '}
              <Button variant="secondary" onClick={() => setCorrection(row)}>
                Restore check-in
              </Button>
            </p>
          ))}
        </MotionDetails>
      )}
      {correction && (
        <ActionDialog
          title="Correct attendance"
          confirm={correction.status === 'verified' ? 'Withdraw check-in' : 'Restore check-in'}
          onDismiss={() => setCorrection(undefined)}
          onSubmit={(f) =>
            save({
              action: 'correct',
              version: correction.version,
              id: correction.id,
              accept: correction.status === 'rejected',
              verified: true,
              reason: f.get('reason'),
            })
          }
        >
          <p>{description(correction)}</p>
          <p>
            One verified session keeps this event in the personal report. This decision is logged.
          </p>
          <Input
            id="correction"
            name="reason"
            label="Reason for correction"
            minLength={3}
            maxLength={500}
            required
          />
          <label className="block">
            <MotionInput required type="checkbox" /> I verified the attendee and session.
          </label>
        </ActionDialog>
      )}
      {data.choices && (
        <Button variant="secondary" onClick={() => setSettings(true)}>
          Configure export fields
        </Button>
      )}
      {r.download && <Downloads path={path} allowed={r.allowed} />}
      {settings && (
        <ActionDialog
          title="Allowed export fields"
          confirm="Save fields"
          onDismiss={() => setSettings(false)}
          onSubmit={(form) => save({ action: 'fields', fields: form.getAll('field') })}
        >
          <p>Choose at least one field for all attendee downloads from this event.</p>
          {data.choices?.map((f) => (
            <label className="block" key={f}>
              <MotionInput
                type="checkbox"
                name="field"
                value={f}
                defaultChecked={r.allowed.includes(f)}
              />{' '}
              {f}
            </label>
          ))}
        </ActionDialog>
      )}
      {review && (
        <ActionDialog
          title="Review registration mismatch"
          confirm="Record decision"
          onDismiss={() => setReview(undefined)}
          onSubmit={(form) =>
            save({
              action: 'resolve',
              id: review.id,
              accept: form.get('decision') === 'accept',
              reason: form.get('reason'),
              verified: true,
            })
          }
        >
          <p>{description(review)}</p>
          <Select id="decision" label="Decision" name="decision" required defaultValue="">
            <option value="">Choose a decision</option>
            <option value="accept">Verify attendance</option>
            <option value="reject">Reject check-in</option>
          </Select>
          <Input
            id="reason"
            name="reason"
            label="Reason for decision"
            required
            minLength={3}
            maxLength={500}
          />
          <label className="block">
            <MotionInput type="checkbox" required /> I checked the attendee’s identity and registration.
          </label>
        </ActionDialog>
      )}
    </Card>
  );
}
function Downloads({ path, allowed }: { path: string; allowed: string[] }) {
  const [fields, set] = useState(allowed);
  return (
    <fieldset className="flex flex-wrap gap-4">
      <legend className="mb-2 font-bold">Download verified attendees</legend>
      {allowed.map((f) => (
        <label key={f}>
          <MotionInput
            type="checkbox"
            checked={fields.includes(f)}
            onChange={(e) => set(e.target.checked ? [...fields, f] : fields.filter((v) => v !== f))}
          />{' '}
          {f}
        </label>
      ))}
      {!!fields.length &&
        ['csv', 'xlsx'].map((format) => (
          <a
            key={format}
            className="font-bold text-primary underline"
            href={'/api' + path + '/export/' + format + '?fields=' + fields.join(',')}
          >
            {format === 'csv' ? 'CSV' : 'Excel'}
          </a>
        ))}
    </fieldset>
  );
}
function ImportList({
  path,
  revision,
  reload,
}: {
  path: string;
  revision: number;
  reload: () => void;
}) {
  const { busy, feedback, run } = useAction();
  const [preview, set] = useState<Preview & { file: { name: string; data: string } }>();
  return (
    <MotionDetails>
      <summary className="cursor-pointer font-semibold">Import registration list</summary>
      <div className="mt-3 space-y-3">
        <p>
          Use email or enrollment columns in CSV or Excel. If both are filled, both must match. Up
          to 5,000 rows and 2 MB. Replacing the list leaves existing check-ins unchanged.
        </p>
        <Input
          label="Preview file"
          type="file"
          accept=".csv,.xlsx"
          id="roster"
          disabled={busy}
          onChange={(e) => {
            const selected = e.target.files?.[0];
            set(undefined);
            e.target.value = '';
            if (selected)
              void run(async () => {
                if (selected.size > 2097152) throw new Error('Select a file up to 2 MB.');
                const file = { name: selected.name, data: await readFile(selected) };
                set({
                  ...(await apiClient.post<Preview>(path, { ...file, action: 'list', revision })),
                  file,
                });
              });
          }}
        />
        {feedback}
        {preview && (
          <>
            <p>
              {preview.count} registrations in {preview.file.name}
            </p>
            <MotionList as="ul">
              {preview.sample.map((row) => (
                <li key={row.email || row.enrollment}>
                  {row.email} {row.enrollment}
                </li>
              ))}
            </MotionList>
            <Button
              disabled={busy}
              onClick={() =>
                void run(async () => {
                  await apiClient.post(path, {
                    ...preview.file,
                    action: 'list',
                    revision,
                    digest: preview.digest,
                  });
                  reload();
                })
              }
            >
              Replace registration list
            </Button>
          </>
        )}
      </div>
    </MotionDetails>
  );
}
