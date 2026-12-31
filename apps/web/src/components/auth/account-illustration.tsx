import { AtSign, KeyRound, LockKeyhole, Plus, ArrowUpRight } from 'lucide-react';

import { useEffect, useRef } from 'react';
import { playProfile } from './profile-motion';

const marks = {
  recover: KeyRound,
  verify: AtSign,
  reset: LockKeyhole,
  register: Plus,
  login: ArrowUpRight,
};

export type AccountArt = keyof typeof marks;

export function AccountIllustration({ scene }: { scene: AccountArt }) {
  const art = useRef<SVGSVGElement>(null);
  useEffect(() => {
    return art.current ? playProfile(art.current, scene) : undefined;
  }, [scene]);
  const Mark = marks[scene];
  const mail = scene === 'verify' || scene === 'recover';
  return (
    <svg
      ref={art}
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 440 308"
      className="account-art"
    >
      <g data-part="sky" fill="var(--shape-4)">
        <rect x="66" y="46" width="302" height="222" rx="111" transform="rotate(-22 217 157)" />
        <circle cx="384" cy="207" r="6" />
        <circle cx="69" cy="99" r="5" />
      </g>
      <g
        data-part="orbit"
        fill="none"
        stroke="var(--shape-3)"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <path d="M68 198C-32 310 409 194 401 81Q400 57 354 64" strokeDasharray="4 8" />
        <path d="M97 82l-13-14m24 7-4-20M87 94l-20-4" strokeWidth="5" />
      </g>
      <path
        data-part="sun"
        fill="var(--art-sun)"
        d="M352 32Q355 55 376 57Q354 60 352 82Q349 60 328 57Q350 54 352 32Z"
      />
      <path
        data-part="star"
        fill="var(--paper)"
        d="M68 208Q71 224 86 226Q70 228 68 244Q66 228 50 226Q66 224 68 208Z"
      />
      <g data-part={scene === 'verify' ? 'envelope' : undefined}>
        <g transform="rotate(-10 219 154)">
          {mail ? (
            <g data-part="front">
              {scene === 'verify' ? (
                <>
                  <path
                    fill="var(--shape-3)"
                    d="M107 126H325V220Q325 239 306 239H126Q107 239 107 220Z"
                  />
                  <path
                    data-part="open-flap"
                    fill="var(--shape-3)"
                    d="M107 126L199 54Q216 41 233 54L325 126Z"
                  />
                </>
              ) : (
                <path
                  fill="var(--shape-3)"
                  d="M107 126L199 54Q216 41 233 54L325 126V220Q325 239 306 239H126Q107 239 107 220Z"
                />
              )}
              {/* The envelope pocket conceals the lower edge throughout the slide. */}
              <svg
                x="130"
                y="56"
                width="172"
                height="177"
                viewBox="130 56 172 177"
                overflow="hidden"
              >
                <g data-part="letter">
                  <rect x="134" y="77" width="164" height="137" rx="14" fill="var(--paper)" />
                  <path
                    stroke="var(--shape-3)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    d="M163 107h52m-52 21h104m-104 21h80"
                  />
                </g>
              </svg>
              <path
                fill="var(--art-lilac)"
                d="M107 126l109 65 109-65v94q0 19-19 19H126q-19 0-19-19Z"
              />
              <path
                fill="var(--art-ice)"
                d="M110 231l92-65q14-10 28 0l92 65q-5 8-16 8H126q-11 0-16-8Z"
              />
              {scene === 'verify' && (
                <path
                  data-part="closed-flap"
                  opacity="0"
                  fill="var(--shape-3)"
                  d="M107 126L199 198Q216 211 233 198L325 126Z"
                />
              )}
            </g>
          ) : scene === 'reset' ? (
            <g data-part="front">
              <path
                data-part="shackle"
                d="M168 119V98a48 48 0 0 1 96 0v21"
                stroke="var(--art-lilac)"
                strokeWidth="26"
                fill="none"
              />
              <g data-part="body">
                <rect x="123" y="108" width="186" height="131" rx="30" fill="var(--art-ice)" />
                <rect x="146" y="153" width="140" height="40" rx="20" fill="var(--paper)" />
              </g>
              {[174, 202, 230, 258].map((x, index) => (
                <circle
                  data-part={`dot-${index}`}
                  key={x}
                  cx={x}
                  cy="173"
                  r="7"
                  fill="var(--shape-4)"
                />
              ))}
            </g>
          ) : (
            <>
              <g data-part="back">
                <rect
                  x="95"
                  y="81"
                  width="242"
                  height="151"
                  rx="23"
                  fill="var(--art-lilac)"
                  transform="rotate(20 216 156)"
                />
              </g>
              <g data-part="front">
                <rect x="95" y="75" width="242" height="151" rx="23" fill="var(--paper)" />
                <rect x="184" y="88" width="64" height="10" rx="5" fill="var(--shape-4)" />
                <g data-part="portrait">
                  <circle cx="162" cy="160" r="43" fill="var(--art-ice)" />
                  <circle cx="162" cy="147" r="15" fill="var(--shape-4)" />
                  <path d="M131 189a31 31 0 0 1 62 0q-31 29-62 0" fill="var(--shape-4)" />
                </g>
                <g stroke="var(--shape-3)" strokeWidth="11" strokeLinecap="round">
                  <path data-part="name" d="M224 139h78" />
                  <path data-part="detail" d="M224 163h47" />
                </g>
              </g>
            </>
          )}
        </g>
        <g data-part="badge">
          <g transform="translate(314 216) rotate(10)">
            <g fill="var(--art-sun)">
              {[0, 30, 60, 90, 120, 150].map((angle) => (
                <rect
                  key={angle}
                  transform={'rotate(' + angle + ')'}
                  width="54"
                  height="115"
                  x="-27"
                  y="-57.5"
                  rx="24"
                />
              ))}
            </g>
            <g data-part="symbol">
              <Mark
                x="-29"
                y="-29"
                width="58"
                height="58"
                strokeWidth={2.5}
                color="var(--color-auth-navy)"
              />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
