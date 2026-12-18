import { useSyncExternalStore } from 'react';
import { useSearchParams } from 'next/navigation';

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

export function useLinkToken() {
  const query = useSearchParams();
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => '',
  );
  return (new URLSearchParams(hash.slice(1)).get('token') ?? query.get('token') ?? '').trim();
}
