export const activities = [
  {
    id: 'workshops',
    title: 'Workshops & Labs',
    description:
      'Hands-on lab sessions covering full-stack development, Linux, and cloud deployment.',
    deliverables: ['Guided lab projects', 'Code reviews', 'Completion certificates'],
  },
  {
    id: 'sprints',
    title: 'Hackathons & Coding',
    description:
      'Team hackathons and coding contests focused on solving practical engineering problems.',
    deliverables: ['Working prototypes', 'Project demos', 'Merit awards'],
  },
  {
    id: 'keynotes',
    title: 'Tech Talks & Alumni',
    description: 'Guest sessions and career guidance from alumni engineers and industry speakers.',
    deliverables: ['System design talks', 'Career guidance', 'Live Q&A'],
  },
  {
    id: 'credentials',
    title: 'Verified Certificates',
    description:
      'Digital certificates and participation records for events, workshops, and committee roles.',
    deliverables: ['Digital ID & passport', 'QR verification', 'Downloadable PDFs'],
  },
] as const;
