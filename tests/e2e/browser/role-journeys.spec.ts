import { test, expect, type Page } from '@playwright/test';
import { assertStrictTestDatabase } from '../../../apps/api/src/common/guards/test-db-guard.js';
import { PrismaClient } from '@prisma/client';
import { RoleCode, UserStatus } from '@csi/shared';
import { hashPassword } from '../../../apps/api/src/common/crypto/tokens.js';

const TEST_PASSWORD = 'PlaywrightUser123!';
const RUN_ID = Date.now();
const MEMBER_EMAIL = `pw.member.${RUN_ID}@gcet.ac.in`;
const ADMIN_EMAIL = `pw.admin.${RUN_ID}@gcet.ac.in`;
const SIGNUP_EMAIL = `pw.signup.${RUN_ID}@gcet.ac.in`;

async function signInViaUi(page: Page, email: string, password: string): Promise<void> {
  await page.goto('/login');
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await Promise.all([
    page.waitForURL((url) => url.pathname === '/' || url.pathname === '/dashboard', {
      timeout: 15_000,
    }),
    page.getByRole('button', { name: /sign in/i }).click(),
  ]);
}

test.describe('Browser E2E Role Journeys (TASK-061)', () => {
  const prisma = new PrismaClient();
  let memberUserId: string;
  let adminUserId: string;

  test.beforeAll(async () => {
    await assertStrictTestDatabase(prisma);
    const passwordHash = await hashPassword(TEST_PASSWORD);
    const [memberRole, adminRole] = await Promise.all([
      prisma.role.findUniqueOrThrow({ where: { code: RoleCode.MEMBER } }),
      prisma.role.findUniqueOrThrow({ where: { code: RoleCode.ADMIN } }),
    ]);

    const member = await prisma.user.create({
      data: {
        name: 'Playwright Member',
        email: MEMBER_EMAIL,
        passwordHash,
        enrollmentNo: `PW${String(RUN_ID).slice(-8)}1`,
        status: UserStatus.ACTIVE,
        roleAssignments: {
          create: {
            roleId: memberRole.id,
            termStart: new Date(Date.now() - 86_400_000),
          },
        },
      },
    });
    memberUserId = member.id;

    const admin = await prisma.user.create({
      data: {
        name: 'Playwright Admin',
        email: ADMIN_EMAIL,
        passwordHash,
        enrollmentNo: `PW${String(RUN_ID).slice(-8)}2`,
        status: UserStatus.ACTIVE,
        roleAssignments: {
          create: [
            { roleId: memberRole.id, termStart: new Date(Date.now() - 86_400_000) },
            { roleId: adminRole.id, termStart: new Date(Date.now() - 86_400_000) },
          ],
        },
      },
    });
    adminUserId = admin.id;
  });

  test.afterAll(async () => {
    if (!memberUserId) {
      await prisma.$disconnect();
      return;
    }
    await prisma.user
      .deleteMany({
        where: {
          OR: [
            { id: memberUserId },
            { id: adminUserId },
            { email: SIGNUP_EMAIL },
          ],
        },
      })
      .catch(() => undefined);
    await prisma.$disconnect();
  });

  test('1. Public landing, events, and verification pages render cleanly without uncaught errors', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page).toHaveTitle(/CSI/i);

    await page.goto('/events');
    await expect(page.locator('main')).toBeVisible();

    await page.goto('/verify');
    await expect(page.locator('main')).toBeVisible();

    expect(pageErrors).toEqual([]);
  });

  test('2. Member signup journey submits registration form on /register', async ({ page }) => {
    const session = page.waitForResponse((response) => response.url().endsWith('/api/auth/me'));
    await page.goto('/register');
    await session;
    await expect(page.locator('#fullName')).toHaveCount(1);

    await page.locator('#fullName').fill('Playwright Signup Student');
    await page.locator('#email').fill(SIGNUP_EMAIL);
    await page.locator('#enrollmentNo').fill(`PW${String(RUN_ID).slice(-8)}9`);
    await page.locator('#password').fill(TEST_PASSWORD);
    await page.locator('#confirmPassword').fill(TEST_PASSWORD);

    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page.getByText(/verification|registered|check your email/i).first()).toBeVisible({
      timeout: 15_000,
    });
  });

  test('3. Member login, dashboard, digital ID card, and passport/certificate view', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await signInViaUi(page, MEMBER_EMAIL, TEST_PASSWORD);

    await page.goto('/dashboard');
    await expect(
      page.getByRole('heading', { name: /^Dashboard$/i }),
    ).toBeVisible({ timeout: 15_000 });

    await page.goto('/id-card');
    await expect(page.getByText('Active member', { exact: true })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('heading', { name: 'Playwright Member', exact: true })).toBeVisible();

    await page.goto('/passport');
    await expect(page.getByRole('heading', { name: 'Activity passport', exact: true })).toBeVisible({
      timeout: 15_000,
    });

    expect(pageErrors).toEqual([]);
  });

  test('4. Admin login, member approvals, academic term rollover, and attendance scanner views', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await signInViaUi(page, ADMIN_EMAIL, TEST_PASSWORD);

    await page.goto('/admin/members');
    await expect(page.locator('main').first()).toBeVisible({ timeout: 15_000 });

    await page.goto('/admin/terms');
    await expect(page.locator('main').first()).toBeVisible({ timeout: 15_000 });

    await page.goto('/scanner');
    await expect(page.locator('main').first()).toBeVisible({ timeout: 15_000 });

    expect(pageErrors).toEqual([]);
  });
});
