import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <Card className="space-y-4">
        <p className="font-mono text-sm font-semibold text-primary">404</p>
        <h1 className="font-display text-2xl font-bold">Page not found</h1>
        <p className="text-sm text-text-muted">Check the address or choose a page below.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <ButtonLink href="/">Go home</ButtonLink>
          <ButtonLink href="/events" variant="secondary">Event calendar</ButtonLink>
        </div>
      </Card>
    </div>
  );
}
