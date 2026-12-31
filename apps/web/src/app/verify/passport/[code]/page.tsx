import { VerificationResult } from '@/components/verification-result';
export default async function Page({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return (
    <VerificationResult key={code} raw={code} title="Activity passport verification" passport />
  );
}
