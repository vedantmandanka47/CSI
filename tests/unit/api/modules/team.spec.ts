import 'reflect-metadata';
import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { RoleCode, PermissionCode, type CurrentUser } from '@csi/shared';
import sharp from 'sharp';
import { DenyByDefaultGuard } from '../../../../apps/api/src/common/guards/deny-by-default.guard.js';
import { TeamController } from '../../../../apps/api/src/modules/team/team.controller.js';
import { cardsSchema } from '../../../../apps/api/src/modules/team/directory.js';
import { importTeam } from '../../../../apps/api/src/modules/team/import.js';
import { portrait, maxBytes } from '../../../../apps/api/src/modules/team/portrait.js';
import type { PrismaService } from '../../../../apps/api/src/infra/prisma/prisma.service.js';

describe('Public directory', () => {
  it.each(['member', 'vp', 'core', 'treasurer'])(
    'refuses %s even with a settings override',
    async (role) => {
      const actor = { roles: [role], permissions: [PermissionCode.SETTINGS_EDIT] } as CurrentUser;
      const team = new TeamController({} as PrismaService);
      for (const handler of [team.preview, team.save]) {
        const context = {
          getHandler: () => handler,
          getClass: () => TeamController,
          switchToHttp: () => ({ getRequest: () => ({ user: actor }) }),
        } as unknown as ExecutionContext;
        expect(() => new DenyByDefaultGuard(new Reflector()).canActivate(context)).toThrow(
          ForbiddenException,
        );
        await expect(handler.call(team, actor, {})).rejects.toThrow(ForbiddenException);
      }
    },
  );
  it('rechecks an active appointment inside the transaction', async () => {
    const tx = {
      $executeRaw: jest.fn(),
      roleAssignment: { findFirst: jest.fn().mockResolvedValue(null) },
    };
    const team = new TeamController({
      $transaction: (fn: (client: typeof tx) => unknown) => fn(tx),
    } as unknown as PrismaService);
    await expect(
      team.preview({ id: 'expired', roles: [RoleCode.PRESIDENT] } as CurrentUser, {
        revision: 0,
        cards: [],
      }),
    ).rejects.toThrow(ForbiddenException);
  });
  it('rejects extra fields and email addresses', () => {
    const entry = {
      id: 'ab38ad33-fc04-46bf-8671-5947e78cef74',
      name: 'Example',
      committee: 'Finance',
      position: 'Head',
      photoId: null,
    };
    expect(cardsSchema.safeParse([entry]).success).toBe(true);
    for (const extra of [
      { roles: [] },
      { year: 2 },
      { branch: 'test' },
      { name: 'n@example.test' },
    ])
      expect(cardsSchema.safeParse([{ ...entry, ...extra }]).success).toBe(false);
  });
  it('never reimports even if the editor removed every member', async () => {
    const db = {
      publicTeam: { findUnique: async () => ({ cards: [], revision: 4 }) },
    } as unknown as PrismaService;
    await expect(importTeam(db, 'missing', 'missing')).resolves.toMatch(/No changes/);
  });
  it('orients before cropping, strips metadata and rejects non-images and oversized inputs', async () => {
    const crop = { x: 0, y: 0, zoom: 1 };
    const input = await sharp({
      create: { width: 800, height: 600, channels: 3, background: 'white' },
    })
      .jpeg()
      .withMetadata({ orientation: 6 })
      .toBuffer();
    const { data } = await portrait(input, crop);
    const info = await sharp(data).metadata();
    expect(info).toMatchObject({ width: 600, height: 800, format: 'webp' });
    expect(info.exif ?? info.orientation ?? info.xmp ?? info.icc).toBeUndefined();
    await expect(portrait(Buffer.from('invalid'), crop)).rejects.toThrow();
    await expect(portrait(Buffer.alloc(maxBytes + 1), crop)).rejects.toThrow();
  });
});
