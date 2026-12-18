import { publicMetadata } from '@/lib/site-metadata';
import VerificationForm from './verification-form';

export const metadata = publicMetadata(
  '/verify',
  'Verify a document | CSI GCET SB',
  'Check a CSI GCET certificate or activity passport with its verification code.',
);

export default VerificationForm;
