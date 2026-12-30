// All positions are relative to the finished SVG. Cancellation restores the original artwork.
export function playSignIn(svg: SVGSVGElement) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const controller = new AbortController();
  const { signal } = controller;
  const animations: Animation[] = [];
  let visible = false;
  let ready = false;
  let started = false;

  function animate() {
    const part = (name: string) => svg.querySelector<SVGElement>(`[data-part="${name}"]`)!;
    const enter = (name: string, delay: number, duration: number, from: string, past: string) => {
      const ease = 'cubic-bezier(0.23, 1, 0.32, 1)';
      animations.push(
        part(name).animate(
          [
            { transform: from, opacity: 0, easing: ease },
            { transform: past, opacity: 1, offset: 0.68, easing: ease },
            { transform: 'none', opacity: 1 },
          ],
          { delay, duration, fill: 'backwards' },
        ),
      );
    };

    enter('sky', 0, 450, 'scale(.86)', 'scale(1.015)');
    enter('orbit', 80, 460, 'rotate(-8deg)', 'rotate(1deg)');
    enter('back', 100, 480, 'translateX(-52px) rotate(-13deg)', 'translateX(3px) rotate(1.5deg)');
    enter(
      'front',
      245,
      500,
      'translateY(45px) rotate(7deg) scale(.9)',
      'translateY(-3px) rotate(-1deg) scale(1.015)',
    );
    enter('portrait', 435, 355, 'translateY(-12px) scale(.65)', 'scale(1.045)');
    enter('name', 535, 280, 'translateX(-14px) scaleX(.35)', 'scaleX(1.04)');
    enter('detail', 610, 280, 'translateX(-10px) scaleX(.4)', 'scaleX(1.04)');
    enter('star', 620, 350, 'scale(.3) rotate(-24deg)', 'scale(1.09)');
    enter(
      'badge',
      685,
      445,
      'translate(35px, 18px) rotate(20deg) scale(.56)',
      'translate(-2px,-2px) scale(1.04)',
    );
    enter('symbol', 840, 360, 'translate(-12px,12px)', 'translate(3px,-3px)');
    enter('sun', 875, 325, 'scale(.25) rotate(18deg)', 'scale(1.1)');

    // Keep printed details attached to the front card as it moves.
    function float(name: string, distance: number, period: number, tilt = 0) {
      const pose = (direction: number, easing: string) => ({
        easing,
        transform: `translateY(${distance * direction}px) rotate(${tilt * direction}deg)`,
      });
      // Slow down at the two peaks, crossing the resting position at full speed.
      const toPeak = 'cubic-bezier(.33,.52,.66,1)';
      const toCenter = 'cubic-bezier(.34,0,.67,.48)';
      const cycle = [
        pose(0, toPeak),
        pose(1, toCenter),
        pose(0, toPeak),
        pose(-1, toCenter),
        pose(0, toPeak),
      ];
      animations.push(
        part(name).animate(cycle, { delay: 1200, duration: period, iterations: Infinity }),
      );
    }
    float('sky', 3, 6000);
    float('orbit', -3, 5600);
    float('back', 4, 5100, 1);
    float('front', -3, 5400, -0.6);
    float('badge', -5, 4300, 2);
    float('star', 3, 4600);
    float('sun', -4, 4900);
  }

  function stop() {
    animations.splice(0).forEach((animation) => animation.cancel());
  }
  function sync() {
    if (motion.matches || !observer) {
      started = true;
      stop();
      svg.dataset.ready = '';
      return;
    }
    const active = ready && visible && !document.hidden;
    if (active && !started) {
      started = true;
      animate();
      svg.dataset.ready = '';
    }
    for (const animation of animations) {
      if (active && animation.playState === 'paused') animation.play();
      if (!active && animation.playState === 'running') animation.pause();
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
  document.addEventListener('visibilitychange', sync, { signal });
  motion.addEventListener('change', sync, { signal });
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
    stop();
  };
}
