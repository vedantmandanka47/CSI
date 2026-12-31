import { RetryPage } from '@/components/retry-page';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function NotFound() {
  return (
    <div className="public-feedback member-feedback mx-auto max-w-lg px-4 py-20 text-center">
      <Card className="space-y-4">
        <h1 className="font-display text-2xl font-bold">Page not found</h1>
        <p className="text-sm text-text-muted">
          Error 404. Check the address, or try again if this page was just published.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <RetryPage />
          <ButtonLink href="/" variant="secondary">
            Go home
          </ButtonLink>
          <ButtonLink href="/events" variant="secondary">
            Event calendar
          </ButtonLink>
        </div>
      </Card>
    </div>
  );
}
