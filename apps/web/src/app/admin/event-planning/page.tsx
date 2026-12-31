'use client';
import { useState } from 'react';

import { EventCategory } from '@csi/shared';
import { OperationsPage, ActionDialog, useAction, useRecords } from '@/components/operations';
import { Card } from '@/components/ui/card';
import { Input, Select, Textarea } from '@/components/ui/field';
import { Button, ButtonLink } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Notice } from '@/components/ui/feedback';
import { apiClient } from '@/lib/api-client';

type Details = {
  title: string;
  description: string;
  category: string;
  start: string;
  end: string;
  venueId: string;
  count: number;
  interval: number;
  skills: string[];
  workflow: string[];
  guests: string;
  sponsors: string;
  questions: string;
  requestedBy: string;
};
type Occurrence = {
  budget?: { paise: number; state: string; description: string };
  id: string;
  revision: number;
  slug: string;
  state: string;
  venueId: string;
  startsAt: string;
  endsAt: string;
  confirmation: string | null;
  completedSteps: number[];
  registrationUrl: string | null;
  registrationOpensAt: string | null;
  registrationClosesAt: string | null;
  capacity: number;
  eligibility: string | null;
  checkIn: string;
  walkIns: boolean;
  outreach: boolean;
};
type Plan = {
  id: string;
  committeeId: string;
  details: Details;
  state: string;
  reason: string | null;
  events: Occurrence[];
};
type Data = {
  plans: Plan[];
  rights: {
    lead: boolean;
    canPropose: boolean;
    canReserve: boolean;
    canEdit: boolean;
    president: boolean;
    faculty: boolean;
    heads: string[];
    committees: { id: string; name: string }[];
  };
  venues: { id: string; name: string; capacity: number }[];
  calendar: { startsAt: string; endsAt: string; venueId: string }[];
};
const path = '/event-planning';
const stamp = (s: string) =>
  new Date(s).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    timeStyle: 'short',
  });
const local = (s?: string | null) =>
  s ? new Date(Date.parse(s) + 19800000).toISOString().slice(0, 16) : '';
const iso = (form: FormData, key: string) =>
  new Date(String(form.get(key)) + ':00+05:30').toISOString();
const lines = (f: FormData, key: string) =>
  String(f.get(key))
    .split('\n')
    .map((v) => v.trim())
    .filter(Boolean);
const venueName = (data: Data, id: string) =>
  data.venues.find((v) => v.id === id)?.name ?? 'Unavailable venue';
function checkedSlot(data: Data) {
  const params = new URLSearchParams(window.location.search);
  const venue = params.get('venue_id'),
    start = params.get('starts_at'),
    end = params.get('ends_at');
  if (
    !start ||
    !end ||
    !venue ||
    !data.venues.some((v) => v.id === venue) ||
    !(Date.parse(start) < Date.parse(end)) ||
    !Number.isFinite(new Date(Date.parse(end) + 19800000).getTime())
  )
    return;
  return { venue, start: local(start), end: local(end) };
}
function Slot({
  data,
  venueId,
  initial,
}: {
  data: Data;
  venueId?: string;
  initial?: ReturnType<typeof checkedSlot>;
}) {
  return (
    <>
      <Select
        label="Venue"
        required
        id="venue"
        name="venueId"
        defaultValue={venueId ?? initial?.venue}
      >
        <option value="">Choose a venue</option>
        {data.venues.map((v) => (
          <option key={v.id} value={v.id}>
            {v.name} · {v.capacity} seats
          </option>
        ))}
      </Select>
      <Input
        id="start"
        type="datetime-local"
        required
        label="Start (IST)"
        name="start"
        defaultValue={initial?.start}
      />
      <Input
        id="end"
        type="datetime-local"
        required
        label="End (IST)"
        name="end"
        defaultValue={initial?.end}
      />
    </>
  );
}
export default function Page() {
  return (
    <OperationsPage memberFeedback title="Event planning">
      <Board />
    </OperationsPage>
  );
}
function Board() {
  const { data, refresh, feedback } = useRecords<Data>(path);
  const [initial, setInitial] = useState<ReturnType<typeof checkedSlot>>();
  const [draft, setDraft] = useState<Plan | 'new'>(),
    [search, setSearch] = useState(''),
    [room, setRoom] = useState('');
  const [target, setTarget] = useState('');
  const [submitted, setSubmitted] = useState('');
  const action = useAction();
  if (!data) return feedback;
  const { rights: r, plans } = data;
  const base = draft === 'new' ? undefined : draft,
    d = base?.details;
  const save = async (payload: object) => {
    await apiClient.post(path, payload);
    refresh();
  };
  const show = plans.filter((p) => p.details.title.toLowerCase().includes(search.toLowerCase()));
  const slots = data.calendar.filter((c) => !room || c.venueId === room);
  return (
    <>
      <div className="action-shelf flex flex-wrap items-end gap-3 justify-between">
        <Input
          label="Search proposals"
          type="search"
          id="search"
          value={search}
          onChange={(e) => {
            setSubmitted('');
            setSearch(e.target.value);
          }}
        />
        {r.canPropose && (
          <Button
            onClick={() => {
              setSubmitted('');
              setInitial(checkedSlot(data));
              setDraft('new');
            }}
          >
            New proposal
          </Button>
        )}
      </div>
      <Card>
        <details>
          <summary className="cursor-pointer font-semibold">
            Venue calendar · {slots.length} reserved dates
          </summary>
          <div className="mt-4 space-y-3">
            <Select
              label="Filter venue"
              id="room"
              value={room}
              onChange={(e) => setRoom(e.target.value)}
            >
              <option value="">All venues</option>
              {data.venues.map((v) => (
                <option value={v.id} key={v.id}>
                  {v.name}
                </option>
              ))}
            </Select>
            <p className="text-sm text-text-muted">
              Tentative and confirmed reservations in Indian Standard Time. The college approves
              room use separately.
            </p>
            {slots.map((c) => (
              <p className="border-t border-border pt-3" key={c.venueId + c.startsAt}>
                <strong>{venueName(data, c.venueId)}</strong> · {stamp(c.startsAt)} –{' '}
                {stamp(c.endsAt)}
              </p>
            ))}
          </div>
        </details>
      </Card>
      {submitted && <Notice>{submitted}</Notice>}
      {draft && (
        <ActionDialog
          motion
          title={base ? 'Reuse proposal' : 'New proposal'}
          confirm="Submit to Head"
          onDismiss={() => setDraft(undefined)}
          onSubmit={async (f) => {
            const { committeeId, ...values } = Object.fromEntries(f);
            await save({
              action: 'propose',
              committeeId,
              details: {
                ...values,
                requestedBy: f.get('requestedBy') ?? '',
                start: iso(f, 'start'),
                end: iso(f, 'end'),
                count: Number(f.get('count')),
                interval: Number(f.get('interval')),
                workflow: lines(f, 'workflow'),
                skills: lines(f, 'skills'),
              },
            });
            setSubmitted(String(f.get('title')) + ' submitted for Head review.');
            setSearch('');
          }}
        >
          <Select
            id="team"
            label="Responsible committee"
            name="committeeId"
            required
            defaultValue={base?.committeeId}
          >
            {r.committees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          {(r.lead || r.faculty) && (
            <Input
              id="by"
              name="requestedBy"
              label="Requesting professor"
              optional
              maxLength={150}
            />
          )}
          <Input
            id="title"
            label="Event title"
            name="title"
            required
            maxLength={160}
            defaultValue={d?.title}
          />
          <Select id="category" name="category" label="Format" defaultValue={d?.category}>
            {Object.values(EventCategory).map((c) => (
              <option key={c} value={c}>
                {c.replaceAll('_', ' ')}
              </option>
            ))}
          </Select>
          <Textarea
            id="description"
            label="Public description"
            name="description"
            required
            minLength={3}
            maxLength={8000}
            defaultValue={d?.description}
          />
          <Textarea
            id="skills"
            label="Announced skills"
            hint="One skill per line, shared by all sessions."
            name="skills"
            optional
            defaultValue={d?.skills.join('\n')}
          />
          <Slot data={data} venueId={d?.venueId} initial={base ? undefined : initial} />
          <div className="grid grid-cols-2 gap-3">
            <Input
              type="number"
              label="Occurrences"
              id="count"
              name="count"
              required
              min={1}
              max={26}
              defaultValue={d?.count ?? 1}
            />
            <Input
              type="number"
              label="Days apart"
              id="interval"
              name="interval"
              required
              min={1}
              max={365}
              defaultValue={d?.interval ?? 7}
            />
          </div>
          <Textarea
            label="Sponsors"
            name="sponsors"
            id="sponsors"
            optional
            maxLength={1000}
            defaultValue={d?.sponsors}
          />
          <Textarea
            label="Guest requirements"
            name="guests"
            id="guests"
            optional
            maxLength={1000}
            defaultValue={d?.guests}
          />
          <Textarea
            label="Workshop questions or notes"
            name="questions"
            id="questions"
            optional
            maxLength={2000}
            defaultValue={d?.questions}
          />
          <Textarea
            label="Workflow"
            hint="One step per line. Edit these steps before sending the proposal."
            id="workflow"
            name="workflow"
            required
            defaultValue={
              d?.workflow.join('\n') ??
              'Prepare permission letter\nReview event artwork\nConfirm volunteers'
            }
          />
        </ActionDialog>
      )}
      {!show.length && <p>No matching proposals.</p>}
      {show.map((p) => {
        const d = p.details,
          step =
            r.canEdit && p.state === 'submitted' && r.heads.includes(p.committeeId)
              ? 'endorse'
              : p.state === 'endorsed' && r.lead && r.canEdit
                ? 'approve'
                : null;
        return (
          <Card className="proposal-record space-y-4 break-words" key={p.id}>
            <Badge variant="primary">
              {p.state} · {r.committees.find((c) => c.id === p.committeeId)?.name}
            </Badge>
            <h2 className="font-display font-bold text-2xl">{d.title}</h2>
            <p>
              {d.category.replaceAll('_', ' ')} · {venueName(data, d.venueId)} · {stamp(d.start)} –{' '}
              {stamp(d.end)} IST{' '}
              {d.count > 1 && ' · ' + d.count + ' dates every ' + d.interval + ' days'}
            </p>
            {p.reason && (
              <p className="rounded-xl bg-surface-raised p-4">Revision reason · {p.reason}</p>
            )}
            <details>
              <summary className="cursor-pointer font-semibold">Proposal and workflow</summary>
              <div className="space-y-2 rounded-lg bg-surface-low p-4 whitespace-pre-line">
                <p>{d.description}</p>
                {Object.entries({
                  Skills: d.skills.join(', '),
                  Professor: d.requestedBy,
                  Sponsors: d.sponsors,
                  Guests: d.guests,
                  Questions: d.questions,
                  Workflow: d.workflow.join('\n'),
                }).map(
                  ([k, v]) =>
                    v && (
                      <p key={k}>
                        <strong>{k}</strong> · {v}
                      </p>
                    ),
                )}
                <a
                  className="md-action inline-flex rounded-pill bg-surface px-4 py-3 font-semibold text-primary"
                  download={'proposal-' + p.id + '.json'}
                  href={
                    'data:application/json;charset=utf-8,' +
                    encodeURIComponent(JSON.stringify(d, null, 2))
                  }
                >
                  Download proposal
                </a>
              </div>
            </details>
            <div className="flex flex-wrap gap-3">
              {r.canPropose && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSubmitted('');
                    setDraft(p);
                  }}
                >
                  Use as template
                </Button>
              )}
              {step && (
                <Button
                  disabled={action.busy}
                  onClick={() => {
                    setTarget(p.id);
                    setSubmitted('');
                    void action.run(
                      () => save({ action: 'review', id: p.id, step }),
                      step === 'endorse' ? 'Sent to leadership.' : 'Proposal approved.',
                    );
                  }}
                >
                  {step === 'endorse' ? 'Send to leadership' : 'Approve proposal'}
                </Button>
              )}
              {p.state === 'approved' && !p.events.length && r.canReserve && (
                <Button
                  disabled={action.busy}
                  onClick={() => {
                    setTarget(p.id);
                    void action.run(() => save({ action: 'hold', id: p.id }), 'Dates reserved.');
                  }}
                >
                  Reserve {d.count} {d.count === 1 ? 'date' : 'dates'}
                </Button>
              )}
            </div>
            {step && (
              <form
                className="flex flex-wrap gap-2 items-end"
                onSubmit={(e) => {
                  e.preventDefault();
                  const reason = new FormData(e.currentTarget).get('reason');
                  setTarget(p.id);
                  setSubmitted('');
                  void action.run(
                    () => save({ action: 'review', id: p.id, step: 'return', reason }),
                    'Returned for changes.',
                  );
                }}
              >
                <Input id={p.id} name="reason" required label="Revision reason" maxLength={1000} />
                <Button type="submit" variant="secondary" disabled={action.busy}>
                  Return for changes
                </Button>
              </form>
            )}
            {target === p.id && action.feedback}
            {p.events.map((e) => (
              <DatePanel key={e.id} data={data} event={e} workflow={d.workflow} save={save} />
            ))}
          </Card>
        );
      })}
    </>
  );
}
const labels = {
  confirm: 'Record college approval',
  registration: 'Save registration',
  postpone: 'Postpone date',
  cancel: 'Cancel date',
  publish: 'Publish event',
  outreach: 'Mark external guests notified',
};
function DatePanel({
  event: e,
  data,
  workflow,
  save,
}: {
  event: Occurrence;
  data: Data;
  workflow: string[];
  save: (v: object) => Promise<void>;
}) {
  const [dialog, setDialog] = useState<keyof typeof labels>();
  const action = useAction();
  const [message, setMessage] = useState('');
  const update = (name: string, params = {}) =>
    save({ action: name, id: e.id, revision: e.revision, ...params });
  const active = e.state !== 'cancelled' && Date.parse(e.endsAt) > Date.now();
  const button = (name: keyof typeof labels) => (
    <Button
      size="sm"
      variant={name === 'publish' ? 'primary' : 'secondary'}
      onClick={() => {
        setMessage('');
        setDialog(name);
      }}
    >
      {name === 'registration' ? 'Registration settings' : labels[name]}
    </Button>
  );
  return (
    <section className="space-y-3 border-t border-border pt-4">
      <h3 className="font-bold">
        {stamp(e.startsAt)} – {stamp(e.endsAt)} IST · {venueName(data, e.venueId)}
      </h3>
      <p>
        {e.state === 'cancelled' ? (
          'Cancelled'
        ) : e.state === 'published' ? (
          <ButtonLink
            variant="secondary"
            className="max-w-full whitespace-normal [overflow-wrap:anywhere]"
            href={'/events/' + e.slug}
          >
            Published · View event
          </ButtonLink>
        ) : e.confirmation ? (
          'College confirmed · Private'
        ) : (
          'Tentative hold · Private'
        )}
      </p>
      {data.rights.lead && (
        <ButtonLink
          variant="secondary"
          className="max-w-full whitespace-normal [overflow-wrap:anywhere]"
          href={'/admin/finance?event=' + e.id}
        >
          {e.budget
            ? 'Budget · ' +
              e.budget.state +
              ' · INR ' +
              (e.budget.paise / 100).toFixed(2) +
              ' · ' +
              e.budget.description
            : 'View event finances'}
        </ButtonLink>
      )}
      {e.confirmation && <p>Approval reference · {e.confirmation}</p>}
      {e.outreach && (
        <p className="rounded-xl bg-surface-raised p-4">
          Notify external participants through the registration platform. CSI can only reach known
          contacts.
        </p>
      )}
      {active && (
        <>
          <p>
            {e.registrationUrl
              ? 'External registration configured · ' + e.capacity + ' seats'
              : 'Awaiting registration settings from the President'}
          </p>
          {workflow.map((step, i) => (
            <label key={i} className="block">
              <input
                type="checkbox"
                checked={e.completedSteps.includes(i)}
                disabled={!data.rights.lead || !data.rights.canEdit || action.busy}
                onChange={() => {
                  setMessage('');
                  void action.run(() => update('progress', { index: i }));
                }}
              />{' '}
              {step}
            </label>
          ))}
        </>
      )}
      {message && <Notice>{message}</Notice>}
      {action.feedback}
      {data.rights.lead && data.rights.canEdit && (
        <div className="flex flex-wrap gap-2">
          {active && (
            <>
              {data.rights.canReserve && !e.confirmation && button('confirm')}
              {data.rights.president && button('registration')}
              {e.state === 'draft' && e.confirmation && e.registrationUrl && button('publish')}
              {data.rights.canReserve && button('postpone')}
              {button('cancel')}
            </>
          )}
          {e.outreach && button('outreach')}
        </div>
      )}
      {dialog && (
        <ActionDialog
          motion
          title={labels[dialog]}
          confirm={labels[dialog]}
          onDismiss={() => setDialog(undefined)}
          onSubmit={async (f) => {
            const values = Object.fromEntries(f);
            if (dialog === 'registration')
              await update(dialog, {
                ...values,
                capacity: Number(f.get('capacity')),
                walkIns: f.has('walkIns'),
                opens: iso(f, 'opens'),
                closes: iso(f, 'closes'),
              });
            else if (dialog === 'postpone')
              await update(dialog, { ...values, start: iso(f, 'start'), end: iso(f, 'end') });
            else await update(dialog, values);
            setMessage(
              {
                confirm: 'College approval recorded.',
                registration: 'Registration settings saved.',
                publish: 'Event published.',
                postpone: 'Date postponed.',
                cancel: 'Date cancelled.',
                outreach: 'Notification recorded.',
              }[dialog],
            );
          }}
        >
          <p>
            {stamp(e.startsAt)} IST · {venueName(data, e.venueId)}
          </p>
          {dialog === 'confirm' && (
            <Input
              label="College approval reference"
              name="reference"
              id="ref"
              required
              maxLength={160}
              hint="Record the reference after receiving permission from the college. This keeps the event private."
            />
          )}
          {dialog === 'publish' && (
            <p>
              This date, its announced skills and the registration window will appear on the public
              calendar.
            </p>
          )}
          {dialog === 'postpone' && (
            <>
              <Slot data={data} venueId={e.venueId} />
              <p>The new date will be private until confirmed, configured and published again.</p>
            </>
          )}
          {(dialog === 'cancel' || dialog === 'postpone') && (
            <>
              <Input label="Reason" id="reason" name="reason" required maxLength={160} />
              <p>CSI will notify known participants and assigned contributors for this date.</p>
            </>
          )}
          {dialog === 'outreach' && (
            <p>
              Confirm that you have notified external participants through the registration
              platform.
            </p>
          )}
          {dialog === 'registration' && (
            <>
              <Input
                label="External registration URL"
                id="url"
                name="url"
                type="url"
                required
                maxLength={2048}
                defaultValue={e.registrationUrl ?? ''}
              />
              <Input
                label="Eligibility"
                id="eligibility"
                name="eligibility"
                required
                maxLength={160}
                defaultValue={e.eligibility ?? ''}
              />
              <Input
                label="Capacity"
                id="capacity"
                type="number"
                name="capacity"
                min={1}
                required
                defaultValue={e.capacity}
              />
              <Input
                label="Opens (IST)"
                id="opens"
                name="opens"
                required
                type="datetime-local"
                defaultValue={local(e.registrationOpensAt)}
              />
              <Input
                label="Closes (IST)"
                id="closes"
                name="closes"
                required
                type="datetime-local"
                defaultValue={local(e.registrationClosesAt)}
              />
              <Select label="Attendance check" id="check" name="checkIn" defaultValue={e.checkIn}>
                <option value="open">Open check-in</option>
                <option value="list">External attendance list</option>
              </Select>
              <label>
                <input type="checkbox" name="walkIns" defaultChecked={e.walkIns} /> Allow walk-ins
              </label>
            </>
          )}
        </ActionDialog>
      )}
    </section>
  );
}
