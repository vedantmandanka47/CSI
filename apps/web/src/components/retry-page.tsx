'use client';
import { useState } from 'react';
import { Button } from './ui/button';

export function RetryPage() {
  const [checking, setChecking] = useState(false);
  return (
    <Button
      isLoading={checking}
      loadingText="Trying again…"
      onClick={() => {
        if (checking) return;
        setChecking(true);
        // Request the original URL again, including fresh server-rendered data.
        window.location.reload();
      }}
    >
      Try again
    </Button>
  );
}
