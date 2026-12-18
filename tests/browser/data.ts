export const id = '11111111-1111-4111-8111-111111111111';
export const event = {
  id,
  slug: 'robotics-lab',
  title: 'Robotics lab',
  description: 'Build and test a small robot.',
  category: 'workshop',
  state: 'published',
  starts_at: '2035-03-20T09:00:00Z',
  ends_at: '2035-03-20T11:00:00Z',
  is_registration_open: true,
  is_full: false,
  capacity: 40,
  registered_count: 5,
  remaining_capacity: 35,
};
export const list = (items: (typeof event)[]) => ({
  data: items,
  meta: { page: 1, per_page: 10, total: items.length, total_pages: 1 },
});
export const status = {
  aggregates: { active_members: 120, total_events: 32, certificates_issued: 80 },
  membership_drive: {
    is_open: true,
    opens_at: '2020-01-01T00:00:00Z',
    closes_at: '2036-01-01T00:00:00Z',
    message: 'Membership is open.',
  },
};
