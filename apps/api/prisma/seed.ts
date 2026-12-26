import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Seeding roles and committees (Hard Rule 8: No demo users)...');

  // Seed system roles (Appendix A & B)
  const roles = [
    {
      code: 'admin',
      name: 'Retired administrator',
      description: 'Historical assignment only',
    },
    { code: 'mentor', name: 'Mentor', description: 'Read-only oversight for the incoming term' },
    {
      code: 'treasurer', name: 'Treasurer', description: 'Financial operations',
    },
    {
      code: 'president',
      name: 'President',
      description:
        'Student Branch President with executive oversight and administrative privileges',
    },
    {
      code: 'vp',
      name: 'Vice President',
      description:
        'Student Branch Vice President with executive oversight and administrative privileges',
    },
    {
      code: 'faculty',
      name: 'Faculty Advisor',
      description: 'Branch Faculty Advisor with read, dashboard, and export permissions',
    },
    {
      code: 'core',
      name: 'Core Committee Head',
      description:
        'Core Head with committee-level event, attendance, and asset management permissions',
    },
    {
      code: 'subcore',
      name: 'Sub-Core Executive',
      description: 'Sub-Core Executive with venue booking, workspace, and attendance operations',
    },
    {
      code: 'committee',
      name: 'Committee Member',
      description:
        'Committee Volunteer with workspace access, attendance scanning, and asset uploads',
    },
    {
      code: 'member',
      name: 'Registered Member',
      description:
        'Standard CSI GCET Student Branch member with dashboard, ID card, and registration access',
    },
  ];

  for (const role of roles) {
    await prisma.role.upsert({
      where: { code: role.code },
      update: {
        name: role.name,
        description: role.description,
      },
      create: role,
    });
  }
  console.log(`[OK] Seeded ${roles.length} roles.`);

  // Seed core committees (PE.md M15 & Appendix B)
  const committees = [
    {
      code: 'logistics',
      name: 'Logistics & Operations',
      description: 'Manages venue preparation, equipment checklists, and physical event setup',
    },
    {
      code: 'technical',
      name: 'Technical Committee',
      description:
        'Oversees technical infrastructure, software challenges, workshops, and lab operations',
    },
    {
      code: 'graphics',
      name: 'Design & Media',
      description: 'Produces digital posters, certificates, branding assets, and promotional media',
    },
    {
      code: 'documentation',
      name: 'Content & Documentation',
      description:
        'Records event reports, minutes, official correspondence, and post-event publications',
    },
    {
      code: 'pr',
      name: 'Public Relations',
      description:
        'Coordinates campus outreach, social media channels, sponsor communications, and inter-college relations',
    },
    {
      code: 'motion',
      name: 'Motion & Cinematography',
      description:
        'Captures event photography, produces aftermovies, reels, and video documentation',
    },
  ];

  for (const committee of committees) {
    await prisma.committee.upsert({
      where: { code: committee.code },
      update: {
        name: committee.name,
        description: committee.description,
      },
      create: committee,
    });
  }
  console.log(`[OK] Seeded ${committees.length} committees.`);

  // Seed default membership recruitment drive window (TASK-018)
  const oneYearFromNow = new Date();
  oneYearFromNow.setFullYear(oneYearFromNow.getFullYear() + 1);
  const oneMonthAgo = new Date();
  oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);

  await prisma.driveWindow.upsert({
    where: { type: 'membership' },
    update: {
      isOpen: true,
      opensAt: oneMonthAgo,
      closesAt: oneYearFromNow,
    },
    create: {
      type: 'membership',
      isOpen: true,
      opensAt: oneMonthAgo,
      closesAt: oneYearFromNow,
    },
  });
  console.log('[OK] Seeded default membership drive window.');

  console.log('Seeding complete.');
}

main()
  .catch((e) => {
    console.error('[ERROR] Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
