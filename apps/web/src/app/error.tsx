'use client';

import { RetryPage } from '@/components/retry-page';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function ErrorBoundary() {
  return (
    <div className="public-feedback member-feedback mx-auto max-w-lg px-4 py-20 text-center">
      <Card className="space-y-4">
        <h1 className="font-display text-2xl font-bold">We couldn’t load this page</h1>
        <p role="alert" className="text-sm text-text-muted">
          Try again, or return to the homepage.
        </p>
        <div className="flex flex-wrap justify-center gap-3">
          <RetryPage />
          <ButtonLink href="/" variant="secondary">
            Go home
          </ButtonLink>
        </div>
      </Card>
    </div>
  );
}
