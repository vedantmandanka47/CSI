import { OperationsPage } from '@/components/operations';
import { HandoverReview } from '@/components/handover';
export default function Page() {
  return (
    <OperationsPage memberFeedback title="Annual handover">
      <div className="handover-steps space-y-4">
        <HandoverReview />
      </div>
    </OperationsPage>
  );
}
