'use client';
import { useEffect, useRef } from 'react';

const TRIS = [
  'M1314.4,723.8Q1345,695 1345.0,737.0L1345.0,1308.0Q1345,1350 1303.0,1350.0L692.0,1350.0Q650,1350 680.6,1321.2Z',
  'M1420.6,733.8Q1390,705 1432.0,705.0L2043.0,705.0Q2085,705 2085.0,747.0L2085.0,1318.0Q2085,1360 2054.4,1331.2Z',
  'M2054.2,1418.6Q2085,1390 2085.0,1432.0L2085.0,1998.0Q2085,2040 2043.0,2040.0L1427.0,2040.0Q1385,2040 1415.8,2011.4Z',
  'M680.7,1428.7Q650,1400 692.0,1400.0L1303.0,1400.0Q1345,1400 1345.0,1442.0L1345.0,2008.0Q1345,2050 1314.3,2021.3Z',
];

export function Preloader() {
  const ref = useRef<HTMLDivElement>(null);
  const started = useRef(false);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    try {
      if (!started.current && sessionStorage.getItem('csi:intro')) return;
      sessionStorage.setItem('csi:intro', '1');
    } catch {
      return;
    }
    started.current = true;
    return animate(root);
  }, []);
  return (
    <div hidden ref={ref} id="csi-preloader" role="status" aria-label="Loading">
      <div className="csi-stage">
        <svg className="csi-layer" data-part="disc" viewBox="0 0 3000 3000">
          <circle cx="1500" cy="1500" r="1085" fill="var(--brand)" />
        </svg>
        <svg className="csi-layer" data-part="ring" viewBox="0 0 3000 3000">
          <mask
            id="csi-sweep"
            maskUnits="userSpaceOnUse"
            x="-100"
            y="-100"
            width="3200"
            height="3200"
          >
            <circle
              data-part="sw"
              cx="1500"
              cy="1500"
              r="1320"
              fill="none"
              stroke="var(--paper)"
              strokeWidth="520"
              pathLength="100"
              transform="rotate(90 1500 1500)"
            />
          </mask>
          <g data-part="masked" mask="url(#csi-sweep)">
            <path
              fill="var(--paper)"
              fillRule="evenodd"
              d="M1500,15a1485,1485 0 1 1-.1,0ZM1500,415a1085,1085 0 1 0 .1,0Z"
            />
            <g fill="var(--brand)">
              <circle
                cx="1500"
                cy="1500"
                r="1470"
                fill="none"
                stroke="var(--brand)"
                strokeWidth="44"
              />
              <path id="csi-top" fill="none" d="M348.6,1641.4A1160,1160 0 1 1 2651.4,1641.4" />
              <path id="csi-bot" fill="none" d="M450.5,2380.6A1370,1370 0 0 0 2549.5,2380.6" />
              <text fontFamily="LogoLatin" fontWeight="700" fontSize="285">
                <textPath
                  href="#csi-top"
                  startOffset="50%"
                  textAnchor="middle"
                  textLength="3850"
                  lengthAdjust="spacing"
                >
                  COMPUTER SOCIETY OF INDIA
                </textPath>
              </text>
              <text fontFamily="LogoHindi" fontWeight="700" fontSize="240">
                <textPath href="#csi-bot" startOffset="50%" textAnchor="middle">
                  सर्वे भवन्तु सुखिनः
                </textPath>
              </text>
            </g>
          </g>
        </svg>
        <svg className="csi-layer" data-part="estd" viewBox="0 0 3000 3000">
          <text
            x="1500"
            y="2295"
            textAnchor="middle"
            fill="var(--paper)"
            fontFamily="LogoLatin"
            fontWeight="700"
            fontSize="235"
            textLength="1140"
            lengthAdjust="spacingAndGlyphs"
          >
            ESTD. 1965
          </text>
        </svg>
        <div data-part="shapes">
          {TRIS.map((d) => (
            <svg key={d} className="csi-layer" viewBox="-1500 -1500 3000 3000">
              <path d={d} />
            </svg>
          ))}
        </div>
        <div className="csi-sheen">
          <i data-part="sheen"></i>
        </div>
      </div>
    </div>
  );
}

function animate(root: HTMLDivElement) {
  let fadeTimer = 0,
    dismissTimer = 0,
    deadline = 0;
  const COLORS = ['--brand', '--shape-2', '--shape-3', '--shape-4'].map((n) =>
    getComputedStyle(root).getPropertyValue(n).trim(),
  );
  const SHAPES: Array<(angle: number) => number> = [
    (a) => 290 * (1 + 0.11 * Math.cos(8 * a)),
    (a) => 270 / Math.pow(Math.cos(a) ** 4 + Math.sin(a) ** 4, 0.25),
    (a) => 300 * (1 + 0.18 * Math.cos(4 * a)),
    () => 280,
  ];
  const N = 240,
    TAU = Math.PI * 2,
    W = TAU / 3600,
    SPIN = -0.045,
    MOVE = 1100,
    END = 4200;
  const stage = root.firstElementChild as HTMLElement;
  const part = (n: string) => root.querySelector<HTMLElement>(`[data-part="${n}"]`)!;
  const [disc, ring, sw, masked, estd, sheen] = [
    'disc',
    'ring',
    'sw',
    'masked',
    'estd',
    'sheen',
  ].map(part) as [HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement, HTMLElement];
  const clamp = (v: number) => Math.min(1, Math.max(0, v)),
    seg = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
  const ease = (p: number) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  const spring = (p: number) => (p <= 0 ? 0 : p >= 1 ? 1 : 1 - Math.exp(-6 * p) * Math.cos(9 * p));
  // starts at value x with velocity v, lands on y at rest
  const glide = (x: number, v: number, y: number, p: number) => {
    const p2 = p * p,
      p3 = p2 * p;
    return (2 * p3 - 3 * p2 + 1) * x + (p3 - 2 * p2 + p) * v * MOVE + (3 * p2 - 2 * p3) * y;
  };
  const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const set = (el: HTMLElement | SVGElement, transform: string, opacity: number) => {
    el.style.transform = transform;
    if (opacity !== undefined) el.style.opacity = String(opacity);
  };

  const items = TRIS.map((d0, k) => {
    const el = part('shapes').children[k] as SVGSVGElement,
      path = el.firstElementChild as SVGPathElement;
    path.setAttribute('d', d0);
    const len = path.getTotalLength();
    const v = d0
      .match(/Q[\d.]+,[\d.]+/g)!
      .map((s) => s.slice(1).split(',').map(Number) as [number, number]) as [
      [number, number],
      [number, number],
      [number, number],
    ];
    const cx = (v[0][0] + v[1][0] + v[2][0]) / 3,
      cy = (v[0][1] + v[1][1] + v[2][1]) / 3;
    const pts = Array.from({ length: N }, (_, i) => {
      const q = path.getPointAtLength((len * i) / N),
        x = q.x - cx,
        y = q.y - cy,
        a = Math.atan2(y, x),
        r = SHAPES[k]!(a);
      return [r * Math.cos(a), r * Math.sin(a), x, y] as const;
    });
    return {
      m: undefined as number | undefined,
      p: undefined as number | undefined,
      go: null as { start: number; o: ReturnType<typeof orbit>; a: number; rot: number } | null,
      k,
      d0,
      el,
      path,
      pts,
      cx,
      cy,
      r: Math.hypot(cx - 1500, cy - 1500),
      a: Math.atan2(cy - 1500, cx - 1500),
    };
  });

  // Phase 1: where shape k is at time t
  const orbit = (k: number, t: number) => ({
    a: -0.75 * Math.PI + (k * TAU) / 4 + W * t,
    r: 560,
    rot: SPIN * t,
    s: 0.95 + 0.07 * Math.sin(t / 230 + k * 1.6),
    vs: (0.07 / 230) * Math.cos(t / 230 + k * 1.6),
  });

  type Shape = (typeof items)[number];
  const draw = (it: Shape, m: number) => {
    if (it.m === m) return; // nothing to rebuild
    it.m = m;
    if (m === 1) {
      it.path.setAttribute('d', it.d0);
      it.path.setAttribute('transform', `translate(${-it.cx} ${-it.cy})`);
      return;
    }
    it.path.removeAttribute('transform');
    it.path.setAttribute(
      'd',
      'M' +
        it.pts
          .map(([x, y, X, Y]) => `${(x + (X - x) * m).toFixed(1)},${(y + (Y - y) * m).toFixed(1)}`)
          .join('L') +
        'Z',
    );
  };
  const tint = (it: Shape, p: number) => {
    if (it.p === p) return;
    it.p = p;
    it.path.style.fill = `rgb(${rgb(COLORS[it.k]!).map((c) => Math.round(c + (255 - c) * p))})`;
  };
  const place = (it: Shape, a: number, r: number, rot: number, s: number, o: number) =>
    set(
      it.el,
      `translate(${(r * Math.cos(a)) / 30}%,${(r * Math.sin(a)) / 30}%) rotate(${rot}deg) scale(${s})`,
      o,
    );

  let t = 0,
    last: number | null = null,
    raf = 0,
    wanted = false,
    fin: number | null = null,
    done = false,
    turn = 0;

  function handoff() {
    fin = t;
    // one shared travel distance, so the four shapes never cross paths
    const ahead = (it: Shape) =>
      ((((it.a - orbit(it.k, fin! + it.k * 60).a - 0.7) % TAU) + TAU) % TAU) + 0.7;
    turn = ahead(items[0]!);
    items.forEach((it) => {
      const start = fin! + it.k * 60,
        o = orbit(it.k, start);
      let d = ahead(it);
      d += TAU * Math.round((turn - d) / TAU);
      it.go = { start, o, a: o.a + d, rot: 360 * Math.floor((o.rot - 60) / 360) };
    });
  }

  function render() {
    const u = fin === null ? -1 : t - fin;
    for (const it of items) {
      const g = it.go,
        fade = seg(t, 0, 300);
      if (!g || t < g.start) {
        const o = orbit(it.k, t);
        draw(it, 0);
        tint(it, 0);
        place(it, o.a, o.r, o.rot, o.s, fade);
        continue;
      }
      const q = t - g.start,
        p = clamp(q / MOVE),
        o = g.o;
      place(
        it,
        glide(o.a, W, g.a, p),
        glide(o.r, 0, it.r, p),
        glide(o.rot, SPIN, g.rot, p),
        glide(o.s, o.vs, 1, p),
        fade + (1 - fade) * seg(q, 0, 300),
      );
      draw(it, ease(seg(q, 250, 900)));
      tint(it, ease(seg(q, 200, 750)));
    }
    const grow = spring(seg(u, 350, 1350));
    set(disc, `scale(${grow})`, grow ? 1 : 0);
    set(estd, `translateY(${3 * (1 - spring(seg(u, 1000, 1600)))}%)`, seg(u, 1000, 1300));
    const sweep = ease(seg(u, 1100, 2100)); // mask and counter-rotation land together
    if (sweep < 1) {
      sw.setAttribute('stroke-dasharray', `${sweep * 100} 100`);
      masked.setAttribute('mask', 'url(#csi-sweep)');
    } else masked.removeAttribute('mask');
    set(ring, `rotate(${-70 * (1 - sweep)}deg)`, sweep ? 1 : 0);
    const shine = seg(u, 2850, 3450); // after a 750ms hold
    set(
      sheen,
      `translate(${-45 + 90 * ease(shine)}%,${-45 + 90 * ease(shine)}%)`,
      shine > 0 && shine < 1 ? 1 : 0,
    );
    const dip = 0.08 * Math.sin(Math.PI * seg(u, 3450, 3700)),
      zoom = Math.pow(seg(u, 3700, END), 3);
    stage.style.transform = `scale(${1 - dip + zoom * 3.5})`;
    root.style.opacity = String(1 - zoom);
  }

  function dismiss() {
    done = true;
    cancelAnimationFrame(raf);
    raf = 0;
    root.hidden = true;
    cleanup();
    dispatchEvent(new Event('csi:done'));
  }
  function tick(now: number) {
    if (last !== null) t += Math.min(now - last, 50);
    last = now;
    if (wanted && fin === null) handoff();
    render();
    if (fin !== null && t - fin >= END) return dismiss();
    raf = requestAnimationFrame(tick);
  }
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function start() {
    cancelAnimationFrame(raf);
    t = 0;
    last = null;
    fin = null;
    wanted = false;
    done = false;
    items.forEach((it) => {
      it.go = null;
      it.m = it.p = undefined;
    });
    root.hidden = false;
    for (const el of [disc, ring, estd]) el.style.opacity = '0';
    root.style.cssText = '';
    stage.style.transform = '';
    if (still) {
      t = 300;
      render();
    } // static shapes, no loop
    else if (!document.hidden) raf = requestAnimationFrame(tick);
  }
  const finishLoading = () => {
    if (done || wanted) return;
    wanted = true;
    if (still) {
      // show the emblem, then fade
      handoff();
      t = fin! + 2850;
      render();
      root.style.transition = 'opacity .4s';
      fadeTimer = window.setTimeout(() => (root.style.opacity = '0'), 750);
      dismissTimer = window.setTimeout(dismiss, 1150);
    }
  };

  function visibility() {
    if (still || done) return;
    cancelAnimationFrame(raf);
    last = null;
    if (!document.hidden) raf = requestAnimationFrame(tick);
  }
  function keyboard(e: KeyboardEvent) {
    if (e.key === 'Escape' || e.key === 'Tab') dismiss();
  }
  function cleanup() {
    root.hidden = true;
    cancelAnimationFrame(raf);
    for (const timer of [fadeTimer, dismissTimer, deadline]) clearTimeout(timer);
    window.removeEventListener('load', finishLoading);
    document.removeEventListener('visibilitychange', visibility);
    document.removeEventListener('keydown', keyboard);
  }
  deadline = window.setTimeout(dismiss, 10000);
  document.addEventListener('visibilitychange', visibility);
  document.addEventListener('keydown', keyboard);
  start();
  if (document.readyState === 'complete') finishLoading();
  else window.addEventListener('load', finishLoading, { once: true });
  return cleanup;
}
