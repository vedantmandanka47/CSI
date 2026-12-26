import { Test, TestingModule } from '@nestjs/testing';
import { PublicService } from '../../../../../apps/api/src/modules/public/public.service.js';
import { PrismaService } from '../../../../../apps/api/src/infra/prisma/prisma.service.js';

describe('PublicService', () => {
  let service: PublicService;
  let prisma: {
    user: { count: jest.Mock };
    certificate: { count: jest.Mock };
    event: { count: jest.Mock };
    driveWindow: { findUnique: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      user: {
        count: jest.fn().mockResolvedValue(150),
      },
      certificate: { count: jest.fn().mockResolvedValue(7) },
      event: {
        count: jest.fn().mockResolvedValue(12),
      },
      driveWindow: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'drive-1',
          type: 'membership',
          opensAt: new Date(Date.now() - 86400000),
          closesAt: new Date(Date.now() + 86400000),
          isOpen: true, upi:'test@bank',plans:[{years:1,paise:10000}],finishPending:true,
        }),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PublicService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<PublicService>(PublicService);
  });

  it('returns valid status aggregates and membership drive info', async () => {
    const status = await service.getStatus();
    expect(status).toBeDefined();
    expect(status.aggregates.active_members).toBe(150);
    expect(status.aggregates.total_events).toBeGreaterThanOrEqual(0);
    expect(status.aggregates.certificates_issued).toBe(7);
    expect(prisma.certificate.count).toHaveBeenCalledWith({
      where: { status: 'generated', issuedAt: { not: null }, revokedAt: null },
    });
    expect(status.membership_drive.is_open).toBe(true);
    expect(typeof status.membership_drive.message).toBe('string');
  });

  it('returns zero for no issued certificates and closes a missing drive', async () => {
    prisma.certificate.count.mockResolvedValue(0);
    prisma.driveWindow.findUnique.mockResolvedValue(null);
    const status = await service.getStatus();
    expect(status.aggregates.certificates_issued).toBe(0);
    expect(status.membership_drive.is_open).toBe(false);
  });
});
