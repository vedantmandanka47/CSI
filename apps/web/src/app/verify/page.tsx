import { publicMetadata } from '@/lib/site-metadata';
import VerificationForm from './verification-form';

export const metadata = publicMetadata(
  '/verify',
  'Verify a document | CSI GCET SB',
  'Verify a signed CSI GCET PDF or check an older certificate or activity passport by code.',
);

export default VerificationForm;
