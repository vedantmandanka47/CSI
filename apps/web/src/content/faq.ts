export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
}

export const faqItems: FaqItem[] = [
  {
    id: 'who-can-join',
    question: 'Who is eligible to join the CSI GCET Student Branch?',
    answer:
      'Any student currently enrolled in an undergraduate or postgraduate engineering programme at G H Patel College of Engineering & Technology (GCET) is eligible to register during an active membership drive.',
    category: 'Membership',
  },
  {
    id: 'how-to-verify',
    question: 'How is membership verified against the college records?',
    answer:
      'Enter your enrollment number when creating an account so the branch can check it against the college roster. Account creation and membership approval are separate steps.',
    category: 'Verification',
  },
  {
    id: 'id-card-and-qr',
    question: 'How does the digital member ID card and attendance QR pass work?',
    answer:
      'Open your digital ID and show the QR code at the attendance desk. Keep the page open while the volunteer scans it.',
    category: 'Credentials',
  },
  {
    id: 'certificates',
    question: 'When and how are participation certificates issued?',
    answer:
      'For events that offer certificates, the organizing team checks attendance before issuing them. Use the code on a certificate to verify it online.',
    category: 'Certificates',
  },
  {
    id: 'password-reset',
    question: 'What should I do if I forget my password or credentials?',
    answer:
      'Choose “Forgot password?” on the sign-in page and enter the email address you used to create your account.',
    category: 'Security',
  },
];

