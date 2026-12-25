import { OperationsPage } from '@/components/operations';
import { HandoverReview } from '@/components/handover';
export default function Page() {
  return (
    <OperationsPage title="Annual handover">
      <HandoverReview />
    </OperationsPage>
  );
}
