import React from 'react';

export function HeroIllustration() {
  return (
    <div className="relative flex items-center justify-center">
      <svg
        viewBox="0 0 420 340"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="Flat 2.0 vector illustration representing CSI GCET Student Branch engineering, events, and verified credentials"
        className="w-full max-w-md h-auto drop-shadow-sm"
      >
        {/* Subtle background layered frame */}
        <rect
          x="28"
          y="24"
          width="364"
          height="288"
          rx="20"
          fill="var(--color-surface-raised)"
          stroke="var(--color-border)"
          strokeWidth="1.5"
        />

        {/* Subtle geometric dot grid */}
        <circle cx="56" cy="52" r="3" fill="var(--color-border-strong)" />
        <circle cx="72" cy="52" r="3" fill="var(--color-border-strong)" />
        <circle cx="88" cy="52" r="3" fill="var(--color-border-strong)" />

        {/* Main layered workspace / portal card */}
        <rect
          x="52"
          y="74"
          width="284"
          height="196"
          rx="14"
          fill="var(--color-surface)"
          stroke="var(--color-border)"
          strokeWidth="1.5"
        />

        {/* Card top bar */}
        <rect
          x="52"
          y="74"
          width="284"
          height="36"
          rx="14"
          fill="var(--color-surface-raised)"
        />
        <rect
          x="52"
          y="96"
          width="284"
          height="14"
          fill="var(--color-surface-raised)"
        />
        <line
          x1="52"
          y1="110"
          x2="336"
          y2="110"
          stroke="var(--color-border)"
          strokeWidth="1.5"
        />
        <circle cx="72" cy="92" r="4.5" fill="var(--color-accent)" />
        <circle cx="88" cy="92" r="4.5" fill="var(--color-highlight)" />
        <circle cx="104" cy="92" r="4.5" fill="var(--color-primary)" />

        {/* Code / Symposium blocks inside main card */}
        <rect x="74" y="130" width="96" height="12" rx="6" fill="var(--color-primary)" fillOpacity="0.2" />
        <rect x="74" y="154" width="168" height="10" rx="5" fill="var(--color-border)" />
        <rect x="74" y="174" width="140" height="10" rx="5" fill="var(--color-border)" />

        {/* Mini metric tiles inside card */}
        <rect
          x="74"
          y="202"
          width="74"
          height="46"
          rx="8"
          fill="var(--color-surface-raised)"
          stroke="var(--color-border)"
          strokeWidth="1"
        />
        <rect x="86" y="214" width="32" height="8" rx="4" fill="var(--color-primary)" />
        <rect x="86" y="229" width="48" height="6" rx="3" fill="var(--color-border-strong)" />

        <rect
          x="160"
          y="202"
          width="74"
          height="46"
          rx="8"
          fill="var(--color-surface-raised)"
          stroke="var(--color-border)"
          strokeWidth="1"
        />
        <rect x="172" y="214" width="36" height="8" rx="4" fill="var(--color-accent)" />
        <rect x="172" y="229" width="48" height="6" rx="3" fill="var(--color-border-strong)" />

        {/* Floating verified credential / shield card */}
        <rect
          x="252"
          y="138"
          width="124"
          height="136"
          rx="14"
          fill="var(--color-surface)"
          stroke="var(--color-border)"
          strokeWidth="1.5"
        />
        <circle
          cx="314"
          cy="184"
          r="26"
          fill="var(--color-primary)"
          fillOpacity="0.14"
          stroke="var(--color-primary)"
          strokeWidth="2"
        />
        <path
          d="M303 184L310.5 191.5L326 176"
          stroke="var(--color-primary)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="278" y="224" width="72" height="10" rx="5" fill="var(--color-text)" fillOpacity="0.85" />
        <rect x="290" y="242" width="48" height="8" rx="4" fill="var(--color-accent)" />

        {/* Connected network nodes at top-right */}
        <line
          x1="312"
          y1="56"
          x2="354"
          y2="82"
          stroke="var(--color-primary)"
          strokeWidth="2"
          strokeDasharray="4 4"
        />
        <circle
          cx="312"
          cy="56"
          r="10"
          fill="var(--color-surface)"
          stroke="var(--color-primary)"
          strokeWidth="2.5"
        />
        <circle
          cx="354"
          cy="82"
          r="8"
          fill="var(--color-accent)"
        />
      </svg>
    </div>
  );
}
