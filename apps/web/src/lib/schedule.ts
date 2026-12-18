// datetime-local controls use wall time in the operator's time zone.
export function localInput(value: string | Date, includeSeconds = false) {
  const date = new Date(value);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, includeSeconds ? 19 : 16);
}
export function interval(form: FormData) {
  const start = new Date(String(form.get('start')));
  const end = new Date(String(form.get('end')));
  if (!(end > start)) throw new Error('The end must be after the start.');
  return { start: start.toISOString(), end: end.toISOString() };
}
export function driveState(
  drive: { is_open: boolean; opens_at: string; closes_at: string },
  now: number,
) {
  if (!drive.is_open) return 'Disabled';
  if (now < Date.parse(drive.opens_at)) return 'Scheduled';
  if (now > Date.parse(drive.closes_at)) return 'Ended';
  return 'Open';
}
