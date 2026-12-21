import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  ParseUUIDPipe,
  ForbiddenException,
  BadRequestException,
  ConflictException,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { z } from 'zod';
import { Prisma } from '@prisma/client';
import { CurrentUser } from '@csi/shared';
import { Authenticated, NoStore, ReqUser } from '../../common/decorators/index.js';
import { PrismaService } from '../../infra/prisma/prisma.service.js';
import { ledger, Statement } from './finance-ledger.js';
import { renderReport } from './finance-report.js';

type Tx = Prisma.TransactionClient;
const uuid = z.string().uuid(),
  reason = z
    .string()
    .trim()
    .min(3)
    .max(300)
    .refine((t) => !/[\p{Cc}]/u.test(t));
const command = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('submit'),
      id: uuid,
      kind: z.enum(['income', 'budget', 'expense', 'adjustment', 'pledge', 'receipt']),
      description: reason,
      paise: z.number().int().min(-1000000000).max(1000000000),
      eventId: uuid.optional(),
      originalId: uuid.optional(),
      file: z
        .string()
        .max(14000000)
        .regex(/^[a-zA-Z0-9+/]+={0,2}$/)
        .optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('review'),
      id: uuid,
      step: z.enum(['approve', 'reject', 'authorize']),
      reason: reason.optional(),
      overrun: z.number().int().positive().optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('close'),
      label: reason,
      available: z.number().int(),
      carry: z.boolean(),
      previous: uuid.nullable(),
    })
    .strict(),
]);
function bad(message: string): never {
  throw new BadRequestException(message);
}
function conflict(message = 'This entry changed. Refresh the ledger.'): never {
  throw new ConflictException(message);
}
function denied(): never {
  throw new ForbiddenException('A current finance appointment is required.');
}
async function rights(tx: Tx, actor: string) {
  const now = new Date();
  const appointments = await tx.roleAssignment.findMany({
    where: {
      userId: actor,
      termStart: { lte: now },
      OR: [{ termEnd: null }, { termEnd: { gt: now } }],
      user: { status: 'active', applicant: false },
    },
    include: { role: true, user: { select: { membershipExpiresAt: true } } },
  });
  const roles = appointments
    .filter(
      (a) =>
        a.role.code === 'mentor' || !a.user.membershipExpiresAt || a.user.membershipExpiresAt > now,
    )
    .map((a) => a.role.code);
  const president = roles.includes('president'),
    review = president || roles.includes('vp'),
    submit = roles.includes('treasurer'),
    detail = submit || review || roles.includes('faculty');
  if (!detail && !roles.includes('mentor')) denied();
  return { president, review, submit, detail };
}
function validateReceipt(base64: string) {
  const bytes = Buffer.from(base64, 'base64');
  if (bytes.length > 10 * 1024 * 1024 || bytes.toString('base64') !== base64)
    bad('Choose a receipt up to 10 MB.');
  const mime =
    bytes.subarray(0, 5).toString() === '%PDF-'
      ? 'application/pdf'
      : bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a'
        ? 'image/png'
        : bytes.subarray(0, 3).toString('hex') === 'ffd8ff'
          ? 'image/jpeg'
          : bad('Upload a PDF, PNG or JPEG receipt.');
  return { receipt: bytes, mime };
}
@NoStore()
@Authenticated()
@Controller('finance')
export class FinanceController {
  constructor(private db: PrismaService) {}
  @Get() async read(@ReqUser() user: CurrentUser) {
    return this.db.$transaction(
      async (tx) => {
        const access = await rights(tx, user.id);
        const l = await ledger(tx);
        const { rows, ...summary } = l.statement;
        if (!access.detail) return { access, summary };
        return {
          access,
          summary,
          carry: l.carry,
          periods: l.periods,
          events: l.events.map((e) => ({
            ...e,
            spent: l.spending.get(e.id) ?? 0,
            budget: l.budgets.get(e.id)?.paise ?? 0,
          })),
          entries: l.entries
            .map((e) => ({
              ...e,
              overrun: e.overrun === null ? null : Number(e.overrun),
              collected: l.paid.get(e.id) ?? 0,
              adjusted: e.paise + (l.corrections.get(e.id) ?? 0),
            }))
            .reverse(),
          fees: rows.filter((r) => r.kind === 'membership'),
        };
      },
      { isolationLevel: 'RepeatableRead' },
    );
  }
  @Post() async change(@ReqUser() user: CurrentUser, @Body() body: unknown) {
    const parsed = command.safeParse(body);
    if (!parsed.success) bad('Check the entry, amount and required fields.');
    const data = parsed.data,
      actor = user.id;
    return this.db.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(74281903)`;
      const access = await rights(tx, actor);
      if (
        data.action === 'submit'
          ? !access.submit
          : data.action === 'review'
            ? !access.review
            : !access.president
      )
        denied();
      const l = await ledger(tx),
        now = new Date();
      const audit = async (targetId: string, state: string, extra: Prisma.InputJsonObject = {}) => {
        await tx.auditLog.create({
          data: {
            actorId: actor,
            action: 'FINANCE_' + state.toUpperCase(),
            targetType: data.action === 'close' ? 'finance_period' : 'finance_entry',
            targetId,
            afterJson: {
              role: data.action === 'submit' ? 'treasurer' : access.president ? 'president' : 'vp',
              state,
              ...extra,
            },
          },
        });
        return { id: targetId, state };
      };
      if (data.action === 'close') {
        if (
          data.available !== l.statement.available ||
          data.carry !== l.carry ||
          data.previous !== (l.periods[0]?.id ?? null)
        )
          conflict();
        if (l.entries.some((e) => ['pending', 'overrun'].includes(e.state)))
          conflict('Resolve all finance requests before closing.');
        if (l.periods.some((p) => p.label === data.label)) conflict('Choose a unique period name.');
        const closed = await tx.financePeriod.create({
          data: {
            label: data.label,
            closedAt: now,
            carry: l.carry,
            statement: { ...l.statement, label: data.label },
          },
        });
        return audit(closed.id, 'closed', { available: data.available, carry: l.carry });
      }
      if (data.action === 'submit') {
        const { kind, id, description, paise } = data;
        if (
          l.entries.some((e) => e.id === id) ||
          (await tx.membershipApplication.count({ where: { id } }))
        )
          conflict('This request was already submitted.');
        if (!paise || (kind !== 'adjustment' && paise < 0)) bad('Enter a positive amount.');
        let eventId = data.eventId ?? null,
          originalId = data.originalId ?? null;
        if (eventId && !l.events.some((e) => e.id === eventId)) bad('Unknown event.');
        if (['expense', 'budget'].includes(kind) && !eventId) bad('Choose an event.');
        if (kind === 'expense' && !data.file) bad('An expense requires a receipt.');
        if (kind === 'expense' && !l.budgets.has(eventId!)) bad('Approve an event budget first.');
        if (kind === 'receipt' || kind === 'adjustment') {
          const source = originalId && l.originals.get(originalId);
          const fee =
            kind === 'adjustment' &&
            l.fees.find((f) => f.id === originalId && f.status === 'approved');
          if (
            !fee &&
            (!source ||
              (kind === 'receipt'
                ? source.kind !== 'pledge'
                : !['income', 'receipt', 'expense', 'pledge'].includes(source.kind)))
          )
            bad('Select an approved original.');
          if (source && source.kind === 'expense' && paise > 0 && !data.file)
            bad('An increase in spending requires a receipt.');
          eventId = source ? source.eventId : null;
        } else if (originalId) bad('Unexpected original.');
        if (kind === 'budget') {
          if (
            l.entries.some(
              (e) => e.kind === 'budget' && e.eventId === eventId && e.state === 'pending',
            )
          )
            conflict('Review the outstanding budget first.');
          originalId = l.budgets.get(eventId!)?.id ?? null;
        }
        await tx.financeEntry.create({
          data: {
            id,
            kind,
            description,
            paise,
            eventId,
            originalId,
            actor,
            ...(data.file ? validateReceipt(data.file) : {}),
          },
        });
        return audit(id, 'submitted', { kind, paise, eventId, originalId });
      }
      const e = l.entries.find((row) => row.id === data.id);
      if (!e) throw new NotFoundException();
      if (!['pending', 'overrun'].includes(e.state)) conflict();
      const decide = async (state: string, overrun: number | null = null) => {
        await tx.financeEntry.update({
          where: { id: e.id },
          data: { state, overrun, decision: data.reason ?? null, decidedAt: now, reviewer: actor },
        });
        return audit(e.id, state, { paise: e.paise, overrun, reason: data.reason ?? null });
      };
      if (data.step === 'reject') {
        if (!data.reason) bad('Explain the rejection.');
        return decide('rejected');
      }
      if ((e.state === 'overrun') !== (data.step === 'authorize')) conflict();
      const source = e.kind === 'adjustment' ? l.originals.get(e.originalId!) : e;
      const spent = l.spending.get(e.eventId ?? '') ?? 0;
      if (e.kind === 'budget' && e.paise < spent)
        bad('The budget cannot be lower than approved spending.');
      if (e.kind === 'adjustment') {
        const amount =
          source?.paise ??
          l.fees.find((f) => f.id === e.originalId && f.status === 'approved')?.paise;
        if (!amount || amount + (l.corrections.get(e.originalId!) ?? 0) + e.paise < 0)
          bad('An adjustment cannot reverse more than the original net amount.');
      }
      if (
        source?.kind === 'pledge' &&
        e.kind === 'adjustment' &&
        source.paise + (l.corrections.get(source.id) ?? 0) + e.paise < (l.paid.get(source.id) ?? 0)
      )
        bad('A commitment cannot fall below payments already received.');
      if (source?.kind === 'receipt') {
        const pledge = l.originals.get(source.originalId!);
        if (
          !pledge ||
          (l.paid.get(pledge.id) ?? 0) + e.paise >
            pledge.paise + (l.corrections.get(pledge.id) ?? 0)
        )
          bad('Received amount exceeds the commitment.');
      }
      const expense = source?.kind === 'expense';
      const effect = expense
        ? -e.paise
        : ['pledge', 'budget'].includes(source?.kind ?? '')
          ? 0
          : e.paise;
      if (effect < 0 && l.statement.available + effect < 0)
        conflict('Insufficient available funds. Reserved fees and pledges cannot be spent.');
      if (expense && e.paise > 0) {
        const limit = l.budgets.get(e.eventId!)?.paise;
        if (!limit) conflict('An approved event budget is required.');
        const overrun = Math.max(0, spent + e.paise - limit);
        if (overrun > 0) {
          if (data.step === 'approve' || Number(e.overrun) !== overrun)
            return decide('overrun', overrun);
          if (data.overrun !== overrun || !data.reason)
            bad('Confirm the exact overrun with a justification.');
          return decide('approved', overrun);
        }
      }
      return decide('approved');
    });
  }
  @Get('receipts/:id') async receipt(
    @ReqUser() user: CurrentUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    if (!(await rights(this.db, user.id)).detail) denied();
    const item = await this.db.financeEntry.findUnique({
      where: { id },
      select: { receipt: true, mime: true },
    });
    if (!item?.receipt || !item.mime) throw new NotFoundException();
    return new StreamableFile(item.receipt, {
      type: item.mime,
      disposition: 'attachment; filename="receipt-' + id + '.' + item.mime.split('/')[1] + '"',
    });
  }
  @Get('report/:format') async report(
    @ReqUser() user: CurrentUser,
    @Param('format') format: string,
    @Query('period') period?: string,
  ) {
    const statement = await this.db.$transaction(
      async (tx) => {
        if (!(await rights(tx, user.id)).detail) denied();
        if (!period) return (await ledger(tx)).statement;
        if (!uuid.safeParse(period).success) bad('Unknown period.');
        const row = await tx.financePeriod.findUnique({ where: { id: period } });
        if (!row) throw new NotFoundException();
        return row.statement as unknown as Statement;
      },
      { isolationLevel: 'RepeatableRead' },
    );
    return renderReport(statement, format);
  }
}
