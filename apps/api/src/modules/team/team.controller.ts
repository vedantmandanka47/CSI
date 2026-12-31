import {
  Body,
  Get,
  Param,
  ParseUUIDPipe,
  Controller,
  Post,
  StreamableFile,
  NotFoundException,
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { CurrentUser, PermissionCode, RoleCode } from '@csi/shared';
import { createHash, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { NoStore, Public, ReqUser, RequirePermission } from '../../common/decorators/index.js';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { lock as lockPresident } from '../admin/authority.service.js';
import { cardsSchema } from './directory.js';
import { cropSchema, maxBytes, portrait } from './portrait.js';

const draft = z
  .object({
    revision: z.number().int().nonnegative(),
    cards: cardsSchema,
    upload: z
      .object({
        id: z.string().uuid(),
        bytes: z
          .string()
          .max(4 * Math.ceil(maxBytes / 3))
          .base64(),
        crop: cropSchema,
      })
      .strict()
      .optional(),
    preview: z.string().length(64).optional(),
  })
  .strict();

@NoStore()
@Controller()
export class TeamController {
  constructor(private db: PrismaService) {}

  @Public()
  @Get('public/team')
  async list() {
    const row = await this.db.publicTeam.findUnique({ where: { id: 1 } });
    return { revision: row?.revision ?? 0, cards: cardsSchema.parse(row?.cards ?? []) };
  }

  @Public()
  @Get('public/team/photos/:id')
  async photo(@Param('id', ParseUUIDPipe) id: string) {
    const row = await this.db.teamPhoto.findUnique({ where: { id } });
    if (!row) throw new NotFoundException();
    return new StreamableFile(Buffer.from(row.data), { type: 'image/webp' });
  }

  @RequirePermission(PermissionCode.SETTINGS_EDIT)
  @Post('admin/team/preview')
  preview(@ReqUser() actor: CurrentUser, @Body() body: unknown) {
    return this.change(actor, body, false);
  }

  @RequirePermission(PermissionCode.SETTINGS_EDIT)
  @Post('admin/team')
  save(@ReqUser() actor: CurrentUser, @Body() body: unknown) {
    return this.change(actor, body, true);
  }

  private async change(actor: CurrentUser, body: unknown, save: boolean) {
    if (!actor.roles.includes(RoleCode.PRESIDENT)) throw new ForbiddenException();
    const result = draft.safeParse(body);
    if (!result.success)
      throw new BadRequestException('Check names, positions, committees and image size.');
    const { revision, cards, upload, preview } = result.data;
    const digest = createHash('sha256')
      .update(JSON.stringify({ actor: actor.id, revision, cards, upload }))
      .digest('hex');
    if (save && preview !== digest)
      throw new BadRequestException('Preview the current changes first.');
    const target = cards.find((c) => c.id === upload?.id);
    if (upload && !target) throw new BadRequestException();
    const image = upload
      ? await portrait(Buffer.from(upload.bytes, 'base64'), upload.crop).catch(() => {
          throw new BadRequestException(
            'Use a single JPEG, PNG or WebP up to 10 MB and 40 megapixels. Check crop size.',
          );
        })
      : null;
    return this.db.$transaction(async (tx) => {
      await lockPresident(tx, actor.id);
      const old = await tx.publicTeam.findUnique({ where: { id: 1 } });
      if (revision !== (old?.revision ?? 0))
        throw new ConflictException('Directory changed. Reload before editing.');
      const before = cardsSchema.parse(old?.cards ?? []);
      for (const card of cards) {
        if (card.photoId && before.find((c) => c.id === card.id)?.photoId !== card.photoId)
          throw new BadRequestException('Unknown photo.');
      }
      if (!save) return { preview: digest, photo: image?.data.toString('base64') };
      if (image && target) {
        target.photoId = randomUUID();
        await tx.teamPhoto.create({
          data: { id: target.photoId, data: new Uint8Array(image.data) },
        });
      }
      const next = { revision: revision + 1, cards };
      if (old) await tx.publicTeam.update({ where: { id: 1 }, data: next });
      else await tx.publicTeam.create({ data: { id: 1, ...next } });
      const unused = before.flatMap((c) =>
        c.photoId && !cards.some((n) => n.photoId === c.photoId) ? [c.photoId] : [],
      );
      if (unused.length) await tx.teamPhoto.deleteMany({ where: { id: { in: unused } } });
      await tx.auditLog.create({
        data: {
          actorId: actor.id,
          action: 'PUBLIC_TEAM_CHANGED',
          targetType: 'public_team',
          beforeJson: { revision, cards: before },
          afterJson: next,
        },
      });
      return next;
    });
  }
}
