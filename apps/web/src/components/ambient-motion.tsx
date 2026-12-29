'use client';
import { usePathname } from 'next/navigation';
import { Pause, Play } from 'lucide-react';
import { useEffect, useState } from 'react';

export function MotionToggle({ hero = false }: { hero?: boolean }) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    const sync = () => setPaused(document.documentElement.hasAttribute('data-motion-paused'));
    sync();
    window.addEventListener('csi:motion', sync);
    return () => window.removeEventListener('csi:motion', sync);
  }, []);
  const Icon = paused ? Play : Pause;
  return (
    <button
      className={hero ? 'hero-motion' : 'ambient-toggle'}
      type="button"
      aria-label={paused ? 'Play background motion' : 'Pause background motion'}
      onClick={() => {
        document.documentElement.toggleAttribute('data-motion-paused', !paused);
        window.dispatchEvent(new Event('csi:motion'));
      }}
    >
      <Icon size={16} aria-hidden />
    </button>
  );
}

export function AmbientMotion() {
  const path = usePathname();
  if (path === '/') return null;
  const quiet =
    path.startsWith('/admin/') || path === '/dashboard' || path.startsWith('/workspaces');
  return (
    <div className="ambient" data-quiet={quiet}>
      <span aria-hidden="true" className="ambient-orbit">
        <i />
        <i />
      </span>
      <MotionToggle />
    </div>
  );
}
