import { purgeMotion } from '../../apps/api/src/modules/workspaces/documents.js';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { erase } from '../../apps/api/src/modules/maintenance/erasure.js';
import { ParticipantResolverService } from '../../apps/api/src/modules/certificates/issuance/participant-resolver.service.js';
import { randomUUID } from 'node:crypto';
import { unzipSync, strFromU8 } from 'fflate';
import { PDFDocument, PDFRawStream } from 'pdf-lib';
import { inflateSync } from 'node:zlib';
import { Lifecycle } from '../../apps/api/src/modules/maintenance/lifecycle.js';
import { EmailService } from '../../apps/api/src/infra/email/email.service.js';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import express from 'express';
import { AppModule } from '../../apps/api/src/app.module.js';
import { PrismaService } from '../../apps/api/src/infra/prisma/prisma.service.js';
import {
  hashPassword,
  generateSecureToken,
  hashToken,
  signCsrfToken,
} from '../../apps/api/src/common/crypto/tokens.js';
import { env } from '../../apps/api/src/config/env.js';
import { assertStrictTestDatabase } from '../../apps/api/src/common/guards/test-db-guard.js';
import {
  RoleCode,
  UserStatus,
  ErrorCode,
  TaskStatus,
  TaskPriority,
  ChecklistRunStatus,
  AssetCategory,
  AssetStatus,
} from '@csi/shared';

describe('Tasks, Checklists & Asset Workflows (E2E) (M16)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  // Users & Cookies
  let techLeadCookie: string;
  let techMemberId: string;
  let techMemberCookie: string;
  let logisticsMemberCookie: string;
  let presidentCookie: string;
  let treasurerCookie: string, mentorCookie: string;
  let advisorCookie: string, vpCookie: string;
  let standardMemberCookie: string;

  // Committees
  let techCommitteeId: string;
  let logisticsCommitteeId: string;

  // Test Asset Base64 PNG (1x1 transparent PNG)
  const samplePngBase64 =
    'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==';

  const csrfToken = signCsrfToken(env.CSRF_SECRET);
  const csrfCookie = `csi_csrf=${csrfToken}`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication({ bodyParser: false });
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    app.use(express.json({ limit: '15mb' }));
    app.use(express.urlencoded({ extended: true, limit: '15mb' }));
    await app.init();

    prisma = app.get(PrismaService);

    // Fail-closed target verification: strictly csi_gcet_test
    await assertStrictTestDatabase(prisma);

    // Clean tables in reverse dependency order
    await prisma.termRollover.deleteMany();
    await prisma.termSnapshot.deleteMany();
    await prisma.academicTerm.deleteMany();
    await prisma.committeeAsset.deleteMany();
    await prisma.checklistRun.deleteMany();
    await prisma.checklistItem.deleteMany();
    await prisma.checklist.deleteMany();
    await prisma.task.deleteMany();
    await prisma.passport.deleteMany();
    await prisma.certificate.deleteMany();
    await prisma.certificateBatch.deleteMany();
    await prisma.attendanceRecord.deleteMany();
    await prisma.attendanceSession.deleteMany();
    await prisma.registration.deleteMany();
    await prisma.session.deleteMany();
    await prisma.roleAssignment.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.committee.deleteMany();
    await prisma.role.deleteMany();

    // 1. Create Roles
    const memberRole = await prisma.role.create({
      data: { code: RoleCode.MEMBER, name: 'Student Member', description: 'General Member' },
    });
    const committeeRole = await prisma.role.create({
      data: { code: RoleCode.COMMITTEE, name: 'Committee Member', description: 'Volunteer Member' },
    });
    const coreRole = await prisma.role.create({
      data: { code: RoleCode.CORE, name: 'Core Head', description: 'Core Committee Head' },
    });
    const presidentRole = await prisma.role.create({
      data: {
        code: RoleCode.PRESIDENT,
        name: 'President',
        description: 'Student Branch President',
      },
    });

    // 2. Create Committees
    const techCommittee = await prisma.committee.create({
      data: {
        code: 'technical',
        name: 'Technical Committee',
        description: 'Oversees software, infrastructure, and workshops',
      },
    });
    techCommitteeId = techCommittee.id;

    const logisticsCommittee = await prisma.committee.create({
      data: {
        code: 'logistics',
        name: 'Logistics & Operations',
        description: 'Physical equipment and auditorium setups',
      },
    });
    logisticsCommitteeId = logisticsCommittee.id;

    const passwordHash = await hashPassword('M16SecurePassword!2026');
    const now = new Date();
    const termStart = new Date('2026-08-01T00:00:00Z');
    const termEnd = new Date('2027-06-30T00:00:00Z');

    // Helper to create authenticated user and session cookie
    const createUserSession = async (
      email: string,
      name: string,
      roles: { roleId: string; committeeId?: string }[],
    ) => {
      const user = await prisma.user.create({
        data: {
          email,
          name,
          passwordHash,
          status: UserStatus.ACTIVE,
        },
      });

      for (const r of roles) {
        await prisma.roleAssignment.create({
          data: {
            userId: user.id,
            roleId: r.roleId,
            committeeId: r.committeeId ?? null,
            termStart,
            termEnd,
          },
        });
      }

      const rawToken = generateSecureToken();
      const tokenHash = hashToken(rawToken);
      const expiresAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

      await prisma.session.create({
        data: {
          secondFactorAt: new Date(),
          userId: user.id,
          tokenHash,
          expiresAt,
        },
      });

      return {
        userId: user.id,
        cookie: `csi_session=${rawToken}; Path=/; HttpOnly; SameSite=Strict`,
      };
    };

    // 3. Create users
    const techLead = await createUserSession('tech.lead@gcet.edu.in', 'Tech Lead', [
      { roleId: coreRole.id, committeeId: techCommitteeId },
    ]);
    techLeadCookie = techLead.cookie;

    const techMember = await createUserSession('tech.member@gcet.edu.in', 'Tech Member', [
      { roleId: committeeRole.id, committeeId: techCommitteeId },
    ]);
    techMemberId = techMember.userId;
    techMemberCookie = techMember.cookie;

    const logisticsMember = await createUserSession(
      'logistics.member@gcet.edu.in',
      'Logistics Member',
      [{ roleId: committeeRole.id, committeeId: logisticsCommitteeId }],
    );
    logisticsMemberCookie = logisticsMember.cookie;

    const president = await createUserSession('president@gcet.edu.in', 'Branch President', [
      { roleId: presidentRole.id },
    ]);
    presidentCookie = president.cookie;
    const appoint = async (code: string) => {
      const role = await prisma.role.create({ data: { code, name: code, description: code } });
      return (await createUserSession(code + '@example.org', code, [{ roleId: role.id }])).cookie;
    };
    advisorCookie = await appoint('faculty');
    vpCookie = await appoint('vp');
    treasurerCookie = await appoint('treasurer');
    mentorCookie = await appoint('mentor');

    const standardMember = await createUserSession('member@gcet.edu.in', 'Regular Member', [
      { roleId: memberRole.id },
    ]);
    standardMemberCookie = standardMember.cookie;
  });

  describe('Committee library', () => {
    const url = '/api/workspaces/technical/library';
    const send = (cookie: string, data: object, path = url) =>
      request(app.getHttpServer())
        .post(path)
        .set('Cookie', [cookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send(data);
    const decide = (cookie: string, id: string, step: string) =>
      send(cookie, { action: 'decide', id, step });
    const list = (cookie: string) => request(app.getHttpServer()).get(url).set('Cookie', [cookie]);
    it('requires separate decisions when the President covers a vacant Head appointment', async () => {
      const path = '/api/workspaces/logistics/library';
      const {
        body: { id },
      } = await send(
        presidentCookie,
        {
          action: 'save',
          kind: 'template',
          title: 'Vendor checklist',
          section: 'Suppliers',
          body: 'Details',
        },
        path,
      ).expect(201);
      for (const step of ['submit', 'endorse', 'approve'])
        await send(presidentCookie, { action: 'decide', id, step }, path).expect(201);
      const response = await request(app.getHttpServer())
        .get(path)
        .set('Cookie', [logisticsMemberCookie])
        .expect(200);
      expect(response.body.versions[0]).toMatchObject({ state: 'published', decisions: [] });
    });
    it('protects inline audio and keeps the release through revision until withdrawal', async () => {
      const guide = {
        action: 'save',
        kind: 'guide',
        title: 'Audio guide',
        section: 'Training',
        body: 'Intro\n\n{{file}}\n\nPractice',
      };
      await send(techMemberCookie, guide).expect(403);
      const {
        body: { id },
      } = await send(techLeadCookie, {
        ...guide,
        file: { name: 'sample.mp3', data: Buffer.from('ID3-test').toString('base64') },
      }).expect(201);
      const file = url + '/files/' + (await list(techLeadCookie)).body.versions[0].file.id;
      const download = (cookie: string) =>
        request(app.getHttpServer()).get(file).set('Cookie', [cookie]);
      await download(techMemberCookie).expect(404);
      await decide(techLeadCookie, id, 'submit').expect(201);
      await decide(presidentCookie, id, 'approve').expect(403);
      await decide(techLeadCookie, id, 'endorse').expect(201);
      await decide(techLeadCookie, id, 'approve').expect(403);
      await decide(presidentCookie, id, 'approve').expect(201);
      await download(techMemberCookie).expect(200).expect('Content-Type', /audio/);
      await download(logisticsMemberCookie).expect(403);
      await send(techLeadCookie, { ...guide, base: id, title: 'Revision' }).expect(201);
      const latest = (await list(techLeadCookie)).body.versions[0];
      expect(latest).toMatchObject({ state: 'draft', number: 2, decisions: [] });
      expect((await list(techMemberCookie)).body.versions[0].id).toBe(id);
      await decide(presidentCookie, id, 'withdraw').expect(201);
      await download(techMemberCookie).expect(404);
      await decide(techLeadCookie, id, 'restore').expect(201);
      expect((await list(techLeadCookie)).body.versions[0]).toMatchObject({
        number: 3,
        state: 'draft',
        decisions: [],
      });
    });
    it('closes official work through both stages only', async () => {
      const path = '/api/workspaces/technical/tasks',
        input = { title: 'Draft report', official: true, assignedToId: techMemberId };
      await send(techLeadCookie, input, path).expect(403);
      const taskId = (await send(presidentCookie, input, path).expect(201)).body.id;
      await request(app.getHttpServer())
        .patch(path + '/' + taskId)
        .set('Cookie', [techMemberCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({ status: 'completed' })
        .expect(403);
      await send(techMemberCookie, { action: 'comment', body: 'Ready', taskId }).expect(201);
      const {
        body: { id },
      } = await send(techMemberCookie, {
        action: 'save',
        kind: 'submission',
        taskId,
        title: 'Report',
        section: 'General',
        body: 'Summary',
      }).expect(201);
      await decide(techMemberCookie, id, 'submit').expect(201);
      await decide(techLeadCookie, id, 'endorse').expect(201);
      await decide(presidentCookie, id, 'approve').expect(201);
      expect((await prisma.task.findUniqueOrThrow({ where: { id: taskId } })).status).toBe(
        'completed',
      );
    });
  });
  it('reviews a series, reserves atomically and notifies only the changed occurrence', async () => {
    const path = '/api/event-planning',
      server = app.getHttpServer();
    const post = (data: object, cookie = presidentCookie, url = path) =>
      request(server)
        .post(url)
        .set('Cookie', [cookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send(data);
    await request(server).get(path).set('Cookie', techMemberCookie).expect(403);
    const venue = await prisma.venue.create({ data: { name: 'Planning test hall', capacity: 40 } });
    const now = Date.now(),
      at = (days: number) => new Date(now + days * 86400000).toISOString();
    const details = {
      title: 'Recurring workshop',
      category: 'workshop',
      start: at(3),
      end: at(3.1),
      description: 'Learn robotics',
      venueId: venue.id,
      skills: ['Robotics'],
      count: 2,
      interval: 7,
      workflow: ['Request letter'],
      sponsors: '',
      guests: '',
      questions: '',
      requestedBy: '',
    };
    const {
      body: { id },
    } = await post(
      { action: 'propose', committeeId: techCommitteeId, details },
      techLeadCookie,
    ).expect(201);
    await post(
      {
        action: 'propose',
        committeeId: techCommitteeId,
        details: { ...details, requestedBy: 'Guest professor' },
      },
      advisorCookie,
    ).expect(201);
    await post({ action: 'review', id, step: 'endorse' }, advisorCookie).expect(403);
    await post({ action: 'review', id, step: 'approve' }).expect(403);
    await post({ action: 'review', id, step: 'endorse' }, techLeadCookie).expect(201);
    await post({ action: 'review', id, step: 'approve' }, vpCookie).expect(201);
    await post({ action: 'hold', id }, techLeadCookie).expect(403);
    const conflict = await prisma.event.create({
      data: {
        title: 'Other booking',
        slug: 'other-booking',
        description: 'Booked',
        venueId: venue.id,
        startsAt: new Date(at(10)),
        endsAt: new Date(at(10.2)),
      },
    });
    await post({ action: 'hold', id }).expect(409);
    expect(await prisma.event.count({ where: { planId: id } })).toBe(0);
    await prisma.event.delete({ where: { id: conflict.id } });
    await post({ action: 'hold', id }).expect(201);
    await post({ action: 'hold', id }).expect(409);
    const occurrences = await prisma.event.findMany({
      where: { planId: id },
      orderBy: { startsAt: 'asc' },
    });
    expect(occurrences).toHaveLength(2);
    const first = occurrences[0]!,
      next = occurrences[1]!,
      detail = '/api/events/' + first.slug;
    const change = (action: string, revision: number, more = {}) =>
      post({ action, id: first.id, revision, ...more });
    await change('publish', 0).expect(409);
    await change('confirm', 0, { reference: 'College approval' }).expect(201);
    await request(server).get(detail).expect(404);
    await request(server)
      .get('/api/events/' + first.id + '/ics')
      .expect(404);
    const setup = {
      url: 'https://example.org/register',
      eligibility: 'Students',
      capacity: 30,
      opens: at(-1),
      closes: at(2),
      walkIns: false,
      checkIn: 'list',
    };
    await change('registration', 1, { ...setup, url: 'http://example.org' }).expect(400);
    await post({ action: 'registration', id: first.id, revision: 1, ...setup }, vpCookie).expect(
      403,
    );
    await change('registration', 1, setup).expect(201);
    await change('publish', 2).expect(201);
    const published = await request(server).get(detail).expect(200);
    expect(published.body.data).toMatchObject({
      external: true,
      registration_url: setup.url,
      skills: details.skills,
    });
    expect(published.body.data.confirmation).toBeUndefined();
    await post({}, techMemberCookie, '/api/events/' + first.id + '/register').expect(400);
    await post(
      {
        name: 'Test Guest',
        email: 'guest@example.org',
        college: 'GCET',
        phone: '9876543210',
        consent_data_processing: true,
      },
      techMemberCookie,
      '/api/events/' + first.id + '/guests',
    ).expect(400);
    await post(
      { title: 'Event preparation', eventId: first.id, assignedToId: techMemberId },
      presidentCookie,
      '/api/workspaces/technical/tasks',
    ).expect(201);
    const moved = { venueId: venue.id, start: at(4), end: at(4.1), reason: 'New timetable' };
    const spy = jest.spyOn(app.get(EmailService), 'sendMail').mockResolvedValue(true);
    try {
      await change('postpone', 3, moved).expect(201);
      await change('postpone', 3, moved).expect(409);
      await request(server).get(detail).expect(404);
      const updated = await prisma.event.findUniqueOrThrow({ where: { id: first.id } });
      expect(updated).toMatchObject({
        confirmation: null,
        state: 'draft',
        outreach: true,
        registrationUrl: null,
      });
      expect(await prisma.event.findUnique({ where: { id: next.id } })).toEqual(next);
      expect(await prisma.eventNotice.findMany({ where: { eventId: first.id } })).toEqual([
        expect.objectContaining({ userId: techMemberId, sent: true }),
      ]);
      expect(spy).toHaveBeenCalledTimes(1);
      await change('cancel', 4, { reason: 'Unavailable' }).expect(201);
      await change('outreach', 5).expect(201);
      expect(await prisma.eventNotice.count({ where: { eventId: first.id } })).toBe(2);
    } finally {
      spy.mockRestore();
    }
  });
  it('reconciles budgets, sponsor payments, extra approval, corrections and closing statements', async () => {
    const server = app.getHttpServer(),
      url = '/api/finance';
    const read = (cookie = treasurerCookie, path = '') =>
      request(server)
        .get(url + path)
        .set('Cookie', cookie);
    const post = (data: object, cookie = treasurerCookie) =>
      request(server)
        .post(url)
        .set('Cookie', [cookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send(data);
    const review = (id: string, step = 'approve', extra = {}, cookie = vpCookie) =>
      post({ action: 'review', id, step, ...extra }, cookie);
    const initial = (await read().expect(200)).body;
    const eventId = (
      await prisma.event.findFirstOrThrow({
        where: { title: 'Recurring workshop', state: 'draft' },
      })
    ).id;
    const submit = async (kind: string, paise: number, more = {}) => {
      const id = randomUUID(),
        cmd = { action: 'submit', id, kind, paise, description: 'Workshop finance', ...more };
      await post(cmd).expect(201);
      await post(cmd).expect(409);
      return id;
    };
    const summary = async () => (await read().expect(200)).body.summary;
    await read(techLeadCookie).expect(403);
    const base = {
      action: 'submit',
      kind: 'budget',
      eventId,
      id: randomUUID(),
      paise: 4000,
      description: 'Supplies',
    };
    await post(base, advisorCookie).expect(403);
    await post(base, presidentCookie).expect(403);
    await post({ ...base, kind: 'expense' }).expect(400);
    const budget = await submit('budget', 4000, { eventId });
    await review(budget, 'approve', {}, treasurerCookie).expect(403);
    await review(budget).expect(201);
    await review(budget).expect(409);
    const pledge = await submit('pledge', 20000, { eventId });
    await review(pledge).expect(201);
    const start = initial.summary.available;
    expect((await summary()).available).toBe(start);
    const money = await submit('receipt', 15000, { originalId: pledge });
    expect((await summary()).available).toBe(start);
    await review(money).expect(201);
    const excess = await submit('receipt', 6000, { originalId: pledge });
    await review(excess).expect(400);
    await review(excess, 'reject', { reason: 'Above pledge' }).expect(201);
    const file = Buffer.from('%PDF-1.4 test receipt').toString('base64');
    const blocked = await submit('expense', start + 15001, { eventId, file });
    await review(blocked).expect(409);
    await review(blocked, 'reject', { reason: 'Insufficient available funds' }).expect(201);
    const expense = await submit('expense', 5000, { eventId, file });
    await read(mentorCookie, '/receipts/' + expense).expect(403);
    await read(advisorCookie, '/receipts/' + expense).expect(200);
    await review(expense, 'authorize', { overrun: 1000, reason: 'Too early' }).expect(409);
    expect((await review(expense).expect(201)).body.state).toBe('overrun');
    expect((await summary()).available).toBe(start + 15000);
    await review(expense).expect(409);
    await review(
      expense,
      'authorize',
      { overrun: 1000, reason: 'Extra supplies' },
      presidentCookie,
    ).expect(201);
    await post({ ...base, kind: 'adjustment', originalId: expense, paise: 100 }).expect(400);
    const correction = await submit('adjustment', -300, { originalId: expense });
    await review(correction).expect(201);
    expect((await prisma.financeEntry.findUniqueOrThrow({ where: { id: expense } })).paise).toBe(
      5000,
    );
    const total = start + 10300;
    const mentor = (await read(mentorCookie).expect(200)).body;
    expect(mentor.summary.available).toBe(total);
    expect(mentor.entries).toBeUndefined();
    expect(mentor.events).toBeUndefined();
    await read(mentorCookie, '/report/pdf').expect(403);
    const csv = await read(treasurerCookie, '/report/csv').expect(200);
    expect(csv.text).toContain('"Available balance",' + (total / 100).toFixed(2));
    const pdf = await read(treasurerCookie, '/report/pdf').expect(200);
    const document = await PDFDocument.load(pdf.body);
    const printed = document.context
      .enumerateIndirectObjects()
      .flatMap(([, obj]) =>
        obj instanceof PDFRawStream ? [inflateSync(obj.contents).toString('latin1')] : [],
      )
      .join(' ');
    const amountHex = Buffer.from((total / 100).toFixed(2))
      .toString('hex')
      .toUpperCase();
    const labelHex = Buffer.from('Available balance').toString('hex').toUpperCase();
    expect(printed).toMatch(new RegExp('<' + labelHex + '> Tj[^<]*<' + amountHex + '> Tj'));

    const xlsx = await read(treasurerCookie, '/report/xlsx')
      .buffer(true)
      .parse((res, done) => {
        const buffers: Buffer[] = [];
        res.on('data', (b) => buffers.push(Buffer.from(b)));
        res.on('end', () => done(null, Buffer.concat(buffers)));
      })
      .expect(200);
    const sheet = strFromU8(unzipSync(xlsx.body)['xl/worksheets/sheet1.xml']!);
    expect(sheet).toContain('<c r="B11"><v>' + (total / 100).toFixed(2) + '</v></c>');
    const close = {
      action: 'close',
      label: 'Year ' + randomUUID(),
      available: total,
      previous: initial.periods[0]?.id ?? null,
      carry: initial.carry,
    };
    await post(close, vpCookie).expect(403);
    const period = await post(close, presidentCookie).expect(201);
    await post(close, presidentCookie).expect(409);
    expect((await summary()).opening).toBe(initial.carry ? total : 0);
    expect((await summary()).available).toBe(initial.carry ? total : 0);
    expect((await read(treasurerCookie, '/report/csv?period=' + period.body.id)).text).toContain(
      '"Available balance",' + (total / 100).toFixed(2),
    );
  });
  it('separates roster imports, reviewed member check-ins, guest scans and limited exports', async () => {
    const server = app.getHttpServer();
    const post = (path: string, data: object, cookie = presidentCookie) =>
      request(server)
        .post('/api/' + path)
        .set('Cookie', [cookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send(data);
    const plan = await prisma.eventPlan.create({
      data: { author: techMemberId, committeeId: techCommitteeId, details: {}, state: 'approved' },
    });
    const startsAt = new Date(Date.now() - 3600000),
      endsAt = new Date(Date.now() + 3600000);
    const { id } = await prisma.event.create({
      data: {
        venueId: (await prisma.venue.create({ data: { name: 'Lab', capacity: 50 } })).id,
        title: 'Attendance lab',
        slug: 'attendance-lab',
        skills: ['Sensors', 'C++'],
        description: 'Test',
        planId: plan.id,
        startsAt,
        endsAt,
        state: 'published',
        checkIn: 'list',
        confirmation: 'confirmed',
        registrationUrl: 'https://example.org',
      },
    });
    const path = 'attendance/events/' + id;
    const read = (cookie: string, suffix = '') =>
      request(server)
        .get('/api/' + path + suffix)
        .set('Cookie', cookie);
    const session_id = (
      await post('events/' + id + '/attendance-sessions', {
        name: 'Doors',
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
      }).expect(201)
    ).body.data.id;
    const email = 'visitor@example.org';
    const file = {
      action: 'list',
      name: 'list.csv',
      data: Buffer.from('email\n' + email).toString('base64'),
      revision: 0,
    };
    const preview = (await post(path, file, vpCookie).expect(201)).body;
    expect(preview.count).toBe(1);
    await post(path, { ...file, digest: preview.digest }).expect(201);
    expect((await read(presidentCookie).expect(200)).body.verified).toBe(0);
    const mark = async (email: string, cookie: string, status: number) =>
      post(
        'attendance/check-in/manual',
        {
          session_id,
          client_uuid: randomUUID(),
          member_id: (await prisma.user.findUniqueOrThrow({ where: { email } })).id,
          notes: 'Checked identity at entrance',
        },
        cookie,
      ).expect(status);
    await mark('president@gcet.edu.in', presidentCookie, 403);
    await mark('tech.lead@gcet.edu.in', treasurerCookie, 403);
    const record = (await mark('member@gcet.edu.in', techMemberCookie, 200)).body.data;
    expect(record.status).toBe('flagged_conflict');
    const home = async (cookie = standardMemberCookie) =>
      (await request(server).get('/api/me/home').set('Cookie', cookie).expect(200)).body
        .achievements;
    expect(await home()).toEqual([]);
    const resolve = {
      action: 'resolve',
      id: record.id,
      reason: 'Checked on site',
      verified: true,
      accept: true,
    };
    await post(path, resolve, techMemberCookie).expect(403);
    await post(path, resolve, treasurerCookie).expect(201);
    await post(path, resolve, treasurerCookie).expect(409);
    const spy = jest.spyOn(app.get(EmailService), 'sendMail').mockResolvedValue(true);
    try {
      await post('events/' + id + '/guest-pass', {
        email,
        name: 'Visiting Guest',
        college: 'GCET',
        phone: '9876543210',
        consent_data_processing: true,
      }).expect(201);
      const payload = spy.mock.calls
        .find(([m]) => m.to === email)?.[0]
        .text?.match(/csi_guest\.[a-f0-9]{64}/)?.[0];
      expect(payload).toBeDefined();
      const op = {
        session_id,
        method: 'qr_scan',
        client_uuid: randomUUID(),
        client_marked_at: new Date().toISOString(),
        payload,
      };
      for (let i = 0; i < 2; i++)
        expect(
          (await post('attendance/sync', { operations: [op] }, techMemberCookie).expect(200)).body
            .data.results[0].status,
        ).toBe('verified');
      await post(
        'attendance/check-in/qr',
        { session_id, qr_token: payload, client_uuid: randomUUID() },
        techMemberCookie,
      ).expect(409);
    } finally {
      spy.mockRestore();
    }
    expect((await read(advisorCookie).expect(200)).body.records).toHaveLength(2);
    expect((await read(mentorCookie).expect(200)).body.records).toEqual([]);
    await read(presidentCookie, '/export/csv?fields=email').expect(403);
    const fields = { action: 'fields', fields: ['name', 'email'], revision: 1 };
    await post(path, fields, vpCookie).expect(403);
    await post(path, fields).expect(201);
    expect((await read(vpCookie, '/export/csv?fields=email').expect(200)).text).toContain(email);
    await read(techMemberCookie, '/export/xlsx').expect(403);
    await read(presidentCookie, '/export/xlsx').expect(200);
    const prior =
      (await prisma.accessRevision.findFirst({ orderBy: { version: 'desc' } }))?.version ?? 0;
    const update = async (version: number, change: object) => {
      const batch = { version, reason: 'Attendance controls test', changes: [change] };
      await post('admin/settings/preview', batch, vpCookie).expect(403);
      const { digest } = (await post('admin/settings/preview', batch).expect(201)).body;
      return (await post('admin/settings/apply', { batch, digest }).expect(201)).body.version;
    };
    const next = await update(prior, {
      kind: 'attendance',
      guestPasses: false,
      offlineSync: false,
      exports: false,
      imports: false,
    });
    await read(presidentCookie, '/export/xlsx').expect(403);
    await post(path, file, vpCookie).expect(403);
    await post('events/' + id + '/guest-pass', {
      email,
      name: 'Visiting Guest',
      college: 'GCET',
      phone: '9876543210',
      consent_data_processing: true,
    }).expect(400);
    const restored = await update(next, { kind: 'restore', version: prior });
    await read(presidentCookie, '/export/xlsx').expect(200);
    const member = await prisma.user.findUniqueOrThrow({ where: { email: 'member@gcet.edu.in' } });
    const second = (
      await post('events/' + id + '/attendance-sessions', {
        name: 'Practice',
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
      }).expect(201)
    ).body.data;
    const original = await prisma.attendanceRecord.findUniqueOrThrow({ where: { id: record.id } });
    await prisma.attendanceRecord.create({
      data: {
        sessionId: second.id,
        eventId: id,
        subjectId: member.id,
        markedById: original.markedById,
        clientUuid: randomUUID(),
      },
    });
    const eligible = async () =>
      (
        await app
          .get(ParticipantResolverService)
          .resolveEligibleParticipants(id, 'verified_attendance')
      ).filter((p) => p.recipientEmail === member.email);
    const report = async () =>
      strFromU8(unzipSync(await app.get(Lifecycle)['build'](member.id))['Achievements.txt']!);
    expect(await home()).toEqual([expect.objectContaining({ id, skills: ['Sensors', 'C++'] })]);
    expect(await home(techMemberCookie)).toEqual([]);
    const text = await report();
    expect(text.match(/Attendance lab/g)).toHaveLength(1);
    expect(text).toContain('Skills covered by the event · Sensors, C++');
    expect(await eligible()).toHaveLength(1);
    const rows = (await read(presidentCookie)).body.records.filter(
      (r: { type: string }) => r.type === 'member',
    );
    const correction = (row: { id: string; version: string }, accept = false) => ({
      action: 'correct',
      id: row.id,
      version: row.version,
      reason: 'Checked attendance sheet',
      verified: true,
      accept,
    });
    const first = correction(rows[0]);
    await post(path, first, techMemberCookie).expect(403);
    const off = await update(restored, {
      kind: 'achievements',
      dashboard: false,
      corrections: false,
    });
    expect(await home()).toBeUndefined();
    await post(path, first).expect(403);
    await update(off, { kind: 'restore', version: restored });
    await post(path, first, treasurerCookie).expect(201);
    await post(path, first).expect(409);
    expect(await home()).toHaveLength(1);
    expect(await eligible()).toHaveLength(1);
    await post(path, correction(rows[1])).expect(201);
    expect(await home()).toEqual([]);
    expect(await eligible()).toHaveLength(0);
    expect(await report()).not.toContain('Attendance lab');
    const rejected = (await read(presidentCookie)).body.rejected;
    await post(path, correction(rejected[0], true)).expect(201);
    expect(await home()).toHaveLength(1);
    expect(await eligible()).toHaveLength(1);
  });
  it('locks issuance, retries signing, handles late attendance and preserves detached status after erasure', async () => {
    const server = app.getHttpServer();
    const plan = await prisma.eventPlan.create({
      data: { author: techMemberId, committeeId: techCommitteeId, details: {}, state: 'approved' },
    });
    const event = await prisma.event.create({
      data: {
        title: 'Design lab',
        slug: 'design-lab',
        description: 'Test',
        venueId: (await prisma.venue.create({ data: { name: 'Studio', capacity: 40 } })).id,
        planId: plan.id,
        state: 'published',
        startsAt: new Date(),
        endsAt: new Date(Date.now() + 3600000),
        confirmation: 'Booked',
        registrationUrl: 'https://example.org',
      },
    });
    const eventId = event.id;
    const member = await prisma.user.create({
      data: { name: 'Late member', email: 'late@example.org', passwordHash: '!', status: 'active' },
    });
    const guest = await prisma.eventGuest.create({
      data: {
        eventId,
        email: 'guestlab@example.org',
        name: 'Guest',
        phone: '9999999999',
        college: 'GCET',
        consentAt: new Date(),
      },
    });
    const session = await prisma.attendanceSession.create({
      data: {
        eventId,
        name: 'Door',
        totpSecret: randomUUID(),
        startsAt: event.startsAt,
        endsAt: event.endsAt,
        createdById: techMemberId,
      },
    });
    const check = (subjectId: string, subjectType: string, sessionId = session.id) =>
      prisma.attendanceRecord.create({
        data: {
          eventId,
          sessionId,
          subjectType,
          subjectId,
          clientUuid: randomUUID(),
          markedById: techMemberId,
        },
      });
    await check(guest.id, 'guest');
    const url = '/api/awards/' + eventId;
    const post = (data: object, cookie = presidentCookie, path = url) =>
      request(server)
        .post(path)
        .set('Cookie', [cookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send(data);
    const toggle = { action: 'toggle', enabled: true };
    await post(toggle, vpCookie).expect(403);
    await post(toggle).expect(201);
    await post({ action: 'start' }).expect(201);
    await post({ ...toggle, enabled: false }).expect(409);
    await check(member.id, 'member');
    const other = await prisma.attendanceSession.create({
      data: {
        eventId,
        name: 'Closing',
        totpSecret: randomUUID(),
        startsAt: event.startsAt,
        endsAt: event.endsAt,
        createdById: techMemberId,
      },
    });
    await check(member.id, 'member', other.id);
    expect(await prisma.award.count({ where: { eventId } })).toBe(2);
    expect(await prisma.eventNotice.count({ where: { eventId, revision: { lt: 0 } } })).toBe(1);
    const task = await prisma.award.findFirstOrThrow({ where: { eventId, late: true } });
    const dir = mkdtempSync(join(tmpdir(), 'csi-test-'));
    const prior = { ...process.env };
    const mail = jest.spyOn(app.get(EmailService), 'sendMail').mockResolvedValue(true);
    try {
      const key = join(dir, 'key.pem'),
        cert = join(dir, 'cert.pem');
      execFileSync(
        'openssl',
        [
          'req',
          '-new',
          '-newkey',
          'rsa:2048',
          '-nodes',
          '-x509',
          '-subj',
          '/CN=Test',
          '-days',
          '1',
          '-keyout',
          key,
          '-out',
          cert,
        ],
        { stdio: 'ignore' },
      );
      process.env.CSI_PDF_KEY = key;
      process.env.CSI_PDF_CERT = cert;
      process.env.CSI_PDF_TRUST = cert;
      const doc = await PDFDocument.create();
      doc.addPage().drawText('Participation');
      const file = Buffer.from(await doc.save()).toString('base64');
      const act = async (id: string, action: string, cookie = presidentCookie, status = 201) => {
        const { version } = await prisma.award.findUniqueOrThrow({ where: { id } });
        await post({ id, version, action, file, reason: 'Issued in error' }, cookie).expect(status);
      };
      const issue = async (id: string) => {
        await act(id, 'upload');
        await act(id, 'approve', vpCookie, 409);
        await act(id, 'endorse', techLeadCookie, 403);
        await act(id, 'endorse');
        await act(id, 'approve', vpCookie);
      };
      const read = async (id: string) => prisma.award.findUniqueOrThrow({ where: { id } });
      const verify = async (pdf: Uint8Array | null, status: string) => {
        expect(
          (
            await post(
              { file: Buffer.from(pdf!).toString('base64') },
              '',
              '/api/awards/verify',
            ).expect(201)
          ).body.status,
        ).toBe(status);
      };
      const base = await prisma.award.findFirstOrThrow({ where: { eventId, guest: true } });
      const baseline =
        (await prisma.accessRevision.findFirst({ orderBy: { version: 'desc' } }))?.version ?? 0;
      const configure = async (version: number, change: object) => {
        const batch = { version, reason: 'Check award controls', changes: [change] };
        await post(batch, vpCookie, '/api/admin/settings/preview').expect(403);
        const { digest } = (
          await post(batch, presidentCookie, '/api/admin/settings/preview').expect(201)
        ).body;
        return (
          await post({ batch, digest }, presidentCookie, '/api/admin/settings/apply').expect(201)
        ).body.version;
      };
      const paused = await configure(baseline, {
        kind: 'certificates',
        uploads: false,
        delivery: false,
        maxMB: 1,
      });
      await act(base.id, 'upload', presidentCookie, 403);
      await configure(paused, { kind: 'restore', version: baseline });
      await issue(base.id);
      expect((await read(base.id)).delivered).toBe(true);
      delete process.env.CSI_PDF_KEY;
      await issue(task.id);
      expect((await read(task.id)).stage).toBe('approved');
      process.env.CSI_PDF_KEY = key;
      mail.mockResolvedValueOnce(false);
      await act(task.id, 'retry');
      const original = (await read(task.id)).pdf;
      expect(original).toBeTruthy();
      await act(task.id, 'retry');
      expect((await read(task.id)).pdf).toEqual(original);
      await verify(original, 'valid');
      await verify(Buffer.concat([original!, Buffer.from('changed')]), 'invalid');
      await issue(task.id);
      const second = (await read(task.id)).pdf;
      await verify(original, 'replaced');
      await verify(second, 'valid');
      await act(task.id, 'revoke', techLeadCookie, 403);
      await act(task.id, 'revoke', vpCookie);
      await prisma.$transaction((tx) => erase(tx, member.id, new Date(), false));
      expect(await prisma.award.count({ where: { subject: member.id } })).toBe(0);
      await verify(original, 'replaced');
      await verify(second, 'revoked');
      const address = await prisma.user.create({
        data: {
          name: 'Valid member',
          email: 'valid@example.org',
          passwordHash: '!',
          status: 'active',
        },
      });
      await check(address.id, 'member');
      const valid = await prisma.award.findFirstOrThrow({ where: { subject: address.id } });
      await issue(valid.id);
      const signed = (await read(valid.id)).pdf;
      const archive = unzipSync(await app.get(Lifecycle)['build'](address.id));
      expect(Buffer.from(archive['Certificates/' + valid.id + '.pdf']!)).toEqual(
        Buffer.from(signed!),
      );
      await prisma.$transaction((tx) => erase(tx, address.id, new Date(), false));
      await verify(signed, 'valid');
    } finally {
      mail.mockRestore();
      for (const k of ['CSI_PDF_KEY', 'CSI_PDF_CERT', 'CSI_PDF_TRUST']) {
        if (prior[k]) process.env[k] = prior[k];
        else delete process.env[k];
      }
      rmSync(dir, { recursive: true, force: true });
    }
  });
  it('scopes event documents, restores drafts and removes expired Motion payloads', async () => {
    const server = app.getHttpServer();
    const plan = await prisma.eventPlan.create({
      data: { author: techMemberId, committeeId: techCommitteeId, details: {}, state: 'approved' },
    });
    const event = await prisma.event.create({
      data: {
        title: 'Media lab',
        slug: 'media-lab',
        description: 'Test',
        venueId: (await prisma.venue.create({ data: { name: 'Media', capacity: 20 } })).id,
        planId: plan.id,
        state: 'published',
        startsAt: new Date(),
        endsAt: new Date(Date.now() + 3600000),
        confirmation: 'Booked',
        registrationUrl: 'https://example.org',
      },
    });
    const teams = await Promise.all(
      ['graphics', 'motion', 'documentation'].map((code) =>
        prisma.committee.create({ data: { code, name: code, description: code } }),
      ),
    );
    const role = await prisma.role.findUniqueOrThrow({ where: { code: 'committee' } });
    const appointment = await prisma.roleAssignment.create({
      data: {
        committeeId: teams[0]!.id,
        roleId: role.id,
        userId: techMemberId,
        termStart: new Date(Date.now() - 60000),
      },
    });
    const path = (code: string) => '/api/workspaces/' + code + '/library';
    const send = (code: string, data: object, cookie = presidentCookie) =>
      request(server)
        .post(path(code))
        .set('Cookie', [cookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send(data);
    const read = (url: string, cookie = presidentCookie) =>
      request(server).get(url).set('Cookie', cookie);
    const download = (id: string, cookie: string) =>
      read('/api/documents/' + id + '/download', cookie);
    const image = {
      name: 'photo.jpg',
      data: Buffer.from([255, 216, 255, 224, 1, 2]).toString('base64'),
    };
    const release = async (code: string, category: string, file: typeof image) => {
      const {
        body: { id },
      } = await send(code, {
        action: 'save',
        kind: 'submission',
        eventId: event.id,
        category,
        title: 'Event file',
        section: 'Event',
        body: '',
        file,
      }).expect(201);
      await download(id, advisorCookie).expect(404);
      for (const step of ['submit', 'endorse', 'approve'])
        await send(code, { action: 'decide', step, id }).expect(201);
      return id as string;
    };
    const report = await release('documentation', 'report', {
      name: 'report.pdf',
      data: Buffer.from('%PDF-test').toString('base64'),
    });
    await download(report, mentorCookie).expect(404);
    await download(report, advisorCookie).expect(200);
    await download(report, presidentCookie).expect(200);
    await download(report, vpCookie).expect(200);
    const grant = { id: report, action: 'share', enabled: true };
    await send('documentation', grant, vpCookie).expect(403);
    await send('documentation', grant).expect(201);
    await download(report, mentorCookie).expect(200);
    await download(report, standardMemberCookie).expect(404);
    await send(
      'documentation',
      { action: 'decide', step: 'withdraw', id: report },
      vpCookie,
    ).expect(201);
    await download(report, mentorCookie).expect(404);
    const restored = (
      await send('documentation', { action: 'decide', step: 'restore', id: report }).expect(201)
    ).body.id;
    expect(await prisma.workVersion.findUnique({ where: { id: restored } })).toMatchObject({
      state: 'draft',
      number: 2,
      mentorAccess: false,
      eventId: event.id,
    });
    await download(restored, mentorCookie).expect(404);
    const art = await release('graphics', 'artwork', image);
    const url = '/api/documents/artwork/' + art;
    await request(server).get(url).expect(404);
    await send('graphics', { ...grant, id: art }, vpCookie).expect(201);
    await request(server)
      .get(url)
      .expect(200)
      .expect('Cache-Control', /no-store/);
    await send('graphics', { action: 'decide', step: 'withdraw', id: art }).expect(201);
    await request(server).get(url).expect(404);
    const photo = await release('motion', 'photo', image);
    const reel = await release('motion', 'reel', {
      name: 'clip.mp4',
      data: Buffer.from('0000ftypisom00000000000').toString('base64'),
    });
    await download(photo, techMemberCookie).expect(200);
    await download(reel, techMemberCookie).expect(404);
    const baseline =
      (await prisma.accessRevision.findFirst({ orderBy: { version: 'desc' } }))?.version ?? 0;
    const apply = (cookie: string, data: object, endpoint: string) =>
      request(server)
        .post(endpoint)
        .set('Cookie', [cookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send(data);
    const settings = async (version: number, change: object) => {
      const batch = { version, reason: 'Review document settings', changes: [change] };
      await apply(vpCookie, batch, '/api/admin/settings/preview').expect(403);
      const { digest } = (
        await apply(presidentCookie, batch, '/api/admin/settings/preview').expect(201)
      ).body;
      return (
        await apply(presidentCookie, { batch, digest }, '/api/admin/settings/apply').expect(201)
      ).body.version;
    };
    const disabled = await settings(baseline, {
      kind: 'documents',
      photos: false,
      artwork: false,
      days: 1,
    });
    await download(photo, techMemberCookie).expect(404);
    await settings(disabled, { kind: 'restore', version: baseline });
    await download(photo, techMemberCookie).expect(200);
    await download(photo, mentorCookie).expect(404);
    const versions = await prisma.workVersion.findMany({
      where: { id: { in: [photo, reel] } },
      include: { file: true },
    });
    const ids = versions.map((v) => v.fileId!);
    expect(versions.every((v) => v.file?.bytes.length === 0 && v.file.expiresAt)).toBe(true);
    const link = path('motion') + '/files/' + ids[0];
    await read(link).expect(200);
    await purgeMotion(prisma, new Date(Date.now() + 8 * 86400000));
    expect(await prisma.motionPayload.count({ where: { id: { in: ids } } })).toBe(0);
    expect(await prisma.workFile.count({ where: { id: { in: ids } } })).toBe(0);
    await read(link).expect(404);
    await download(photo, techMemberCookie).expect(404);
    await prisma.roleAssignment.delete({ where: { id: appointment.id } });
  });
  afterAll(async () => {
    await app.close();
  });

  // =========================================================================
  // Authorization & Cross-Committee Isolation
  // =========================================================================
  describe('Authorization and Cross-Committee Jails', () => {
    it('should return 401 Unauthorized when unauthenticated', async () => {
      const res = await request(app.getHttpServer()).get('/api/workspaces/technical/tasks');
      expect(res.status).toBe(401);
    });

    it('should block non-committee member with 403 WORKSPACE_ACCESS_DENIED', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/workspaces/technical/tasks')
        .set('Cookie', [standardMemberCookie]);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe(ErrorCode.WORKSPACE_ACCESS_DENIED);
    });

    it('should prevent cross-committee IDOR: Logistics member blocked from Technical tasks', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/workspaces/technical/tasks')
        .set('Cookie', [logisticsMemberCookie]);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe(ErrorCode.WORKSPACE_ACCESS_DENIED);
    });

    it('should prevent cross-committee IDOR: Logistics member blocked from uploading Technical assets', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/workspaces/technical/assets')
        .set('Cookie', [logisticsMemberCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'Unauthorized Asset',
          fileName: 'test.png',
          fileBase64: samplePngBase64,
        });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe(ErrorCode.WORKSPACE_ACCESS_DENIED);
    });
  });

  // =========================================================================
  // Task Management Workflow
  // =========================================================================
  describe('Task Management Workflow', () => {
    let createdTaskId: string;

    it('should allow the President to create a task in their committee', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/workspaces/technical/tasks')
        .set('Cookie', [presidentCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'Implement OAuth refresh token rotation',
          description: 'Follow RFC 6749 guidelines',
          status: TaskStatus.TODO,
          priority: TaskPriority.HIGH,
          dueDate: '2026-11-20T00:00:00.000Z',
          assignedToId: techMemberId,
        });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('Implement OAuth refresh token rotation');
      expect(res.body.status).toBe(TaskStatus.TODO);
      expect(res.body.priority).toBe(TaskPriority.HIGH);
      expect(res.body.assignedToId).toBe(techMemberId);
      createdTaskId = res.body.id;
    });

    it('should reject assigning task to user from different committee', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/workspaces/technical/tasks')
        .set('Cookie', [presidentCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'Task with invalid assignment',
          assignedToId: (
            await prisma.user.findFirst({ where: { email: 'logistics.member@gcet.edu.in' } })
          )?.id,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe(ErrorCode.TASK_ASSIGNMENT_INVALID);
    });

    it('should retrieve tasks list with filter support', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/workspaces/technical/tasks?priority=high')
        .set('Cookie', [techMemberCookie]);

      expect(res.status).toBe(200);
      expect(res.body.tasks).toHaveLength(1);
      expect(res.body.tasks[0].id).toBe(createdTaskId);
    });

    it('should allow updating task status', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/workspaces/technical/tasks/${createdTaskId}`)
        .set('Cookie', [techMemberCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          status: TaskStatus.IN_PROGRESS,
        });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe(TaskStatus.IN_PROGRESS);
    });

    it('reminds once for an overdue assignment and respects email preferences', async () => {
      const spy = jest.spyOn(app.get(EmailService), 'sendMail').mockResolvedValue(true);
      const life = app.get(Lifecycle),
        now = new Date();
      try {
        await prisma.task.update({
          where: { id: createdTaskId },
          data: { dueDate: new Date(+now - 60000) },
        });
        await prisma.user.update({ where: { id: techMemberId }, data: { noticeEmail: false } });
        await life.remindTasks(now);
        expect(spy).not.toHaveBeenCalled();
        await prisma.user.update({ where: { id: techMemberId }, data: { noticeEmail: true } });
        await life.remindTasks(now);
        await life.remindTasks(now);
        expect(spy).toHaveBeenCalledTimes(1);
      } finally {
        spy.mockRestore();
      }
    });
    it('should allow the assignee to complete routine work', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/workspaces/technical/tasks/${createdTaskId}`)
        .set('Cookie', [techMemberCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          status: TaskStatus.COMPLETED,
        });

      expect(res.status).toBe(200);
      expect(res.body.status).toBe(TaskStatus.COMPLETED);
    });
  });

  // =========================================================================
  // Checklists & Pre-Event Run Protocols
  // =========================================================================
  describe('Checklists & Pre-Event Run Protocols', () => {
    let checklistId: string;
    let itemId: string;
    let runId: string;
    let runItem2Id: string;

    it('should create a checklist with items', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/workspaces/technical/checklists')
        .set('Cookie', [techLeadCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'Hackathon Pre-Flight System Check',
          description: 'Technical infrastructure checklist before kickoff',
          isTemplate: true,
          items: [
            { title: 'Provision PostgreSQL dev database servers', orderIndex: 1 },
            { title: 'Verify judge grading portal access', orderIndex: 2 },
          ],
        });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('Hackathon Pre-Flight System Check');
      expect(res.body.items).toHaveLength(2);
      expect(res.body.totalItems).toBe(2);
      expect(res.body.completedItems).toBe(0);
      checklistId = res.body.id;
      itemId = res.body.items[0].id;
    });

    it('should toggle checklist item completion status', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/workspaces/technical/checklists/${checklistId}/items/${itemId}`)
        .set('Cookie', [techMemberCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          isCompleted: true,
        });

      expect(res.status).toBe(200);
      expect(res.body.isCompleted).toBe(true);
      expect(res.body.completedAt).not.toBeNull();
      expect(res.body.completedById).toBe(techMemberId);
    });

    it('should instantiate an interactive checklist run', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/workspaces/technical/checklist-runs')
        .set('Cookie', [techMemberCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          checklistId,
        });

      expect(res.status).toBe(201);
      expect(res.body.checklistId).toBe(checklistId);
      expect(res.body.status).toBe(ChecklistRunStatus.IN_PROGRESS);
      expect(res.body.items).toHaveLength(2);
      runId = res.body.id;
      runItem2Id = res.body.items[1].id;
    });

    it('should block regular volunteer from signing off on checklist run', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/workspaces/technical/checklist-runs/${runId}/sign-off`)
        .set('Cookie', [techMemberCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          signOffNotes: 'Volunteer attempt',
        });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe(ErrorCode.CHECKLIST_SIGN_OFF_UNAUTHORIZED);
    });

    it('should reject sign-off when run items remain incomplete without override (TASK-038 / F28)', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/workspaces/technical/checklist-runs/${runId}/sign-off`)
        .set('Cookie', [techLeadCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          signOffNotes: 'Attempting premature sign-off',
        });

      expect(res.status).toBe(400);
    });

    it('should complete remaining run item and allow CORE lead to sign off on checklist run', async () => {
      const patchRes = await request(app.getHttpServer())
        .patch(`/api/workspaces/technical/checklist-runs/${runId}/items/${runItem2Id}`)
        .set('Cookie', [techMemberCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          isCompleted: true,
        });

      expect(patchRes.status).toBe(200);
      expect(patchRes.body.isCompleted).toBe(true);

      const res = await request(app.getHttpServer())
        .post(`/api/workspaces/technical/checklist-runs/${runId}/sign-off`)
        .set('Cookie', [techLeadCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          signOffNotes: 'All server clusters confirmed ready by Tech Head.',
        });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe(ChecklistRunStatus.SIGNED_OFF);
      expect(res.body.signedOffAt).not.toBeNull();
      expect(res.body.signOffNotes).toBe('All server clusters confirmed ready by Tech Head.');
    });

    it('should enforce immutability of snapshotted items after sign-off with 409 Conflict (TASK-038 / F28)', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/workspaces/technical/checklist-runs/${runId}/items/${runItem2Id}`)
        .set('Cookie', [techLeadCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          isCompleted: false,
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe(ErrorCode.CHECKLIST_RUN_ALREADY_SIGNED);
    });

    it('should reject re-signing an already signed off run with 409 Conflict', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/workspaces/technical/checklist-runs/${runId}/sign-off`)
        .set('Cookie', [techLeadCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          signOffNotes: 'Duplicate attempt',
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe(ErrorCode.CHECKLIST_RUN_ALREADY_SIGNED);
    });
  });

  // =========================================================================
  // Media Asset Pipeline
  // =========================================================================
  describe('Media Asset Pipeline', () => {
    let assetId: string;

    it('should upload a media asset with base64 data and verify initial draft status', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/workspaces/technical/assets')
        .set('Cookie', [techMemberCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'CodeSprint 2026 Event Banner',
          category: AssetCategory.BANNER,
          fileName: 'codesprint-banner.png',
          fileBase64: samplePngBase64,
        });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('CodeSprint 2026 Event Banner');
      expect(res.body.category).toBe(AssetCategory.BANNER);
      expect(res.body.status).toBe(AssetStatus.DRAFT);
      expect(res.body.mimeType).toBe('image/png');
      expect(res.body.fileHash).toHaveLength(64);
      assetId = res.body.id;
    });

    it('should download uploaded asset and match binary payload and content-type', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/workspaces/technical/assets/${assetId}/download`)
        .set('Cookie', [techMemberCookie]);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toBe('image/png');
      expect(res.headers['content-disposition']).toContain(
        'attachment; filename="codesprint-banner.png"',
      );
      expect(res.body).toBeInstanceOf(Buffer);
    });

    it('should block regular volunteer from reviewing an asset with 403', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/workspaces/technical/assets/${assetId}/review`)
        .set('Cookie', [techMemberCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          status: AssetStatus.APPROVED,
        });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe(ErrorCode.ASSET_REVIEW_UNAUTHORIZED);
    });

    it('should allow CORE lead to endorse an asset for leadership', async () => {
      const res = await request(app.getHttpServer())
        .post(`/api/workspaces/technical/assets/${assetId}/review`)
        .set('Cookie', [techLeadCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          status: AssetStatus.APPROVED,
          reviewNotes: 'Verified GCET & CSI logos match brand requirements.',
        });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe(AssetStatus.UNDER_REVIEW);
      const final = await request(app.getHttpServer())
        .post(`/api/workspaces/technical/assets/${assetId}/review`)
        .set('Cookie', [presidentCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({ status: AssetStatus.APPROVED })
        .expect(201);
      expect(final.body.status).toBe(AssetStatus.APPROVED);
      expect(res.body.reviewNotes).toBe('Verified GCET & CSI logos match brand requirements.');
      expect(res.body.reviewedAt).not.toBeNull();
    });

    it('should reject invalid file types with 400 Bad Request', async () => {
      const invalidBase64 = Buffer.from('malicious-executable-content').toString('base64');
      const res = await request(app.getHttpServer())
        .post('/api/workspaces/technical/assets')
        .set('Cookie', [techMemberCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'Malicious Executable',
          fileName: 'malware.exe',
          fileBase64: invalidBase64,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe(ErrorCode.ASSET_INVALID_TYPE);
    });

    it('should successfully upload an asset exceeding default 100 KB body limit (TASK-019 / B11 / HR-009)', async () => {
      // 200 KB text asset
      const largeContent = '# Technical Documentation\n' + 'A'.repeat(200 * 1024);
      const largeBase64 = Buffer.from(largeContent).toString('base64');

      const res = await request(app.getHttpServer())
        .post('/api/workspaces/technical/assets')
        .set('Cookie', [techMemberCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'Large 200KB Documentation',
          fileName: 'large-docs.md',
          category: AssetCategory.DOCUMENT,
          fileBase64: largeBase64,
        });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('Large 200KB Documentation');
      expect(res.body.fileSizeBytes).toBeGreaterThan(200 * 1024);
    });

    it('should reject asset upload exceeding 10 MB decoded limit with 400 (TASK-019 / B11 / HR-009)', async () => {
      // 10.1 MB buffer in base64
      const oversizedBuffer = Buffer.alloc(Math.floor(10.1 * 1024 * 1024), 'z');
      const oversizedBase64 = oversizedBuffer.toString('base64');

      const res = await request(app.getHttpServer())
        .post('/api/workspaces/technical/assets')
        .set('Cookie', [techMemberCookie, csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({
          title: 'Oversized 10.1MB Asset',
          fileName: 'oversized.txt',
          category: AssetCategory.DOCUMENT,
          fileBase64: oversizedBase64,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe(ErrorCode.VALIDATION_ERROR);
    });
  });

  // =========================================================================
  // Audit Logging Verification
  // =========================================================================
  describe('Audit Logging Verification', () => {
    it('should have recorded audit log entries for task, checklist, and asset operations', async () => {
      const taskCreatedLog = await prisma.auditLog.findFirst({
        where: { action: 'task.created', targetType: 'task' },
      });
      expect(taskCreatedLog).not.toBeNull();

      const checklistRunLog = await prisma.auditLog.findFirst({
        where: { action: 'checklist_run.signed_off', targetType: 'checklist_run' },
      });
      expect(checklistRunLog).not.toBeNull();

      const assetUploadedLog = await prisma.auditLog.findFirst({
        where: { action: 'asset.uploaded', targetType: 'asset' },
      });
      expect(assetUploadedLog).not.toBeNull();

      const assetReviewedLog = await prisma.auditLog.findFirst({
        where: { action: 'asset.reviewed', targetType: 'asset' },
      });
      expect(assetReviewedLog).not.toBeNull();
    });
  });

  afterAll(async () => {
    await prisma.termRollover.deleteMany();
    await prisma.termSnapshot.deleteMany();
    await prisma.academicTerm.deleteMany();
    await prisma.committeeAsset.deleteMany();
    await prisma.checklistRun.deleteMany();
    await prisma.checklistItem.deleteMany();
    await prisma.checklist.deleteMany();
    await prisma.task.deleteMany();
    await prisma.passport.deleteMany();
    await prisma.certificate.deleteMany();
    await prisma.certificateBatch.deleteMany();
    await prisma.attendanceRecord.deleteMany();
    await prisma.attendanceSession.deleteMany();
    await prisma.registration.deleteMany();
    await prisma.session.deleteMany();
    await prisma.roleAssignment.deleteMany();
    await prisma.event.deleteMany();
    await prisma.user.deleteMany();
    await prisma.committee.deleteMany();
    await prisma.role.deleteMany();
    await app.close();
  });
});
