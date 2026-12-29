'use client';
import { MotionInput } from '@/components/ui/motion-controls';
import { useState } from 'react';
import {
  ALL_AV_CAPABILITIES,
  AvCapability,
  type ConflictCheckResponse,
  PermissionCode,
  type VenueDetail,
  CreateEventSchema,
  CreateVenueSchema,
} from '@csi/shared';
import { OperationsPage, ActionDialog, useAction, useRecords } from '@/components/operations';
import { useAuth } from '@/components/auth-context';
import { apiClient } from '@/lib/api-client';
import { interval, localInput } from '@/lib/schedule';
import { formatEventDateTime } from '@/lib/utils';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input, Select, Textarea } from '@/components/ui/field';
import { EmptyState, Notice } from '@/components/ui/feedback';
import { Button } from '@/components/ui/button';
import { SectionHeader } from '@/components/ui/section-header';

export default function Venues() {
  return (
    <OperationsPage title="Campus venues" permission={PermissionCode.VENUE_BOOK}>
      <Registry />
    </OperationsPage>
  );
}
function Registry() {
  const { data, feedback, reload } = useRecords<{ data: VenueDetail[] }>('/venues');
  const [editing, setEditing] = useState<VenueDetail | 'new'>();
  const [schedule, setSchedule] = useState('');
  const [search, setSearch] = useState('');
  const [building, setBuilding] = useState('');
  const [message, setMessage] = useState('');
  const venues = data?.data || [];
  const filtered = venues.filter(
    (v) =>
      (!building || building === v.building) &&
      [v.name, v.room_number, v.building]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button
          aria-pressed={!schedule}
          variant={schedule ? 'secondary' : 'primary'}
          onClick={() => setSchedule('')}
        >
          Venue catalog
        </Button>
        <Button
          disabled={!venues.length}
          aria-pressed={!!schedule}
          variant={schedule ? 'primary' : 'secondary'}
          onClick={() => setSchedule(venues[0]?.id || '')}
        >
          Schedule
        </Button>
        <Button variant="secondary" onClick={() => setEditing('new')}>
          Add venue
        </Button>
        <Button variant="secondary" onClick={reload}>
          Refresh
        </Button>
      </div>
      {message && <Notice>{message}</Notice>}
      {feedback}
      {data &&
        (schedule && venues.length ? (
          <Schedule venues={venues} initial={schedule} />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                id="search"
                type="search"
                label="Search by venue, building or room"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <Select
                id="building"
                label="Building"
                value={building}
                onChange={(e) => setBuilding(e.target.value)}
              >
                <option value="">All buildings</option>
                {[...new Set(venues.map((v) => v.building))].map((b) => (
                  <option key={b}>{b}</option>
                ))}
              </Select>
            </div>
            {!filtered.length && <EmptyState title="No matching venues" />}
            <div className="venue-list grid gap-3">
              {filtered.map((v) => (
                <Card key={v.id} className="venue-record min-w-0 space-y-3 break-words">
                  <Badge variant={v.is_active && v.is_available ? 'success' : 'default'}>
                    {!v.is_active ? 'Inactive' : v.is_available ? 'Operational' : 'Maintenance'}
                  </Badge>
                  <h2 className="font-display text-xl font-bold">{v.name}</h2>
                  <p>
                    {[v.building, v.room_number, v.capacity + ' seats'].filter(Boolean).join(' · ')}
                  </p>
                  {v.description && <p className="text-sm text-text-muted">{v.description}</p>}
                  <div className="flex flex-wrap gap-2">
                    {v.av_capabilities.map((cap) => (
                      <Badge key={cap}>{cap.replaceAll('_', ' ')}</Badge>
                    ))}
                  </div>
                  {v.contact && <p className="text-sm">Contact · {v.contact}</p>}
                  {v.notes && <p className="text-sm text-text-muted">{v.notes}</p>}
                  <div className="flex flex-wrap items-center gap-3">
                    <Button onClick={() => setSchedule(v.id)}>Check schedule</Button>
                    <Button variant="secondary" onClick={() => setEditing(v)}>
                      Edit venue
                    </Button>
                    {v.map_url && /^https?:\/\//i.test(v.map_url) && (
                      <a
                        className="font-semibold text-primary underline"
                        href={v.map_url}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Map
                      </a>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          </>
        ))}
      {editing && (
        <VenueEditor
          venue={editing === 'new' ? undefined : editing}
          close={() => setEditing(undefined)}
          saved={() => {
            setMessage('Venue saved.');
            setSearch('');
            setBuilding('');
            reload();
          }}
        />
      )}
    </>
  );
}

function VenueEditor({
  venue,
  close,
  saved,
}: {
  venue?: VenueDetail;
  close: () => void;
  saved: () => void;
}) {
  const capabilities = venue?.av_capabilities ?? [
    AvCapability.PROJECTOR,
    AvCapability.AUDIO_SYSTEM,
  ];
  return (
    <ActionDialog
      title={venue ? 'Edit venue' : 'Add venue'}
      confirm="Save venue"
      onDismiss={close}
      onSubmit={async (form) => {
        const result = CreateVenueSchema.safeParse({
          ...Object.fromEntries(form),
          capacity: Number(form.get('capacity')),
          is_available: form.has('is_available'),
          is_active: form.has('is_active'),
          av_capabilities: form.getAll('capability'),
        });
        if (!result.success) throw new Error(result.error.issues[0]?.message);
        if (venue) await apiClient.put('/venues/' + venue.id, result.data);
        else await apiClient.post('/venues', result.data);
        saved();
      }}
    >
      <Input name="name" id="name" label="Venue name" required defaultValue={venue?.name} />
      <Input
        name="building"
        id="venue-building"
        label="Building"
        required
        defaultValue={venue?.building}
      />
      <Input
        name="room_number"
        id="room"
        label="Room number"
        optional
        defaultValue={venue?.room_number || ''}
      />
      <Input
        name="capacity"
        id="capacity"
        label="Seats"
        type="number"
        min={1}
        required
        defaultValue={venue?.capacity ?? 100}
      />
      <Textarea
        name="description"
        id="description"
        label="Description"
        optional
        defaultValue={venue?.description || ''}
      />
      <fieldset>
        <legend className="font-semibold">Facilities</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {ALL_AV_CAPABILITIES.map((cap) => (
            <label key={cap} className="flex min-h-10 items-center gap-2">
              <MotionInput
                type="checkbox"
                name="capability"
                value={cap}
                defaultChecked={capabilities.includes(cap)}
              />
              {cap.replaceAll('_', ' ')}
            </label>
          ))}
        </div>
      </fieldset>
      <Input
        name="map_url"
        id="map"
        label="Map link"
        optional
        type="url"
        pattern="https?://.+"
        defaultValue={venue?.map_url || ''}
      />
      <Input
        name="contact"
        id="contact"
        label="Contact"
        optional
        defaultValue={venue?.contact || ''}
      />
      <Textarea
        name="notes"
        id="notes"
        label="Administrative notes"
        optional
        defaultValue={venue?.notes || ''}
      />
      <label className="flex gap-2">
        <MotionInput type="checkbox" name="is_available" defaultChecked={venue?.is_available ?? true} />
        Available for booking
      </label>
      <label className="flex gap-2">
        <MotionInput type="checkbox" name="is_active" defaultChecked={venue?.is_active ?? true} />
        Active in the catalog
      </label>
    </ActionDialog>
  );
}

type Slot = { venue_id: string; starts_at: string; ends_at: string };
function Schedule({ venues, initial }: { venues: VenueDetail[]; initial: string }) {
  const { user } = useAuth();
  const [id, setId] = useState(initial);
  const venue = venues.find((v) => v.id === id) ?? venues[0]!;
  const [checked, setChecked] = useState<{ slot: Slot; result: ConflictCheckResponse }>();
  const action = useAction();
  const booking = useAction();
  const [saved, setSaved] = useState('');
  const [slug, setSlug] = useState('');
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);
  const available = checked?.result.available && venue.is_active && venue.is_available;
  const conflict = checked?.result.conflicting_event;
  return (
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <Card className="space-y-4">
        <SectionHeader title="Check availability" />
        <form
          onChange={() => {
            setChecked(undefined);
            setSaved('');
          }}
          onSubmit={(e) => {
            e.preventDefault();
            const form = new FormData(e.currentTarget);
            setChecked(undefined);
            setSaved('');
            void action.run(async () => {
              const { start, end } = interval(form);
              const slot = { venue_id: venue.id, starts_at: start, ends_at: end };
              const res = await apiClient.post<{ data: ConflictCheckResponse }>(
                '/events/check-conflicts',
                slot,
              );
              setChecked({ slot, result: res.data });
            });
          }}
        >
          <fieldset className="min-w-0 space-y-4" disabled={action.busy || booking.busy}>
            <Select
              id="venue"
              label="Venue"
              value={venue.id}
              onChange={(e) => setId(e.target.value)}
            >
              {venues.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.name} · {v.capacity} seats
                </option>
              ))}
            </Select>
            <Input
              type="datetime-local"
              name="start"
              id="start"
              label="Starts (local time)"
              required
              defaultValue={localInput(tomorrow)}
            />
            <Input
              type="datetime-local"
              name="end"
              id="end"
              label="Ends (local time)"
              required
              defaultValue={localInput(new Date(tomorrow.getTime() + 7200000))}
            />
            <Button type="submit" isLoading={action.busy}>
              Check availability
            </Button>
          </fieldset>
        </form>
        {action.feedback}
        {checked && (
          <Notice error={!available}>
            {checked.result.message}
            {conflict && (
              <p>
                {conflict.title} · {formatEventDateTime(conflict.starts_at, conflict.ends_at)}
              </p>
            )}
          </Notice>
        )}
        {saved && <Notice>{saved}</Notice>}
      </Card>
      {user?.permissions.includes(PermissionCode.EVENT_CREATE) ? (
        <Card className="space-y-4">
          <SectionHeader
            title="Book a draft event"
            description="Check the time slot first. A draft reserves the venue without publishing the event."
          />
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!available || !checked) return;
              const form = new FormData(e.currentTarget);
              void booking.run(async () => {
                const result = CreateEventSchema.safeParse({
                  ...Object.fromEntries(form),
                  ...checked.slot,
                  capacity: Number(form.get('capacity')),
                });
                if (!result.success) throw new Error(result.error.issues[0]?.message);
                try {
                  await apiClient.post('/events', result.data);
                  setSaved('Venue reserved for ' + result.data.title + '.');
                  setSlug('');
                } finally {
                  setChecked(undefined);
                }
              });
            }}
          >
            <fieldset className="min-w-0 space-y-4" disabled={booking.busy}>
              <Input
                id="title"
                label="Event title"
                name="title"
                minLength={3}
                required
                onChange={(e) =>
                  setSlug(
                    e.target.value
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-|-$/g, ''),
                  )
                }
              />
              <Input
                id="slug"
                name="slug"
                label="URL slug"
                required
                pattern="[a-z0-9\-]+"
                minLength={2}
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
              />
              <Select name="category" id="category" label="Category">
                {['workshop', 'seminar', 'hackathon', 'competition', 'tech_talk', 'cultural'].map(
                  (c) => (
                    <option key={c} value={c}>
                      {c.replaceAll('_', ' ')}
                    </option>
                  ),
                )}
              </Select>
              <Input
                key={venue.id}
                id="seats"
                name="capacity"
                label={'Capacity (up to ' + venue.capacity + ')'}
                type="number"
                min={1}
                max={venue.capacity}
                defaultValue={Math.min(50, venue.capacity)}
                required
              />
              <Textarea
                name="description"
                id="overview"
                label="Event overview"
                required
                minLength={10}
                hint="At least 10 characters"
              />
              <Button type="submit" disabled={!available} isLoading={booking.busy}>
                Reserve venue
              </Button>
            </fieldset>
          </form>
          {booking.feedback}
        </Card>
      ) : (
        <p>Your role can check availability. Creating events requires event creation permission.</p>
      )}
    </div>
  );
}
