'use client';

import { useState } from 'react';
import { Pause, Play } from 'lucide-react';

export function HeroShapes() {
  const [paused, setPaused] = useState(false);
  return (
    <>
      <div className="hero-shapes" data-paused={paused} aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <button
        type="button"
        className="hero-motion"
        aria-label={paused ? 'Play background motion' : 'Pause background motion'}
        onClick={() => setPaused(!paused)}
      >
        {paused ? <Play size={16} aria-hidden /> : <Pause size={16} aria-hidden />}
      </button>
    </>
  );
}
