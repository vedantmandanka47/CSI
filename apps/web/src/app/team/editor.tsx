import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/field';
import { apiClient } from '@/lib/api-client';
import { Person, type Directory, type Member } from './team';

function read(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(',')[1]!);
    reader.onerror = () => reject(new Error('Could not read the selected photo.'));
    reader.readAsDataURL(file);
  });
}
const center = { x: 0.5, y: 0.5, zoom: 1 };
type Review = { preview: string; photo?: string };

export function Editor({
  directory,
  close,
}: {
  directory: Directory;
  close: (result?: Directory) => void;
}) {
  const { cards, revision } = directory;
  const [member, setMember] = useState<Member>();
  const [index, setIndex] = useState(0);
  const [remove, setRemove] = useState(false);
  const [file, setFile] = useState<File>();
  const [crop, setCrop] = useState(center);
  const [review, setReview] = useState<Review>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  function select(entry?: Member) {
    const m = entry ?? {
      id: crypto.randomUUID(),
      name: '',
      position: '',
      committee: '',
      photoId: null,
    };
    setMember(m);
    setIndex(cards.filter((c) => c.committee === m.committee).findIndex((c) => c.id === m.id));
    setRemove(false);
    setFile(undefined);
    setReview(undefined);
    setError('');
    setCrop(center);
  }
  const peers = cards.filter((c) => c.committee === member?.committee && c.id !== member?.id);
  const order = index < 0 ? peers.length : Math.min(index, peers.length);
  const next = cards.filter((c) => c.id !== member?.id);
  if (member && !remove) {
    const offset = peers.length ? next.indexOf(peers[0]!) : next.length;
    next.splice(offset + order, 0, member);
  }
  async function submit() {
    if (!member) return;
    setBusy(true);
    setError('');
    try {
      if (file && !remove && file.size > 10 * 1024 * 1024)
        throw new Error('Choose a photo up to 10 MB.');
      const draft = {
        revision,
        cards: next,
        upload: file && !remove ? { id: member.id, crop, bytes: await read(file) } : undefined,
      };
      if (review)
        close(
          await apiClient.post<Directory>('/admin/team', { ...draft, preview: review.preview }),
        );
      else setReview(await apiClient.post<Review>('/admin/team/preview', draft));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not update the directory.');
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="max-w-3xl space-y-5">
      <h2 className="text-2xl font-semibold">Manage team</h2>
      <p>Public listings only. These changes do not affect accounts or permissions.</p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <fieldset disabled={busy} className="space-y-4">
          <div hidden={!!review} className="space-y-4">
            <Select
              id="member"
              label="Team listing"
              value={member?.id ?? ''}
              onChange={(e) => select(cards.find((c) => c.id === e.target.value))}
            >
              <option value="" disabled>
                Select a listing
              </option>
              {member && !cards.some((c) => c.id === member.id) && (
                <option value={member.id}>New listing</option>
              )}
              {cards.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} · {m.committee} · {m.position}
                </option>
              ))}
            </Select>
            <Button variant="tonal" onClick={() => select()}>
              Add member
            </Button>
            {member && (
              <div key={member.id} className="space-y-4">
                {cards.some((c) => c.id === member.id) && (
                  <label className="flex gap-3">
                    <input
                      type="checkbox"
                      checked={remove}
                      onChange={(e) => setRemove(e.target.checked)}
                    />
                    Remove this listing
                  </label>
                )}
                <fieldset className="space-y-4" disabled={remove} hidden={remove}>
                  {(['name', 'position', 'committee'] as const).map((k) => (
                    <Input
                      key={k}
                      id={k}
                      label={k.charAt(0).toUpperCase() + k.slice(1)}
                      required
                      maxLength={80}
                      list={k === 'committee' ? 'groups' : undefined}
                      value={member[k]}
                      onChange={(e) => {
                        if (k === 'committee') setIndex(-1);
                        setMember({ ...member, [k]: e.target.value });
                      }}
                    />
                  ))}
                  <datalist id="groups">
                    {[...new Set(cards.map((c) => c.committee))].map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </datalist>
                  <Select
                    id="order"
                    label="Order within group"
                    value={order}
                    onChange={(e) => setIndex(Number(e.target.value))}
                  >
                    {Array.from({ length: peers.length + 1 }, (_, i) => (
                      <option key={i} value={i}>
                        {i + 1} {i ? 'after ' + peers[i - 1]!.name : '(first)'}
                      </option>
                    ))}
                  </Select>
                  <Input
                    key={member.photoId}
                    id="portrait"
                    label="Upload or replace photo"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    hint="JPEG, PNG or WebP up to 10 MB and 40 megapixels"
                    onChange={(e) => {
                      setFile(e.target.files?.[0]);
                      setCrop(center);
                    }}
                  />
                  {(member.photoId || file) && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setFile(undefined);
                        setMember({ ...member, photoId: null });
                        (document.getElementById('portrait') as HTMLInputElement).value = '';
                      }}
                    >
                      Delete photo
                    </Button>
                  )}
                  {file &&
                    (['x', 'y', 'zoom'] as const).map((k) => (
                      <label key={k} className="flex items-center gap-3">
                        {{ x: 'Horizontal', y: 'Vertical', zoom: 'Zoom' }[k]}
                        <input
                          type="range"
                          min={k === 'zoom' ? 1 : 0}
                          max={k === 'zoom' ? 10 : 1}
                          step=".01"
                          value={crop[k]}
                          onChange={(e) => setCrop({ ...crop, [k]: Number(e.target.value) })}
                        />
                        {crop[k]}
                      </label>
                    ))}
                </fieldset>
              </div>
            )}
          </div>
          {member && review && (
            <div className="space-y-4" role="status">
              <h3>
                {remove
                  ? 'Remove ' + member.name + ' from ' + member.committee + '?'
                  : member.committee + ' · Position ' + (order + 1) + ' of ' + (peers.length + 1)}
              </h3>
              <div className="max-w-60">
                <Person
                  member={member}
                  photo={review.photo ? 'data:image/webp;base64,' + review.photo : undefined}
                />
              </div>
              <ol className="list-decimal pl-5">
                {next
                  .filter((c) => c.committee === member.committee)
                  .map((c) => (
                    <li key={c.id}>
                      {c.name} · {c.position}
                    </li>
                  ))}
              </ol>
            </div>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="flex flex-wrap gap-2">
            {member && (
              <Button type="submit" isLoading={busy}>
                {review ? 'Save changes' : 'Preview changes'}
              </Button>
            )}
            {review && (
              <Button variant="tonal" onClick={() => setReview(undefined)}>
                Back to edit
              </Button>
            )}
            <Button variant="secondary" onClick={() => close()}>
              Cancel
            </Button>
          </div>
        </fieldset>
      </form>
    </div>
  );
}
