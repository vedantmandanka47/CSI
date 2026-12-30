import { test as base, expect } from '@playwright/test';
import { event, id, list, status } from './data';

export { expect };
export const email = 'student@example.test';
export const password = 'ExampleOnly1!';
export const code = '0123456789ABCDEF';
type Role =
  | 'faculty'
  | 'mentor'
  | 'treasurer'
  | 'core'
  | 'subcore'
  | 'applicant'
  | 'guest'
  | 'member'
  | 'committee'
  | 'president'
  | 'vp';
type State = {
  role: Role;
  venueBooking?: boolean;
  full: boolean;
  external?: boolean;
  outage: boolean;
  registration: 'registered' | 'waitlisted' | null;
  calls: string[];
};

export const test = base.extend<{ api: State }>({
  api: [
    async ({ page, baseURL }, use) => {
      const api: State = {
        role: 'guest',
        full: false,
        outage: false,
        registration: null,
        calls: [],
      };
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      const profile = {
        id,
        name: 'Test Student',
        email,
        enrollment_no: '123456',
        branch: 'CSE',
        year: 3,
        status: 'active',
        valid_until: '2036-01-01T00:00:00Z',
        roles: ['member'],
      };
      const committee = {
        id,
        code: 'tech',
        name: 'Technology',
        description: 'Technical committee',
      };
      await page.context().route('**/*', async (route) => {
        const req = route.request();
        const url = new URL(req.url());
        if (url.origin !== baseURL) return route.abort();
        if (!url.pathname.startsWith('/api/')) return route.continue();
        const path = url.pathname.slice(4);
        const method = req.method();
        const key = method + ' ' + path;
        api.calls.push(key);
        const reply = (json: unknown, status = 200) => route.fulfill({ json, status });
        const fail = (status: number, message: string) =>
          reply({ error: { code: 'FIXTURE', message } }, status);
        const user = {
          ...profile,
          full_name: profile.name,
          applicant: api.role === 'applicant',
          roles: api.role === 'applicant' ? [] : [api.role],
          permissions:
            api.role === 'applicant'
              ? []
              : [
                  'self.dashboard',
                  'self.idcard',
                  ...(api.role === 'president'
                    ? [
                        'settings.edit',
                        'roster.manage',
                        'drive.toggle',
                        'attendance.take',
                        'attendance.manage',
                        ...(api.venueBooking ? ['venue.book'] : []),
                      ]
                    : []),
                ],
        };
        const detail = {
          ...event,
          ...(api.external
            ? {
                external: true,
                registration_url: 'https://example.org/sign-up',
                eligibility: 'GCET students',
                skills: ['Robotics'],
                walk_ins: false,
              }
            : {}),
          is_full: api.full,
          registered_count: api.full ? 40 : 5,
          remaining_capacity: api.full ? 0 : 35,
          user_registration_status: api.registration,
        };
        if (method === 'POST' && req.headers()['x-csrf-token'] !== 'fixture')
          return fail(403, 'Missing CSRF token');
        switch (key) {
          case 'POST /awards/verify':
            return reply({ status: 'replaced' });
          case 'GET /awards':
            return reply({
              rights: {
                president: api.role === 'president',
                head: api.role === 'president',
                lead: true,
                uploads: api.role === 'president',
                maxMB: 8,
                delivery: true,
              },
              events: [
                {
                  id,
                  title: event.title,
                  startsAt: event.starts_at,
                  awardsStarted: true,
                  awardsEnabled: true,
                },
              ],
            });
          case 'GET /awards/' + id:
            return reply({
              eligible: 1,
              tasks: [
                {
                  id,
                  name: 'Test Attendee',
                  stage: 'leadership',
                  eligible: true,
                  version: 2,
                  late: true,
                },
              ],
            });
          case 'GET /documents':
            return reply([
              {
                id,
                title: 'Robot workshop',
                number: 2,
                category: 'photo',
                event: { title: 'Robotics lab', startsAt: event.starts_at },
                file: {
                  name: 'robot.jpg',
                  expiresAt: new Date(Date.now() + 86400000).toISOString(),
                },
              },
            ]);
          case 'GET /me/home':
            return reply({
              awards: api.role === 'member' ? [{ id, event: { title: 'Design lab' } }] : [],
              achievements:
                api.role === 'member'
                  ? [
                      {
                        id,
                        title: 'Robotics lab',
                        date: '20 Mar 2035',
                        skills: ['Circuit design', 'Motion control'],
                      },
                    ]
                  : [],
              notices: [],
              tasks: [],
              managed: [],
              canPublish: api.role === 'president',
              feed: true,
              email: true,
            });
          case 'GET /membership/mine':
            return reply({
              plans: [{ years: 2, paise: 15000 }],
              enrollmentNo: '123456',
              items: [],
              accepting: true,
            });
          case 'GET /public/status':
            return reply(status);
          case 'GET /auth/csrf':
            return reply({ csrfToken: 'fixture' });
          case 'GET /auth/me':
            return api.role === 'guest' ? fail(401, 'Signed out') : reply(user);
          case 'GET /auth/account':
            return reply({
              backupEmail: api.calls.includes('POST /auth/backup/verify')
                ? 'backup@example.org'
                : null,
              sessions: [
                {
                  id,
                  current: true,
                  userAgent: 'Current browser',
                  createdAt: '2026-10-10T10:00:00Z',
                },
                ...(api.calls.includes('POST /auth/sessions/other/revoke')
                  ? []
                  : [
                      {
                        id: 'other',
                        current: false,
                        userAgent: 'Old browser',
                        createdAt: '2026-10-09T10:00:00Z',
                      },
                    ]),
              ],
            });
          case 'POST /auth/backup':
          case 'POST /auth/backup/verify':
          case 'POST /auth/sessions/other/revoke':
            return reply({ message: 'Saved' });
          case 'POST /auth/signup': {
            const body = req.postDataJSON();
            if (body.email === 'bad') {
              return reply(
                {
                  error: {
                    code: 'VALIDATION_ERROR',
                    message: 'Invalid signup',
                    fields: { email: 'Enter a valid email address' },
                  },
                },
                400,
              );
            }
            return body.email === email &&
              body.full_name === 'Test Student' &&
              body.password === password
              ? reply({ verificationRequired: true }, 201)
              : fail(400, 'Invalid signup');
          }
          case 'POST /auth/forgot-password':
            return req.postDataJSON().email === email
              ? reply({ message: 'Accepted' })
              : fail(400, 'Invalid email');
          case 'POST /auth/resend-verification':
            return req.postDataJSON().email === email
              ? reply({message: 'Accepted'})
              : fail(400,'Invalid email');
          case 'POST /auth/verify-email':
            if(req.postDataJSON().token === 'fixture-expired'){
              return reply({ error: { code:'INVALID_TOKEN', message:'Verification token is invalid or expired' } },400);
            }
            return req.postDataJSON().token === 'fixture-verification'
              ? reply({ message: 'Verified' })
              : fail(400, 'Invalid verification token');
          case 'POST /auth/reset-password': {
            const body = req.postDataJSON();
            return body.token === 'fixture-reset' && body.new_password === password
              ? reply({ message: 'Updated' })
              : fail(400, 'Invalid reset');
          }
          case 'POST /auth/login':
            if (req.postDataJSON().email !== email || req.postDataJSON().password !== password)
              return fail(401, 'Invalid credentials');
            api.role = 'member';
            return reply({ user: { ...user, roles: ['member'] } });
          case 'POST /auth/logout':
            api.role = 'guest';
            return reply({});
          case 'GET /admin/handover':
            if (!['vp', 'president'].includes(api.role)) return fail(403, 'Leadership only');
            return reply({
              termId: id,
              digest: 'a'.repeat(64),
              president: api.role === 'president',
              people: [],
              history: [],
              pendingFiles: 0,
              report: {
                term: '2026',
                ran: 0,
                available: 10000,
                reserved: 0,
                opening: 10000,
                pending: 0,
                items: [
                  {
                    id,
                    title: 'Workshop',
                    state: 'published',
                    unfinished: true,
                    carry: false,
                    documents: 2,
                    count: 0,
                  },
                ],
              },
            });
          case 'POST /admin/handover':
            if (!['vp', 'president'].includes(api.role)) return fail(403, 'Leadership only');
            return reply({ saved: true });
          case 'GET /finance': {
            const access = {
              detail: api.role !== 'mentor',
              president: api.role === 'president',
              review: api.role === 'vp' || api.role === 'president',
              submit: api.role === 'treasurer',
            };
            const summary = {
              opening: 0,
              available: 125000,
              reserved: 20000,
              refunded: 0,
              income: 25000,
              membership: 100000,
              pledged: 50000,
              received: 0,
              expenses: 0,
              adjustments: 0,
            };
            if (!access.detail) return reply({ access, summary });
            return reply({
              access,
              summary,
              carry: true,
              periods: [],
              fees: [],
              events: [{ id, title: 'Lab', startsAt: event.starts_at, budget: 4000, spent: 0 }],
              entries: [
                {
                  id,
                  description: 'Supplies',
                  kind: 'expense',
                  eventId: id,
                  paise: 5000,
                  adjusted: 5000,
                  overrun: 1000,
                  state: 'overrun',
                  createdAt: event.starts_at,
                  mime: 'image/png',
                },
              ],
            });
          }
          case 'POST /finance':
            return reply({ state: 'submitted' });
          case 'GET /event-planning':
            return reply({
              rights: {
                lead: api.role === 'president',
                canPropose: true,
                canReserve: api.role === 'president',
                canEdit: api.role === 'president',
                president: api.role === 'president',
                faculty: api.role === 'faculty',
                heads: [],
                committees: [{ id, name: 'Technology' }],
              },
              venues: [{ id, name: 'Lab', capacity: 40 }],
              calendar: [],
              plans: [
                {
                  id,
                  committeeId: id,
                  state: 'approved',
                  details: {
                    title: event.title,
                    description: event.description,
                    category: 'workshop',
                    venueId: id,
                    start: event.starts_at,
                    end: event.ends_at,
                    count: 2,
                    interval: 7,
                    workflow: ['Prepare letter'],
                    skills: ['Robotics'],
                  },
                  events: [
                    {
                      id,
                      venueId: id,
                      state: 'draft',
                      revision: 1,
                      startsAt: event.starts_at,
                      endsAt: event.ends_at,
                      completedSteps: [],
                      confirmation: 'Approved by college',
                      capacity: 40,
                    },
                  ],
                },
              ],
            });
          case 'GET /events': {
            if (api.outage) return fail(503, 'Calendar unavailable');
            const term = url.searchParams.get('q')?.toLowerCase() ?? '';
            const category = url.searchParams.get('category');
            const found =
              event.title.toLowerCase().includes(term) &&
              (!category || category === event.category) &&
              url.searchParams.get('status') !== 'past';
            return reply(list(found ? [detail] : []));
          }
          case 'GET /events/' + id + '/attendance-sessions':
            return reply({ data: [] });
          case 'GET /attendance/events/' + id:
            return reply({
              rights: {
                manage: true,
                review: true,
                download: true,
                allowed: ['name'],
                mode: 'list',
                revision: 1,
              },
              verified: 2,
              imported: 5,
              choices: ['name', 'email'],
              pending: [
                { name: 'Guest One', type: 'guest', date: event.starts_at, id, session: 'Doors' },
              ],
              records: [],
            });
          case 'POST /attendance/events/' + id:
            return reply({
              count: 1,
              sample: [{ email: 'guest@example.org', enrollment: '' }],
              digest: 'preview',
            });
          case 'POST /events/' + id + '/guest-pass':
            return reply({ message: 'Sent' });
          case 'GET /events/robotics-lab':
            return reply({ data: detail });
          case 'POST /events/' + id + '/register':
            if (api.role === 'guest') return fail(401, 'Sign in');
            api.registration = api.full ? 'waitlisted' : 'registered';
            return reply({ data: { status: api.registration, message: 'Registration saved' } });
          case 'POST /events/' + id + '/guests':
            if (!req.postDataJSON().consent_data_processing) return fail(400, 'Consent required');
            return reply({ data: { status: 'registered', message: 'Guest registration saved' } });
          case 'POST /events/' + id + '/cancel':
            api.registration = null;
            return reply({ message: 'Cancelled' });
          case 'GET /me/dashboard':
            return reply({
              data: {
                profile,
                statistics: {
                  total_registered_events: 0,
                  attended_events_count: 0,
                  attendance_percentage: 0,
                  certificates_count: 0,
                },
                upcoming_events: [],
                past_registrations: [],
                recent_activity: [],
              },
            });
          case 'GET /me/id-card':
            return reply({
              data: {
                ...profile,
                issued_at: '2026-01-01T00:00:00Z',
                qr_token: 'csi_pass.' + 'a'.repeat(222) + '.' + 'x'.repeat(86),
              },
            });
          case 'GET /verify/' + code:
            return reply({ status: 'valid', isAuthentic: true, recipientName: 'Test Student' });
          case 'GET /passports/verify/' + code:
            return reply({
              status: 'valid',
              isAuthentic: true,
              credentialType: 'passport',
              studentName: 'Test Student',
            });
          case 'GET /me/workspaces':
            return reply({
              isExecutive: false,
              workspaces: api.role === 'committee' ? [committee] : [],
            });
          case 'GET /workspaces/tech':
            return api.role !== 'committee'
              ? fail(403, 'Committee access required')
              : reply({
                  committee,
                  currentUserAccess: {
                    roleName: 'Volunteer',
                    roleCode: 'committee',
                    isExecutive: false,
                    capabilities: {},
                  },
                  metrics: {
                    totalMembers: 1,
                    coreHeads: 0,
                    subcoreExecutives: 0,
                    committeeVolunteers: 1,
                  },
                  members: [],
                  activeSessions: [],
                  recentEvents: [],
                });
          case 'GET /workspaces/tech/library':
            return reply({
              rights: { upload: true, rule: { maxMB: 10, guides: true, templates: true } },
              versions: [],
              comments: [],
            });
          case 'GET /workspaces/tech/tasks':
            return reply({ tasks: [], total: 0 });
          case 'GET /admin/settings':
            return reply({
              version: api.calls.includes('POST /admin/settings/apply') ? 1 : 0,
              people: [],
              committees: [committee],
              history: [],
              policy: { rules: [], uploadsOff: [], hiddenCommittees: [] },
            });
          case 'POST /admin/settings/preview':
            return reply({ digest: 'checked', descriptions: ['Technology · uploads disabled'] });
          case 'POST /admin/settings/apply':
            return req.postDataJSON().digest === 'checked'
              ? reply({ version: 1 })
              : fail(409, 'Missing preview');
          case 'GET /admin/members/applications':
            return api.role !== 'president'
              ? fail(403, 'Restricted')
              : reply({
                  data: [{ id, name: profile.name, email, status: 'pending' }],
                  meta: { total: 1, total_pages: 1 },
                });
          default:
            errors.push('Unexpected API request: ' + key);
            return fail(404, 'Unexpected request');
        }
      });
      await use(api);
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});
