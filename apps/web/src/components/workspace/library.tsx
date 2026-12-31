'use client';
import { useEffect, useState } from 'react';
import Markdown from 'react-markdown';
import Image from 'next/image';

import { useAction } from '@/components/operations';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Textarea, Select } from '@/components/ui/field';
import { apiClient } from '@/lib/api-client';
import { readFile } from './assets';

type Attachment = {
  expiresAt?: string | null;
  preview?: string;
  id: string;
  name: string;
  mime: string;
};
type Kind = 'guide' | 'template' | 'submission';
type Version = {
  eventId?: string;
  category?: string;
  mentorAccess?: boolean;
  id: string;
  series: string;
  number: number;
  kind: Kind;
  section: string;
  title: string;
  body: string;
  taskId: string | null;
  file?: Attachment;
  state: string;
  editable: boolean;
  decisions: { role: string; step: string; note: string; at: string }[];
};
export type LibraryData = {
  events?: { id: string; title: string; startsAt: string; posterUrl: string | null }[];
  assignments: {
    id: string;
    title: string;
    assignedToId: string | null;
    dueDate: string | null;
    status: string;
    official: boolean;
    assignedTo: { name: string } | null;
  }[];
  rights: {
    president?: boolean;
    documents?: { days: number; artwork: boolean; photos: boolean };
    head: boolean;
    lead: boolean;
    edit: boolean;
    upload: boolean;
    rule: { guides: boolean; templates: boolean; fileRequired: boolean; maxMB: number };
  };
  versions: Version[];
  comments: { id: string; name: string; taskId: string; body: string; file?: Attachment }[];
};
const sections: Record<string, string[]> = {
  technical: ['Guide library', 'Revision history'],
  logistics: ['Locations', 'Suppliers', 'Checklists'],
  graphics: ['Brand assets', 'Event artwork', 'Certificates'],
  motion: ['Photography', 'Reels', 'Editing guides'],
  documentation: ['Formats', 'Templates', 'Captions', 'Reports'],
  pr: ['Branch timetables', 'Classroom visits', 'Anchoring scripts'],
};
async function attachment(form: FormData, max: number) {
  const f = form.get('file');
  if (!(f instanceof File) || !f.size) return;
  if (f.size > max * 1024 * 1024) throw Error('Choose a smaller file.');
  return { name: f.name, data: await readFile(f) };
}
function Media({ path, file }: { path: string; file?: Attachment }) {
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    if (!file?.expiresAt) return;
    const timer = setTimeout(
      () => tick(Date.now()),
      Math.max(0, Date.parse(file.expiresAt) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [file?.expiresAt]);
  if (!file) return null;
  if (file.expiresAt && Date.parse(file.expiresAt) <= now) return <p>Media expired</p>;
  const url = file.preview ?? '/api' + path + '/library/files/' + file.id;
  return (
    <div className="space-y-2 py-2">
      {file.expiresAt && (
        <p>
          Download before {new Date(file.expiresAt).toLocaleString()}. This file and preview expire
          together.
        </p>
      )}
      {file.mime === 'video/mp4' ? (
        <video className="max-w-full" controls preload="none" src={url} />
      ) : file.mime.startsWith('audio/') ? (
        <audio className="max-w-full" controls preload="none" src={url} />
      ) : ['image/png', 'image/jpeg', 'image/webp'].includes(file.mime) ? (
        <Image
          src={url}
          alt={file.name}
          unoptimized
          width={600}
          height={400}
          className="h-auto max-w-full"
        />
      ) : null}
      <a
        href={url}
        className="md-action inline-block rounded-pill bg-surface-raised px-4 py-3 text-primary"
        download={file.name}
      >
        Download {file.name}
      </a>
    </div>
  );
}
function Render({ path, body, file }: { path: string; body: string; file?: Attachment }) {
  const parts = body.split('{{file}}');
  return (
    <div className="space-y-3 break-words [&_h2]:text-lg [&_h1]:text-xl [&_pre]:overflow-auto [&_ul]:list-inside [&_ul]:list-disc [&_a]:underline">
      {parts.map((p, i) => (
        <div key={i}>
          {i === 1 && <Media path={path} file={file} />}
          <Markdown skipHtml disallowedElements={['img']}>
            {p}
          </Markdown>
        </div>
      ))}
      {parts.length === 1 && <Media path={path} file={file} />}
    </div>
  );
}
export function Discussion({
  data,
  path,
  taskId,
  refresh,
}: {
  data: LibraryData;
  path: string;
  taskId: string;
  refresh: () => void;
}) {
  const action = useAction(),
    comments = data.comments.filter((c) => c.taskId === taskId);
  return (
    <details>
      <summary className="cursor-pointer rounded-xl p-2 font-semibold">
        Comments ({comments.length})
      </summary>
      {comments.map((c) => (
        <div key={c.id} className="py-2 whitespace-pre-wrap">
          <strong>{c.name}</strong> {c.body}
          <Media path={path} file={c.file} />
        </div>
      ))}
      <form
        className="space-y-3 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          const el = e.currentTarget,
            form = new FormData(el);
          void action.run(async () => {
            await apiClient.post(path + '/library', {
              action: 'comment',
              body: form.get('body'),
              taskId,
              file: await attachment(form, data.rights.rule.maxMB),
            });
            el.reset();
            refresh();
          });
        }}
      >
        <Textarea id={'comment-' + taskId} label="Comment" name="body" maxLength={2000} optional />
        {data.rights.upload && (
          <Input type="file" name="file" id={'file-' + taskId} label="Attachment" optional />
        )}
        <Button type="submit" isLoading={action.busy}>
          Post comment
        </Button>
        {action.feedback}
      </form>
    </details>
  );
}
export function Library({
  data,
  path,
  actor,
  kind,
  refresh,
}: {
  data: LibraryData;
  path: string;
  actor: string;
  kind: Kind;
  refresh: () => void;
}) {
  const [preview, setPreview] = useState<Attachment>(),
    [remove, setRemove] = useState(false);
  useEffect(
    () => () => {
      if (preview?.preview) URL.revokeObjectURL(preview.preview);
    },
    [preview],
  );
  const [search, setSearch] = useState(''),
    [section, setSection] = useState(''),
    [target, setTarget] = useState(''),
    [draft, setDraft] = useState<Version | 'new'>(),
    [body, setBody] = useState('');
  const action = useAction(),
    r = data.rights,
    url = path + '/library',
    base = draft === 'new' ? undefined : draft;
  const code = path.split('/').pop() ?? '';
  const types: Record<string, string[]> = {
    graphics: ['artwork'],
    documentation: ['report', 'proposal', 'letter'],
    motion: ['photo', 'reel', 'video'],
  };
  const share = (id: string, enabled: boolean) =>
    void action.run(async () => {
      setTarget(id);
      await apiClient.post(url, { action: 'share', id, enabled });
      refresh();
    }, 'Access updated.');
  const tasks = data.assignments ?? [];
  const versions = data.versions.filter((v) => v.kind === kind);
  const categories = [
    ...new Set([
      ...(sections[path.split('/').pop() ?? ''] ?? []),
      'General',
      ...versions.map((v) => v.section),
    ]),
  ];
  const visible = versions.filter(
    (v) =>
      (!section || v.section === section) &&
      [v.title, v.body, v.section].join(' ').toLowerCase().includes(search.toLowerCase()),
  );
  const decide = (id: string, step: string, note = '') =>
    void action.run(async () => {
      setTarget(id);
      await apiClient.post(url, { action: 'decide', id, step, note });
      refresh();
    }, 'Version updated.');
  return (
    <div className="space-y-4">
      <div className="grid gap-3 items-end sm:grid-cols-[1fr_1fr_auto]">
        <Input
          label={'Search ' + kind + 's'}
          id="search-work"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          id="section"
          label="Section"
          value={section}
          onChange={(e) => setSection(e.target.value)}
        >
          <option value="">All sections</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </Select>
        {(kind === 'submission' || r.edit) && (
          <Button
            onClick={() => {
              setBody('');
              setPreview(undefined);
              setRemove(false);
              setTarget('');
              setDraft('new');
            }}
          >
            New {kind}
          </Button>
        )}
      </div>
      {code === 'motion' && (
        <p>
          Motion images and videos expire {r.documents?.days ?? 7} days after upload. Download
          originals before the deadline.
        </p>
      )}
      {!draft && !target && action.feedback}
      {draft && (
        <Card>
          <form
            key={base?.id ?? 'new'}
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              void action.run(async () => {
                setTarget('draft');
                await apiClient.post(url, {
                  action: 'save',
                  kind,
                  title: f.get('title'),
                  section: f.get('section'),
                  eventId: base?.eventId || f.get('eventId') || undefined,
                  category: base?.category || f.get('category') || 'general',
                  body,
                  base: base?.id,
                  taskId: f.get('task') || undefined,
                  file: await attachment(f, r.rule.maxMB),
                  remove: f.has('remove'),
                });
                setTarget('');
                setDraft(undefined);
                setSection('');
                setSearch('');
                refresh();
              }, 'Draft saved. Submit it when ready for review.');
            }}
          >
            <Input
              label="Title"
              id="work-title"
              name="title"
              required
              minLength={2}
              maxLength={180}
              defaultValue={base?.title}
            />
            <Select
              label="Save in"
              id="work-section"
              name="section"
              defaultValue={base?.section || section || categories[0]}
            >
              {categories.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </Select>
            {kind === 'submission' && (
              <>
                {!base && types[code] && (
                  <>
                    <Select id="work-category" name="category" label="Deliverable">
                      <option value="general">General submission</option>
                      {types[code]?.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </Select>
                    <Select id="work-event" name="eventId" label="Event">
                      <option value="">No event</option>
                      {data.events?.map((e) => (
                        <option key={e.id} value={e.id}>
                          {e.title} · {new Date(e.startsAt).toLocaleDateString()}
                        </option>
                      ))}
                    </Select>
                    <p>
                      Choose an event for{' '}
                      {code === 'documentation'
                        ? 'externally prepared PDF reports, proposals and letters'
                        : code === 'graphics'
                          ? 'JPEG, PNG or WebP artwork'
                          : 'JPEG, PNG or WebP photos and MP4 reels or videos'}
                      .
                    </p>
                  </>
                )}
                {r.rule.fileRequired && <p>A file is required before submission.</p>}
                {!base && (
                  <Select label="Official assignment" id="work-task" name="task">
                    <option value="">Standalone</option>
                    {tasks
                      .filter(
                        (t) =>
                          t.official &&
                          t.assignedToId === actor &&
                          t.status !== 'cancelled' &&
                          !versions.some((v) => v.taskId === t.id),
                      )
                      .map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.title}
                        </option>
                      ))}
                  </Select>
                )}
              </>
            )}
            <Textarea
              id="markdown"
              label="Markdown"
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={60000}
              optional
            />
            {r.upload && (
              <>
                <Input
                  id="work-file"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    setPreview(
                      f &&
                        [
                          'audio/mpeg',
                          'audio/wav',
                          'image/jpeg',
                          'image/png',
                          'image/webp',
                        ].includes(f.type)
                        ? {
                            name: f.name,
                            mime: f.type,
                            id: 'local',
                            preview: URL.createObjectURL(f),
                          }
                        : undefined,
                    );
                  }}
                  type="file"
                  name="file"
                  label={'Attachment up to ' + r.rule.maxMB + ' MB'}
                  optional
                />
                <p>Place {'{{file}}'} between paragraphs for inline audio or images.</p>
              </>
            )}
            {base?.file && (
              <label>
                <input
                  name="remove"
                  type="checkbox"
                  checked={remove}
                  onChange={(e) => setRemove(e.target.checked)}
                />{' '}
                Remove {base.file.name}
              </label>
            )}
            <h3 className="font-semibold">Preview</h3>
            <Render body={body} path={path} file={preview ?? (remove ? undefined : base?.file)} />
            <div className="flex gap-3">
              <Button type="submit" isLoading={action.busy}>
                Save draft
              </Button>
              <Button variant="secondary" onClick={() => setDraft(undefined)}>
                Cancel
              </Button>
            </div>
            {target === 'draft' && action.feedback}
          </form>
        </Card>
      )}
      {!visible.length && <p>No matching {kind}s.</p>}
      {visible.map((v) => {
        const latest = versions.find((x) => x.series === v.series),
          current = latest?.id === v.id,
          pending = ['submitted', 'endorsed'].includes(latest?.state ?? '');
        const review =
          v.state === 'submitted' && r.head
            ? 'endorse'
            : v.state === 'endorsed' && r.lead
              ? 'approve'
              : null;
        return (
          <Card key={v.id} className="space-y-3 break-words">
            <p className="text-sm text-text-muted">
              {v.section} · Version {v.number} · {v.state}{' '}
              {tasks.find((t) => t.id === v.taskId)?.title}
            </p>
            <h3 className="font-display text-xl font-bold">{v.title}</h3>
            {v.eventId && (
              <p>
                {data.events?.find((e) => e.id === v.eventId)?.title} · {v.category}
              </p>
            )}
            {v.state === 'published' && v.category === 'report' && r.president && (
              <Button disabled={action.busy} onClick={() => share(v.id, !v.mentorAccess)}>
                {v.mentorAccess ? 'Remove Mentor access' : 'Allow Mentors to download'}
              </Button>
            )}
            {v.state === 'published' &&
              v.category === 'artwork' &&
              r.lead &&
              (() => {
                const live = data.events?.some(
                  (e) => e.posterUrl === '/api/documents/artwork/' + v.id,
                );
                return (
                  <Button
                    disabled={action.busy || (!live && !r.documents?.artwork)}
                    onClick={() => share(v.id, !live)}
                  >
                    {live ? 'Remove public artwork' : 'Publish on event page'}
                  </Button>
                );
              })()}
            <Render path={path} body={v.body} file={v.file} />
            <a
              className="md-action inline-block rounded-pill bg-surface-raised px-4 py-3 text-sm"
              download={v.title + '.md'}
              href={'data:text/markdown;charset=utf-8,' + encodeURIComponent(v.body)}
            >
              Download Markdown
            </a>
            {target === v.id && action.feedback}
            {v.decisions.map((d) => (
              <p key={d.at} className="text-sm">
                {d.role} · {d.step} · {new Date(d.at).toLocaleString()} {d.note}
              </p>
            ))}
            <div className="flex flex-wrap gap-2">
              {current && v.editable && !pending && (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setPreview(undefined);
                    setRemove(false);
                    setTarget('');
                    setDraft(v);
                    setBody(v.body);
                    document.getElementById('search-work')?.scrollIntoView();
                  }}
                >
                  Revise
                </Button>
              )}
              {current && v.editable && v.state === 'draft' && (
                <Button disabled={action.busy} onClick={() => decide(v.id, 'submit')}>
                  Submit for review
                </Button>
              )}
              {review && (
                <>
                  <Button disabled={action.busy} onClick={() => decide(v.id, review)}>
                    {review === 'endorse' ? 'Send to leadership' : 'Approve and publish'}
                  </Button>
                  <form
                    className="flex flex-wrap items-end gap-2"
                    onSubmit={(e) => {
                      e.preventDefault();
                      decide(v.id, 'return', String(new FormData(e.currentTarget).get('note')));
                    }}
                  >
                    <Input
                      label="Revision request"
                      id={'note-' + v.id}
                      name="note"
                      required
                      maxLength={1500}
                    />
                    <Button type="submit" disabled={action.busy} variant="secondary">
                      Return for revision
                    </Button>
                  </form>
                </>
              )}
              {v.state === 'published' && r.lead && (
                <Button disabled={action.busy} onClick={() => decide(v.id, 'withdraw')}>
                  Withdraw
                </Button>
              )}
              {v.state === 'published' && r.edit && kind !== 'submission' && (
                <Button disabled={action.busy} onClick={() => decide(v.id, 'retire')}>
                  Retire
                </Button>
              )}
              {v.editable &&
                !pending &&
                (!current || ['retired', 'withdrawn'].includes(v.state)) && (
                  <Button disabled={action.busy} onClick={() => decide(v.id, 'restore')}>
                    Restore as draft
                  </Button>
                )}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
