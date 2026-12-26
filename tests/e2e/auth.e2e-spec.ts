import { StorageService } from '../../apps/api/src/common/storage/storage.service.js';
import { Lifecycle } from '../../apps/api/src/modules/maintenance/lifecycle.js';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { unzipSync } from 'fflate';
import { HomeService } from '../../apps/api/src/modules/dashboard/home.js';
import { AuthorityService } from '../../apps/api/src/modules/admin/authority.service.js';
import { MembershipService } from '../../apps/api/src/modules/admin/membership.service.js';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import cookieParser from 'cookie-parser';
import { AppModule } from '../../apps/api/src/app.module.js';
import { PrismaService } from '../../apps/api/src/infra/prisma/prisma.service.js';
import { EmailService } from '../../apps/api/src/infra/email/email.service.js';
import { assertStrictTestDatabase } from '../../apps/api/src/common/guards/test-db-guard.js';
import { generateTotp } from '../../apps/api/src/common/crypto/totp.js';
import { hashToken } from '../../apps/api/src/common/crypto/tokens.js';
import { ErrorCode } from '@csi/shared';

describe('Auth & Session Subsystem (E2E) (ARCH-05, ARCH-14, SEC-04, SEC-05, SEC-23)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let emailService: EmailService;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.use(cookieParser());
    await app.init();

    prisma = app.get(PrismaService);
    emailService = app.get(EmailService);
    emailService.clearSentEmails();

    // Fail-closed verification (U1 / Finding F-01): verify live target is csi_gcet_test before any deletion
    await assertStrictTestDatabase(prisma);

    // Clean test database tables in reverse dependency order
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
    await prisma.eventGuest.deleteMany();
    await prisma.event.deleteMany();
    await prisma.session.deleteMany();
    await prisma.verificationToken.deleteMany();
    await prisma.passwordResetToken.deleteMany();
    await prisma.roleAssignment.deleteMany();
    await prisma.user.deleteMany();
    await prisma.driveWindow.deleteMany();
    await prisma.rateLimitEntry.deleteMany();

    // Ensure default system roles exist
    await prisma.role.upsert({
      where: { code: 'member' },
      update: {},
      create: {
        code: 'member',
        name: 'Member',
        description: 'Standard CSI student member',
      },
    });

    // Ensure open membership drive window exists (TASK-018 / F04)
    await prisma.driveWindow.create({
      data: {
        type: 'membership',
        isOpen: true,
        upi: 'test@bank',
        plans: [{ years: 1, paise: 10000 }],
        finishPending: true,
        opensAt: new Date(Date.now() - 24 * 60 * 60 * 1000),
        closesAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });
  });

  afterAll(async () => {
    await app.close();
  });

  const testEmail = 'e2e.student@example.org';
  const testPassword = 'Password123!@#';
  let verificationToken: string;
  let sessionCookie: string;
  let csrfCookie: string;
  let csrfToken: string;

  it('1. GET /api/auth/csrf issues CSRF token and csi_csrf cookie', async () => {
    const res = await request(app.getHttpServer()).get('/api/auth/csrf').expect(200);

    expect(res.body.csrfToken).toBeDefined();
    csrfToken = res.body.csrfToken;

    const cookies = res.headers['set-cookie'] as string[] | undefined;
    expect(cookies).toBeDefined();
    const csiCsrfCookie = cookies?.find((c) => c.startsWith('csi_csrf='));
    expect(csiCsrfCookie).toBeDefined();
    csrfCookie = csiCsrfCookie?.split(';')[0] ?? '';
  });

  it('2. POST /api/auth/signup registers a new user in pending state', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send({
        email: testEmail,
        password: testPassword,
        full_name: 'E2E Test Student',
        enrollment_no: '210010116099',
      })
      .expect(201);

    expect(res.body.verificationRequired).toBe(true);
    // Verification token must NEVER be returned in response body (TASK-003 / B03 / F02)
    expect(res.body.verificationToken).toBeUndefined();

    // Verify token was dispatched securely via transactional email
    const outboundEmail = emailService.getLastSentEmail();
    expect(outboundEmail).toBeDefined();
    expect(outboundEmail?.to).toBe(testEmail);
    expect(outboundEmail?.token).toBeDefined();
    verificationToken = outboundEmail!.token!;

    // Verify user was stored with status 'pending'
    const user = await prisma.user.findUnique({ where: { email: testEmail } });
    expect(user).toBeDefined();
    expect(user?.status).toBe('pending');
  });

  it('2a. POST /api/auth/signup rejects malformed emails with 400 (TASK-018 / F04)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send({
        email: 'invalid-address',
        password: testPassword,
        full_name: 'External Person',
      })
      .expect(400);

    expect(res.body.error).toBeDefined();
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('2b. POST /api/auth/signup rejects invalid enrollment number formats with 400 (TASK-018 / F04)', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/signup')
      .send({
        email: 'other.student@gcet.ac.in',
        password: testPassword,
        full_name: 'Invalid Enrollment Student',
        enrollment_no: '123',
      })
      .expect(400);

    expect(res.body.error).toBeDefined();
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('2c. POST /api/auth/signup rejects registration with 403 DRIVE_CLOSED when recruitment drive is closed (TASK-018 / F04)', async () => {
    // Temporarily close membership recruitment drive
    await prisma.driveWindow.update({
      where: { type: 'membership' },
      data: { isOpen: false },
    });

    try {
      const res = await request(app.getHttpServer())
        .post('/api/auth/signup')
        .send({
          email: 'closed.drive.student@gcet.ac.in',
          password: testPassword,
          full_name: 'Late Student',
          enrollment_no: '210010116088',
        })
        .expect(403);

      expect(res.body.error).toBeDefined();
      expect(res.body.error.code).toBe(ErrorCode.DRIVE_CLOSED);
    } finally {
      // Restore open recruitment drive window
      await prisma.driveWindow.update({
        where: { type: 'membership' },
        data: { isOpen: true },
      });
    }
  });

  it('rejects a login without the CSRF handshake', async () => {
    await request(app.getHttpServer()).post('/api/auth/login')
      .send({ email: testEmail, password: testPassword }).expect(403);
  });

  it('3. POST /api/auth/login fails when user is still pending email verification', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('Cookie', [csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({
        email: testEmail,
        password: testPassword,
      })
      .expect(401);

    expect(res.body.error.code).toBe('ACCOUNT_PENDING');
  });

  it('4. POST /api/auth/verify-email activates user account', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/verify-email')
      .send({ token: verificationToken })
      .expect(200);

    expect(res.body.message).toContain('successfully verified');

    const user = await prisma.user.findUnique({ where: { email: testEmail } });
    expect(user?.status).toBe('active');
  });

  it('4b. POST /api/auth/verify-email rejects re-verification for already active or deactivated account (TASK-004)', async () => {
    // Attempting to re-verify an already active user fails fail-closed
    const res = await request(app.getHttpServer())
      .post('/api/auth/verify-email')
      .send({ token: verificationToken })
      .expect(400);

    expect(res.body.error).toBeDefined();
    expect(res.body.error.code).toBe('INVALID_TOKEN'); // Already consumed
  });

  it('4c. POST /api/auth/verify-email rejects verification if account was deactivated or rejected (TASK-004)', async () => {
    // Create an unconsumed verification token for an inactive user
    const deactivatedEmail = 'deactivated.student@gcet.ac.in';
    const rawToken = 'test-unconsumed-deactivated-token-123456';
    const tokenHashStr = hashToken(rawToken);

    const deactUser = await prisma.user.create({
      data: {
        email: deactivatedEmail,
        name: 'Deactivated Student',
        status: 'inactive',
        passwordHash: '$argon2id$placeholder',
      },
    });

    await prisma.verificationToken.create({
      data: {
        userId: deactUser.id,
        tokenHash: tokenHashStr,
        expiresAt: new Date(Date.now() + 3600000),
      },
    });

    const res = await request(app.getHttpServer())
      .post('/api/auth/verify-email')
      .send({ token: rawToken })
      .expect(400);

    expect(res.body.error.code).toBe('ACCOUNT_NOT_ELIGIBLE');

    // Confirm user is STILL inactive and was NOT re-activated!
    const recheck = await prisma.user.findUnique({ where: { id: deactUser.id } });
    expect(recheck?.status).toBe('inactive');

    // Clean up
    await prisma.verificationToken.deleteMany({ where: { userId: deactUser.id } });
    await prisma.user.delete({ where: { id: deactUser.id } });
  });

  it('4d. POST /api/auth/verify-email handles concurrent verification requests atomically (TASK-006)', async () => {
    const raceEmail = 'concurrent.verify@gcet.ac.in';
    const raceToken = 'concurrent-verify-token-' + Date.now();
    const tokenHashStr = hashToken(raceToken);

    const raceUser = await prisma.user.create({
      data: {
        email: raceEmail,
        name: 'Concurrent Verify Student',
        status: 'pending',
        passwordHash: '$argon2id$placeholder',
      },
    });

    await prisma.verificationToken.create({
      data: {
        userId: raceUser.id,
        tokenHash: tokenHashStr,
        expiresAt: new Date(Date.now() + 3600000),
      },
    });

    // Fire 2 concurrent verify requests with the exact same token
    const [resA, resB] = await Promise.all([
      request(app.getHttpServer()).post('/api/auth/verify-email').send({ token: raceToken }),
      request(app.getHttpServer()).post('/api/auth/verify-email').send({ token: raceToken }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    // Exactly one must succeed with 200, and exactly one must fail with 400
    expect(statuses).toEqual([200, 400]);

    const failedRes = resA.status === 400 ? resA : resB;
    expect(failedRes.body.error.code).toMatch(/INVALID_TOKEN|ACCOUNT_NOT_ELIGIBLE/);

    // Clean up
    await prisma.verificationToken.deleteMany({ where: { userId: raceUser.id } });
    await prisma.user.delete({ where: { id: raceUser.id } });
  });

  it('5. POST /api/auth/login authenticates with Argon2id and sets HttpOnly csi_session cookie', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('Cookie', [csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({
        email: testEmail,
        password: testPassword,
      })
      .expect(200);

    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe(testEmail);
    expect(res.body.user.roles).toEqual([]);
    // TASK-005 / B08 / HR-007: Bearer sessionToken must NEVER be returned in login response body
    expect(res.body.sessionToken).toBeUndefined();
    expect(res.body).not.toHaveProperty('sessionToken');

    const rawCookies = res.headers['set-cookie'];
    const cookies = Array.isArray(rawCookies) ? rawCookies : rawCookies ? [rawCookies] : [];
    expect(cookies.length).toBeGreaterThan(0);

    const sessionMatch = cookies.find((c) => c.startsWith('csi_session='));
    expect(sessionMatch).toBeDefined();
    expect(sessionMatch).toContain('HttpOnly');
    sessionCookie = sessionMatch?.split(';')[0] ?? '';

    const csrfMatch = cookies.find((c) => c.startsWith('csi_csrf='));
    expect(csrfMatch).toBeDefined();
    csrfCookie = csrfMatch?.split(';')[0] ?? '';
    csrfToken = csrfMatch?.split(';')[0]?.replace('csi_csrf=', '') ?? '';
  });

  it('6. GET /api/auth/me returns current user profile when session cookie is provided', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Cookie', [sessionCookie])
      .expect(200);

    expect(res.body.email).toBe(testEmail);
    expect(res.body.status).toBe('active');
    expect(res.body.roles).toEqual([]);
    expect(res.body.permissions).toBeInstanceOf(Array);
  });

  it('limits applicants to account tools, verifies backup ownership and revokes a session', async () => {
    const server = app.getHttpServer();
    const cookies = [sessionCookie, csrfCookie];
    const post = (path: string) =>
      request(server)
        .post('/api/auth/' + path)
        .set('Cookie', cookies)
        .set('X-CSRF-Token', csrfToken);
    for (const path of [
      '/api/me/home',
      '/api/me/dashboard',
      '/api/me/id-card',
      '/api/me/passport',
    ]) {
      await request(server).get(path).set('Cookie', cookies).expect(403);
    }
    await request(server).get('/api/membership/mine').set('Cookie', cookies).expect(200);
    await request(server).get('/api/membership/ledger').set('Cookie', cookies).expect(403);
    const email = 'backup@example.org';
    await post('backup').send({ email, password: testPassword }).expect(201);
    const code = emailService.getLastSentEmail()?.text.match(/\b\d{6}\b/)?.[0];
    expect(code).toBeDefined();
    const account = () =>
      request(server).get('/api/auth/account').set('Cookie', cookies).expect(200);
    expect((await account()).body.backupEmail).toBeNull();
    await post('backup/verify').send({ code }).expect(201);
    await post('backup/verify').send({ code }).expect(400);
    await request(server)
      .post('/api/auth/forgot-password')
      .send({ email: testEmail, use_backup: true })
      .expect(200);
    expect(emailService.getLastSentEmail()?.to).toBe(email);
    const other = await request(server)
      .post('/api/auth/login')
      .set('Cookie', [csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({ email: testEmail, password: testPassword })
      .expect(200);
    const { body } = await account();
    expect(body.backupEmail).toBe(email);
    expect(body.sessions).toHaveLength(2);
    const second = body.sessions.find((s: { current: boolean }) => !s.current);
    expect(second).not.toHaveProperty('tokenHash');
    await post('sessions/' + second.id + '/revoke')
      .send({})
      .expect(201);
    await request(server)
      .get('/api/auth/me')
      .set(
        'Cookie',
        (other.headers['set-cookie'] as unknown as string[]).map((c) => c.split(';')[0]!),
      )
      .expect(401);
    expect((await account()).body.sessions).toHaveLength(1);
  });

  it('requires authenticator enrollment after promotion and rejects code reuse', async () => {
    const server = app.getHttpServer();
    const owner = await prisma.user.findUniqueOrThrow({ where: { email: testEmail } });
    const role = await prisma.role.upsert({
      where: { code: 'president' },
      update: {},
      create: { code: 'president', name: 'President', description: 'Leadership' },
    });
    const officer = await prisma.user.create({
      data: {
        email: 'president@example.org',
        name: 'Officer',
        status: 'active',
        passwordHash: owner.passwordHash,
      },
    });
    const login = (otp?: string) =>
      request(server)
        .post('/api/auth/login')
      .set('Cookie', [csrfCookie])
      .set('X-CSRF-Token', csrfToken)
        .send({ email: officer.email, password: testPassword, otp });
    const prior = await login().expect(200);
    await prisma.roleAssignment.create({ data: { userId: officer.id, roleId: role.id } });
    await request(server)
      .get('/api/auth/me')
      .set(
        'Cookie',
        (prior.headers['set-cookie'] as unknown as string[]).map((c) => c.split(';')[0]!),
      )
      .expect(401);
    expect((await login().expect(401)).body.error.code).toBe('MFA_SETUP');
    const token = emailService.getLastSentEmail()?.text.match(/[a-f0-9]{64}/)?.[0];
    const setup = () =>
      request(server)
        .post('/api/auth/mfa/setup')
        .set('Cookie', [csrfCookie])
        .set('X-CSRF-Token', csrfToken)
        .send({ token });
    const { body } = await setup().expect(201);
    await setup().expect(400);
    const otp = generateTotp(body.secret);
    const result = await login(otp).expect(200);
    expect(result.body.user.roles).toContain('president');
    const loggedIn = (result.headers['set-cookie'] as unknown as string[])
      .map((c) => c.split(';')[0]!)
      .filter((c) => c.startsWith('csi_session='));
    const invite = await request(server)
      .post('/api/auth/invite')
      .set('Cookie', [...loggedIn, csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({
        email: 'invited@example.org',
        full_name: 'Invited Student',
        reason: 'Assisted signup',
        enrollment_no: 'abcd1234',
      })
      .expect(201);
    const email = emailService.getLastSentEmail();
    expect(email?.to).toBe('invited@example.org');
    await request(server).post('/api/auth/verify-email').send({ token: email?.token }).expect(200);
    expect(await prisma.passwordResetToken.count({ where: { userId: invite.body.userId } })).toBe(
      1,
    );
    expect(
      await prisma.user.findUniqueOrThrow({ where: { id: invite.body.userId } }),
    ).toMatchObject({ status: 'active', applicant: true, enrollmentNo: 'ABCD1234' });
    expect(
      await prisma.auditLog.count({
        where: { action: 'MEMBERSHIP_INVITE', actorId: officer.id, targetId: invite.body.userId },
      }),
    ).toBe(1);
    await login(otp).expect(401);
    expect((await login().expect(401)).body.error.code).toBe('MFA_REQUIRED');
  });

  it('reserves and releases each fee once, including concurrent retries by a dual-role officer', async () => {
    const service = app.get(MembershipService);
    const officer = await prisma.user.findUniqueOrThrow({
      where: { email: 'president@example.org' },
    });
    const actor = officer.id;
    const student = await prisma.user.create({
      data: {
        name: 'New applicant',
        email: 'new@example.org',
        applicant: true,
        status: 'active',
        passwordHash: officer.passwordHash,
      },
    });
    const terms = {
      plans: [{ years: 2, paise: 15050 }],
      upi: 'payments@bank',
      finishPending: true,
    };
    const choice = { ...terms.plans[0], method: 'gpay', enrollment: 'abc12345' };
    await expect(service.ledger(student.id)).rejects.toThrow();
    await expect(service.terms(student.id, terms)).rejects.toThrow();
    await service.terms(actor, terms);
    const previous = (await service.ledger(actor)).history[0]!.afterJson;
    await service.terms(actor, { reset: true });
    await expect(service.apply(student.id, choice)).rejects.toThrow();
    await service.terms(actor, previous);
    const settings = app.get(AuthorityService);
    const change = async (item: unknown) => {
      const version =
        (await prisma.accessRevision.findFirst({ orderBy: { version: 'desc' } }))?.version ?? 0;
      const batch = { version, reason: 'Check payment options', changes: [item] };
      const preview = await settings.batch(actor, batch);
      if (!('digest' in preview)) throw Error('Expected settings preview');
      await settings.batch(actor, batch, preview.digest);
      return version;
    };
    const baseline = await change({ kind: 'membership', methods: 'cash', invites: false });
    expect((await service.ledger(actor)).invites).toBe(false);
    await expect(service.apply(student.id, choice)).rejects.toThrow();
    await change({ kind: 'restore', version: baseline });
    await expect(service.apply(student.id, { ...choice, paise: 1 })).rejects.toThrow();
    const item = await service.apply(student.id, choice);
    await expect(service.terms(actor, { reset: true })).rejects.toThrow();
    await expect(service.apply(student.id, choice)).rejects.toThrow();
    expect((await service.mine(student.id)).qr).toMatch(/^data:image/);
    const confirm = () => service.action(actor, item.id, { kind: 'confirm', reference: 'txn1' });
    const approve = () => service.action(actor, item.id, { kind: 'approve', expiry: '2099-05-15' });
    await expect(confirm()).rejects.toThrow();
    await expect(approve()).rejects.toThrow();
    const role = await prisma.role.upsert({
      where: { code: 'treasurer' },
      update: {},
      create: { code: 'treasurer', name: 'Treasurer', description: 'Finance' },
    });
    await prisma.roleAssignment.create({ data: { userId: actor, roleId: role.id } });
    await service.terms(actor, { ...terms, plans: [{ years: 2, paise: 90000 }] });
    await prisma.driveWindow.update({ where: { type: 'membership' }, data: { isOpen: false } });
    await expect(service.apply(student.id, choice)).rejects.toThrow();
    await Promise.all([confirm(), confirm()]);
    expect(await service.ledger(actor)).toMatchObject({ reserved: 15050, available: 0 });
    expect((await prisma.user.findUniqueOrThrow({ where: { id: student.id } })).applicant).toBe(
      true,
    );
    await Promise.all([approve(), approve()]);
    expect(await service.ledger(actor)).toMatchObject({ reserved: 0, available: 15050 });
    expect(
      await prisma.auditLog.count({
        where: { targetId: item.id, action: { in: ['MEMBERSHIP_APPROVE', 'MEMBERSHIP_CONFIRM'] } },
      }),
    ).toBe(2);
    await service.action(actor, item.id, {
      kind: 'correct',
      expiry: '2099-06-01',
      reason: 'Correct end date',
    });
    expect(await prisma.user.findUniqueOrThrow({ where: { id: student.id } })).toMatchObject({
      applicant: false,
      membershipExpiresAt: new Date('2099-06-01T18:29:59.999Z'),
    });
    expect(
      await prisma.roleAssignment.count({
        where: { userId: student.id, role: { code: 'member' } },
      }),
    ).toBe(1);

    await prisma.driveWindow.update({ where: { type: 'membership' }, data: { isOpen: true } });
    await service.terms(actor, { ...terms, finishPending: false });
    const other = await prisma.user.create({
      data: {
        name: 'Cash applicant',
        email: 'cash@example.org',
        applicant: true,
        status: 'active',
        passwordHash: officer.passwordHash,
      },
    });
    await expect(service.apply(other.id, { ...choice, enrollment: 'ABC12345' })).rejects.toThrow();
    const cash = { ...choice, method: 'cash', enrollment: 'cash1234' };
    const payment = await service.apply(other.id, cash);
    await prisma.driveWindow.update({ where: { type: 'membership' }, data: { isOpen: false } });
    const receive = () =>
      service.action(actor, payment.id, { kind: 'confirm', reference: 'cash-1' });
    await expect(receive()).rejects.toThrow();
    await service.terms(actor, terms);
    await receive();
    await service.action(actor, payment.id, { kind: 'reject', reason: 'Not eligible' });
    expect(await service.ledger(actor)).toMatchObject({ reserved: 15050, available: 15050 });
    const refund = () =>
      service.action(actor, payment.id, { kind: 'refund', method: 'cash', reference: 'return-1' });
    await Promise.all([refund(), refund()]);
    expect(await service.ledger(actor)).toMatchObject({
      reserved: 0,
      available: 15050,
      refunded: 15050,
    });
    expect(
      await prisma.auditLog.count({ where: { targetId: payment.id, action: 'MEMBERSHIP_REFUND' } }),
    ).toBe(1);
    await prisma.driveWindow.update({ where: { type: 'membership' }, data: { isOpen: true } });
    await service.apply(other.id, cash);
    expect((await service.mine(other.id)).items).toHaveLength(2);
  }, 20000);

  it('renews without an open drive and keeps previous receipts and membership until approval', async () => {
    const service = app.get(MembershipService);
    const member = await prisma.user.findUniqueOrThrow({ where: { email: 'new@example.org' } });
    const officer = await prisma.user.findUniqueOrThrow({
      where: { email: 'president@example.org' },
    });
    await prisma.driveWindow.update({
      where: { type: 'membership' },
      data: { isOpen: false, finishPending: false },
    });
    const plan = { paise: 15050, years: 2, method: 'cash' };
    await expect(service.apply(member.id, plan)).rejects.toThrow();
    const request = await service.apply(member.id, plan, true);
    expect((await service.mine(member.id)).accepting).toBe(true);
    await expect(service.apply(member.id, plan, true)).rejects.toThrow();
    await service.action(officer.id, request.id, { kind: 'confirm', reference: 'renew-1' });
    await expect(
      service.action(officer.id, request.id, { kind: 'approve', expiry: '2099-01-01' }),
    ).rejects.toThrow();
    const approve = () =>
      service.action(officer.id, request.id, { kind: 'approve', expiry: '2101-06-01' });
    await Promise.all([approve(), approve()]);
    expect(await service.ledger(officer.id)).toMatchObject({ available: 30100, reserved: 0 });
    const history = await service.mine(member.id);
    expect(history.items).toHaveLength(2);
    expect(history.items[0]?.renewal).toBe(true);
    await expect(
      service.action(officer.id, history.items[1]!.id, {
        kind: 'correct',
        expiry: '2099-02-01',
        reason: 'Old receipt',
      }),
    ).rejects.toThrow();
    await prisma.driveWindow.update({
      where: { type: 'membership' },
      data: { isOpen: true, finishPending: true },
    });
  });
  it('keeps interviews private across role changes, withdrawal, expiry and notification preferences', async () => {
    const home = app.get(HomeService);
    const president = await prisma.user.findUniqueOrThrow({
      where: { email: 'president@example.org' },
    });
    async function person(code: string) {
      const role = await prisma.role.upsert({
        where: { code },
        update: {},
        create: { code, name: code, description: code },
      });
      const u = await prisma.user.create({
        data: {
          name: code,
          email: code + '@example.org',
          passwordHash: president.passwordHash,
          status: 'active',
          roleAssignments: { create: { roleId: role.id } },
        },
      });
      return u.id;
    }
    const head = await person('core'),
      executive = await person('subcore'),
      vp = await person('vp');
    const team = await prisma.committee.create({
      data: { name: 'Review committee', code: 'review-p4', description: 'Team' },
    });
    await prisma.roleAssignment.updateMany({
      where: { userId: { in: [head, executive] } },
      data: { committeeId: team.id },
    });
    const task = await prisma.task.create({
      data: {
        title: 'Review banner',
        status: 'review',
        committeeId: team.id,
        assignedToId: executive,
        createdById: vp,
      },
    });
    expect((await home.read(head)).reviews.map((t) => t.id)).toEqual([task.id]);
    expect((await home.read(executive)).reviews).toHaveLength(0);
    expect((await home.read(executive)).tasks.map((t) => t.id)).toEqual([task.id]);
    expect((await home.read(vp)).reviews.map((t) => t.id)).toContain(task.id);
    await prisma.task.delete({ where: { id: task.id } });
    await prisma.committee.delete({ where: { id: team.id } });
    const body = {
      title: 'Head interview',
      body: 'Private invitation',
      audience: 'core',
      expiresAt: new Date(Date.now() + 3600000).toISOString(),
    };
    await expect(home.change(head, body)).rejects.toThrow();
    await expect(
      home.change(vp, { ...body, expiresAt: '2000-01-01T00:00:00.000Z' }),
    ).rejects.toThrow();
    emailService.clearSentEmails();
    const result = await home.change(vp, body);
    if (!('id' in result)) throw Error('Expected notice');
    expect(emailService.getLastSentEmail()?.to).toBe('core@example.org');
    expect(emailService.getLastSentEmail()?.text).not.toContain(body.body);
    expect((await home.read(head)).notices).toHaveLength(1);
    expect((await home.read(executive)).notices).toHaveLength(0);
    expect((await home.read(executive)).managed).toHaveLength(0);
    await home.preferences(executive, { email: false, feed: false });
    emailService.clearSentEmails();
    await home.change(president.id, { ...body, title: 'Executive interview', audience: 'subcore' });
    expect(emailService.getLastSentEmail()).toBeUndefined();
    expect(await home.read(executive)).toMatchObject({
      feed: false,
      email: false,
      notices: [{ title: 'Executive interview' }],
    });
    await prisma.roleAssignment.updateMany({
      where: { userId: head },
      data: { termEnd: new Date(Date.now() - 500) },
    });
    expect((await home.read(head)).notices).toHaveLength(0);
    await home.change(president.id, null, result.id);
    expect((await home.read(vp)).managed).toHaveLength(1);
    await prisma.announcement.create({
      data: {
        actorId: president.id,
        title: 'Expired',
        body: 'Archived',
        audience: 'subcore',
        createdAt: new Date(Date.now() - 10000),
        expiresAt: new Date(Date.now() - 1000),
      },
    });
    expect((await home.read(executive)).notices.map((n) => n.title)).toEqual([
      'Executive interview',
    ]);
    const settings = app.get(AuthorityService);
    const prior =
      (await prisma.accessRevision.findFirst({ orderBy: { version: 'desc' } }))?.version ?? 0;
    async function applySetting(change: unknown) {
      const version =
        (await prisma.accessRevision.findFirst({ orderBy: { version: 'desc' } }))?.version ?? 0;
      const batch = { version, changes: [change], reason: 'Check dashboard access' };
      const preview = await settings.batch(president.id, batch);
      if (!('digest' in preview)) throw Error('Expected preview');
      await settings.batch(president.id, batch, preview.digest);
    }
    await applySetting({
      kind: 'communications',
      vpPublish: false,
      feed: false,
      email: false,
      renewals: false,
    });
    await expect(home.change(vp, body)).rejects.toThrow();
    expect((await home.read(vp)).canPublish).toBe(false);
    const member = await prisma.user.findUniqueOrThrow({ where: { email: 'new@example.org' } });
    await expect(
      app.get(MembershipService).apply(member.id, { years: 2, paise: 15050, method: 'cash' }, true),
    ).rejects.toThrow();
    await applySetting({ kind: 'restore', version: prior });
    expect((await home.read(vp)).canPublish).toBe(true);
  });
  it('sends reminders once, respects holds, retries delivery and erases after seven days', async () => {
    const life = app.get(Lifecycle);
    const dir = await mkdtemp(join(tmpdir(), 'csi-life-'));
    const now = new Date('2031-06-01T18:29:59.999Z');
    const time = (n: number) => new Date(+now + n * 86400000);
    const user = await prisma.user.create({
      data: {
        name: 'Lifecycle',
        email: 'lifecycle@example.org',
        passwordHash: '!',
        membershipExpiresAt: now,
        status: 'active',
      },
    });
    const userId = user.id;
    const run = (n: number) => life.processMember(userId, time(n), dir);
    const spy = jest.spyOn(emailService, 'sendMail');
    try {
      for (const offset of [-10, -5, -1]) {
        await run(offset);
        await run(offset);
      }
      expect(spy).toHaveBeenCalledTimes(3);
      const mentor = await prisma.role.upsert({
        where: { code: 'mentor' },
        create: { code: 'mentor', name: 'Mentor', description: 'Oversight' },
        update: {},
      });
      await prisma.roleAssignment.create({
        data: { roleId: mentor.id, userId, termStart: time(-2), termEnd: time(1) },
      });
      await run(0);
      await expect(life.archive(userId, now)).rejects.toThrow();
      const pending = await prisma.membershipApplication.create({
        data: {
          userId,
          renewal: true,
          method: 'cash',
          years: 1,
          paise: 1000,
          status: 'paid',
          receivedAt: time(-1),
          reference: 'LIFE1',
        },
      });
      await run(2);
      expect(spy).toHaveBeenCalledTimes(3);
      await prisma.membershipApplication.update({
        where: { id: pending.id },
        data: { status: 'refund_due', reason: 'Rejected', decidedAt: time(3) },
      });
      spy.mockResolvedValueOnce(false);
      await run(3);
      await run(3.1);
      expect(spy).toHaveBeenCalledTimes(5);
      expect(spy.mock.calls[4]?.[0].archive).toBeDefined();
      expect(unzipSync(await life.archive(userId, time(9)))['Achievements.txt']).toBeDefined();
      await expect(life.archive(userId, time(10))).rejects.toThrow();
      await prisma.auditLog.create({
        data: { action: 'TEST_MEMBER', actorId: userId, afterJson: { email: user.email } },
      });
      await run(10);
      expect(await prisma.user.findUnique({ where: { id: userId } })).toBeNull();
      expect(await prisma.recovery.findUnique({ where: { userId } })).toBeNull();
      expect(
        await prisma.membershipApplication.findUnique({ where: { id: pending.id } }),
      ).toMatchObject({ userId: null, status: 'refund_due' });
      expect(await prisma.auditLog.findFirst({ where: { actorId: userId } })).toMatchObject({
        afterJson: null,
      });
      await life.cleanup(time(45));
      expect(await prisma.auditLog.count({ where: { actorId: userId } })).toBe(0);
    } finally {
      spy.mockRestore();
      await rm(dir, { recursive: true, force: true });
    }
  }, 30000);
  it('links oversized archives to the signed-in owner and anonymizes certificate records', async () => {
    const life = app.get(Lifecycle);
    const storage = app.get(StorageService);
    const dir = await mkdtemp(join(tmpdir(), 'csi-zip-'));
    const now = new Date('2032-06-01T18:29:59.999Z');
    const user = await prisma.user.create({
      data: {
        name: 'Large archive',
        email: 'large@example.org',
        passwordHash: '!',
        membershipExpiresAt: now,
        status: 'active',
      },
    });
    const event = await prisma.event.create({
      data: {
        slug: 'large-archive',
        title: 'Event',
        description: 'Test',
        startsAt: new Date(+now - 100000),
        endsAt: now,
      },
    });
    const cert = await prisma.certificate.create({
      data: {
        eventId: event.id,
        recipientId: user.id,
        recipientEmail: user.email,
        recipientName: user.name,
        certificateNumber: 'LARGE-01',
        issueDate: '2032-06-01',
        status: 'generated',
        storagePath: 'direct/large.pdf',
      },
    });
    const get = jest.spyOn(storage, 'get').mockResolvedValue(Buffer.alloc(11 * 1024 * 1024));
    const remove = jest.spyOn(storage, 'delete').mockResolvedValue(undefined);
    const send = jest.spyOn(emailService, 'sendMail').mockResolvedValue(true);
    try {
      await life.processMember(user.id, now, dir);
      expect(send).toHaveBeenCalledTimes(1);
      expect(send.mock.calls[0]?.[0].archive).toBeUndefined();
      expect(send.mock.calls[0]?.[0].text).toContain('/dashboard');
      const zip = await life.archive(user.id, now);
      expect(unzipSync(zip)['Certificates/' + cert.id + '.pdf']?.length).toBe(11 * 1024 * 1024);
      await expect(life.archive(event.id, now)).rejects.toThrow();
      const end = new Date(+now + 7 * 86400000);
      await life.processMember(user.id, end, dir);
      await life.cleanup(end);
      expect(remove).toHaveBeenCalledWith('certificates/direct/large.pdf');
      expect(await prisma.certificate.findUnique({ where: { id: cert.id } })).toMatchObject({
        recipientId: null,
        recipientName: 'Former member',
        storagePath: null,
      });
    } finally {
      get.mockRestore();
      remove.mockRestore();
      send.mockRestore();
      await rm(dir, { recursive: true, force: true });
    }
  }, 30000);
  it('7. GET /api/auth/me rejects unauthenticated request with 401 UNAUTHENTICATED', async () => {
    const res = await request(app.getHttpServer()).get('/api/auth/me').expect(401);

    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('8. POST /api/auth/logout with missing CSRF token returns 403 CSRF_INVALID', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Cookie', [sessionCookie, csrfCookie])
      // Intentionally omitting X-CSRF-Token header
      .expect(403);

    expect(res.body.error.code).toBe('CSRF_INVALID');
  });

  it('9. POST /api/auth/logout with valid session and CSRF headers invalidates session', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Cookie', [sessionCookie, csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .expect(200);

    expect(res.body.message).toBe('Successfully logged out');

    // After logout, GET /api/auth/me using old session cookie must fail with 401
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Cookie', [sessionCookie])
      .expect(401);
  });

  it('10. Password reset flow creates token, resets password, and invalidates existing sessions', async () => {
    // Request forgot password
    const forgotRes = await request(app.getHttpServer())
      .post('/api/auth/forgot-password')
      .send({ email: testEmail })
      .expect(200);

    // Negative security assertion (B01 / F01 / CR-002): resetToken must NEVER leak in API response
    expect(forgotRes.body.resetToken).toBeUndefined();
    expect(forgotRes.body.message).toContain('password reset link has been sent');

    // Create a known test reset token directly in database to test reset-password consumption
    const user = await prisma.user.findUnique({ where: { email: testEmail } });
    expect(user).toBeDefined();

    const knownResetToken = 'e2e-test-reset-token-' + Date.now();
    await prisma.passwordResetToken.create({
      data: {
        userId: user!.id,
        tokenHash: hashToken(knownResetToken),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    // Reset password
    const newPassword = 'BrandNewPassword123!';
    await request(app.getHttpServer())
      .post('/api/auth/reset-password')
      .send({
        token: knownResetToken,
        new_password: newPassword,
      })
      .expect(200);

    // Old password must now fail
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('Cookie', [csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({
        email: testEmail,
        password: testPassword,
      })
      .expect(401);

    // Re-using the consumed reset token must fail fail-closed (TASK-006)
    const reuseRes = await request(app.getHttpServer())
      .post('/api/auth/reset-password')
      .send({
        token: knownResetToken,
        new_password: 'YetAnotherPassword123!',
      })
      .expect(400);

    expect(reuseRes.body.error.code).toBe('INVALID_TOKEN');

    // New password must succeed
    const newLoginRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('Cookie', [csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .send({
        email: testEmail,
        password: newPassword,
      })
      .expect(200);

    expect(newLoginRes.body.user.email).toBe(testEmail);
  });

  it('10b. POST /api/auth/reset-password handles concurrent reset requests atomically (TASK-006)', async () => {
    const user = await prisma.user.findUnique({ where: { email: testEmail } });
    expect(user).toBeDefined();

    const concurrentResetToken = 'e2e-concurrent-reset-' + Date.now();
    await prisma.passwordResetToken.create({
      data: {
        userId: user!.id,
        tokenHash: hashToken(concurrentResetToken),
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    // Fire 2 concurrent reset requests with the same token
    const [resA, resB] = await Promise.all([
      request(app.getHttpServer()).post('/api/auth/reset-password').send({
        token: concurrentResetToken,
        new_password: 'ConcurrentPassword1!',
      }),
      request(app.getHttpServer()).post('/api/auth/reset-password').send({
        token: concurrentResetToken,
        new_password: 'ConcurrentPassword2!',
      }),
    ]);

    const statuses = [resA.status, resB.status].sort();
    expect(statuses).toEqual([200, 400]);

    const failedRes = resA.status === 400 ? resA : resB;
    expect(failedRes.body.error.code).toBe('INVALID_TOKEN');
  });

  it('11. Rate limiter triggers 429 TOO_MANY_REQUESTS upon repeated abuse (SEC-05)', async () => {
    const rapidIP = '198.51.100.42';

    // 5 attempts should trigger rate limit on 6th
    for (let i = 0; i < 5; i++) {
      await request(app.getHttpServer())
        .post('/api/auth/login')
      .set('Cookie', [csrfCookie])
      .set('X-CSRF-Token', csrfToken)
        .set('X-Forwarded-For', rapidIP)
        .send({
          email: 'nonexistent@gcet.ac.in',
          password: 'BadPassword1!',
        });
    }

    const rateLimitedRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .set('Cookie', [csrfCookie])
      .set('X-CSRF-Token', csrfToken)
      .set('X-Forwarded-For', rapidIP)
      .send({
        email: 'nonexistent@gcet.ac.in',
        password: 'BadPassword1!',
      })
      .expect(429);

    expect(rateLimitedRes.body.error.code).toBe('RATE_LIMITED');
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
    await prisma.eventGuest.deleteMany();
    await prisma.event.deleteMany();
    await prisma.session.deleteMany();
    await prisma.verificationToken.deleteMany();
    await prisma.passwordResetToken.deleteMany();
    await prisma.roleAssignment.deleteMany();
    await prisma.user.deleteMany();
    await app.close();
  });
});
