import { useRef, type PointerEvent, type MouseEvent } from 'react';

type Touch = PointerEvent<HTMLDialogElement>;
type Drag = {
  id: number;
  startX: number;
  startTime: number;
  startY: number;
  width: number;
  offset: number;
  axis: 'pending' | 'ignore' | 'right';
  samples: { x: number; t: number }[];
};

export function useDrawerSwipe() {
  const current = useRef<Drag | null>(null);
  const suppressClick = useRef(false);

  function reset(dialog: HTMLDialogElement) {
    current.current = null;
    if (!dialog.open) delete dialog.dataset.snap;
    delete dialog.dataset.dragging;
    dialog.style.removeProperty('--drag-x');
    dialog.style.removeProperty('--scrim-opacity');
  }

  function start(e: Touch) {
    const dialog = e.currentTarget;
    if (!e.isPrimary) {
      reset(dialog);
      return;
    }
    suppressClick.current = false;
    if (e.pointerType !== 'touch' || e.target === dialog || !dialog.open) return;
    const bounds = dialog.getBoundingClientRect();
    current.current = {
      id: e.pointerId,
      startX: e.clientX,
      startTime: e.timeStamp,
      startY: e.clientY,
      width: bounds.width,
      offset: Math.max(0, bounds.right - window.innerWidth),
      axis: 'pending',
      samples: [{ x: e.clientX, t: e.timeStamp }],
    };
  }

  function move(e: Touch) {
    const drag = current.current;
    if (!drag || drag.id !== e.pointerId || drag.axis === 'ignore') return;
    const dialog = e.currentTarget;
    const dx = e.clientX - drag.startX;
    const dy = Math.abs(e.clientY - drag.startY);
    if (drag.axis === 'pending') {
      if (Math.max(Math.abs(dx), dy) < 9) return;
      suppressClick.current = true;
      // Lock direction once. Leave vertical scrolling and pinch zoom to the browser.
      if (dx <= dy * 1.4) {
        drag.axis = 'ignore';
        return;
      }
      drag.axis = 'right';
      dialog.setPointerCapture(e.pointerId);
      dialog.dataset.dragging = '';
      dialog.dataset.snap = '';
    }
    const distance = Math.min(drag.width, Math.max(0, dx + drag.offset));
    dialog.style.setProperty('--drag-x', distance + 'px');
    dialog.style.setProperty('--scrim-opacity', String(1 - distance / drag.width));
    drag.samples.push({ x: e.clientX, t: e.timeStamp });
    drag.samples = drag.samples.filter((sample) => e.timeStamp - sample.t <= 100);
  }

  function finish(e: Touch) {
    const drag = current.current;
    if (!drag || drag.id !== e.pointerId) return;
    const dialog = e.currentTarget;
    reset(dialog);
    if (drag.axis !== 'right' || !dialog.open) return;
    const dx = e.clientX - drag.startX;
    const recent = drag.samples.find((sample) => e.timeStamp - sample.t <= 100);
    // A brief flick may deliver only one or two moves. Include the initial contact
    // for these gestures, but ignore velocity after a pause at the release point.
    const elapsed = e.timeStamp - drag.startTime;
    const speed = !recent
      ? 0
      : elapsed <= 160
        ? dx / Math.max(1, elapsed)
        : (e.clientX - recent.x) / Math.max(1, e.timeStamp - recent.t);
    if (dx + drag.offset > drag.width * 0.35 || (dx >= 24 && speed > 0.65)) dialog.close();
  }

  function blockSwipeClick(e: MouseEvent<HTMLDialogElement>) {
    if (suppressClick.current && e.detail !== 0) {
      e.preventDefault();
      e.stopPropagation();
    }
  }

  return {
    reset,
    handlers: {
      onPointerDownCapture: start,
      onPointerMove: move,
      onPointerUp: finish,
      onPointerCancel: (e: Touch) => reset(e.currentTarget),
      onClickCapture: blockSwipeClick,
    },
  };
}
