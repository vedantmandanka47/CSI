const ease = 'cubic-bezier(0.23, 1, 0.32, 1)';

// Exchange the two instances of the same plane just below the sill.
// Their position, rotation and size match exactly at the handoff.
const takeoff = 'translate(-238px, 90px) rotate(66deg) scale(.34)';
const sill = 'translate(-189px, 230px) rotate(32deg) scale(.34)';

export function playCodeScene(svg: SVGSVGElement) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const { signal } = controller;
  const animations: Animation[] = [];
  const layer = (name: string) => svg.querySelector<SVGGElement>(`[data-layer="${name}"]`)!;
  const move = (
    target: Element,
    frames: Keyframe[],
    delay: number,
    duration: number,
    easing = ease,
    loop = false,
  ) => {
    const animation = target.animate(frames, {
      duration,
      delay,
      easing,
      fill: loop || target === layer('behind') ? 'none' : 'backwards',
      iterations: loop ? Infinity : 1,
    });
    animations.push(animation);
  };

  function start() {
    move(layer('sky'), [{ opacity: 0 }, { opacity: 1 }], 0, 350);
    move(
      layer('window'),
      [
        { opacity: 0, transform: 'scale(.85)', easing: ease },
        { opacity: 1, transform: 'scale(1.025)', offset: 0.67, easing: ease },
        { opacity: 1, transform: 'scale(1)' },
      ],
      100,
      500,
      'linear',
    );
    move(
      layer('terminal'),
      [
        { opacity: 0, transform: 'translateY(20px) scale(.78)' },
        { opacity: 1, transform: 'none' },
      ],
      350,
      300,
    );
    move(
      layer('behind'),
      [
        { opacity: 1, transform: takeoff },
        {
          opacity: 1,
          transform: 'translate(-234px, 180px) rotate(55deg) scale(.34)',
          offset: 0.48,
        },
        {
          opacity: 1,
          transform: 'translate(-215px, 215px) rotate(42deg) scale(.34)',
          offset: 0.76,
        },
        { opacity: 1, transform: sill },
      ],
      450,
      225,
      'linear',
    );
    // Opacity stays zero until the foreground instance takes over.
    move(
      layer('plane'),
      [
        { opacity: 0, transform: sill, easing: 'steps(1,end)' },
        { opacity: 1, transform: sill, offset: 225 / 750 },
        { opacity: 1, transform: 'translate(-143px, 227px) rotate(9deg) scale(.44)', offset: 0.4 },
        {
          opacity: 1,
          transform: 'translate(-87px, 185px) rotate(-17deg) scale(.62)',
          offset: 0.52,
        },
        { opacity: 1, transform: 'translate(-47px, 122px) rotate(-28deg) scale(.8)', offset: 0.64 },
        {
          opacity: 1,
          transform: 'translate(-26px, 54px) rotate(-22deg) scale(.93)',
          offset: 0.76,
          easing: 'ease-out',
        },
        { opacity: 1, transform: 'translate(0,0) rotate(0deg) scale(1)' },
      ],
      450,
      750,
      'linear',
    );
    layer('trail')
      .querySelectorAll('use')
      .forEach((dash, i) => move(dash, [{ opacity: 0 }, { opacity: 1 }], 700 + i * 10, 90));
    ['left', 'right'].forEach((star, i) =>
      move(
        layer(star),
        [
          { opacity: 0, transform: 'scale(.3) rotate(-24deg)' },
          { opacity: 1, transform: 'scale(1.12) rotate(4deg)', offset: 0.65 },
          { opacity: 1, transform: 'none' },
        ],
        700 + 150 * i,
        350,
      ),
    );

    function float(name: string, distance: number, period: number, tilt = 0) {
      const pose = (v: number) => ({
        transform: `translateY(${distance * v}px) rotate(${tilt * v}deg)`,
        easing: 'ease-in-out',
      });
      move(
        layer(name),
        [pose(0), pose(1), pose(0), pose(-1), pose(0)],
        1200,
        period,
        'linear',
        true,
      );
    }
    float('sky', 3, 6000);
    float('window', -3, 5400);
    float('terminal', 4, 4600);
    float('plane', -5, 4900, 2.5);
    float('trail', -3, 5100);
    float('left', 3, 4300);
    float('right', -4, 5700);
  }

  let visible = false;
  let ready = false;
  let started = false;
  function sync() {
    if (reduced.matches || !('IntersectionObserver' in window)) {
      started = true;
      animations.splice(0).forEach((animation) => animation.cancel());
      svg.dataset.ready = '';
      return;
    }
    const active = ready && visible && !document.hidden;
    if (active && !started) {
      started = true;
      start();
      svg.dataset.ready = '';
    }
    for (const animation of animations) {
      if (!active && animation.playState === 'running') animation.pause();
      if (active && animation.playState === 'paused') animation.play();
    }
  }
  const observer =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver(([entry]) => {
          visible = !!entry?.isIntersecting;
          sync();
        });
  observer?.observe(svg);
  reduced.addEventListener('change', sync, { signal });
  document.addEventListener('visibilitychange', sync, { signal });
  const frame = requestAnimationFrame(() => {
    const begin = () => {
      ready = true;
      sync();
    };
    if (document.querySelector('#csi-preloader:not([hidden])'))
      window.addEventListener('csi:done', begin, { signal, once: true });
    else begin();
  });
  return () => {
    controller.abort();
    cancelAnimationFrame(frame);
    observer?.disconnect();
    animations.forEach((animation) => animation.cancel());
  };
}
