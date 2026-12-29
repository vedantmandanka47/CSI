'use client';

import { MotionToggle } from '../ambient-motion';

export function HeroShapes() {
  return (
    <>
      <div className="hero-shapes" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>
      <MotionToggle hero />
    </>
  );
}
