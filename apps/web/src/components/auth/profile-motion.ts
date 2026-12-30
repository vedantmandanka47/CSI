// All positions are relative to the finished SVG. Cancellation restores the original artwork.
export function playProfile(
  svg: SVGSVGElement,
  scene: 'login' | 'register' | 'recover' | 'reset' | 'verify',
) {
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

    if (scene === 'verify') {
      enter('sky', 0, 360, 'scale(.85)', 'scale(1.02)');
      enter('orbit', 75, 415, 'rotate(8deg)', 'rotate(-1deg)');
      enter(
        'front',
        60,
        380,
        'translate(-38px,24px) rotate(-7deg) scale(.87)',
        'translate(3px,-2px) rotate(1deg)',
      );
      // The two faces meet at the hinge. The resting SVG always shows an open envelope.
      animations.push(
        part('closed-flap').animate(
          [
            { transform: 'scaleY(1)', opacity: 1 },
            { transform: 'scaleY(0)', opacity: 1 },
          ],
          { delay: 310, duration: 145, fill: 'backwards', easing: 'cubic-bezier(.42,0,1,1)' },
        ),
        part('open-flap').animate(
          [
            { transform: 'scaleY(0)' },
            { transform: 'scaleY(1.04)', offset: 0.8 },
            { transform: 'scaleY(1)' },
          ],
          { delay: 455, duration: 210, fill: 'backwards', easing: 'ease-out' },
        ),
      );
      enter('letter', 575, 390, 'translateY(112px)', 'translateY(-5px)');
      enter('star', 600, 300, 'scale(.25) rotate(-18deg)', 'scale(1.08)');
      enter('sun', 740, 300, 'scale(.3) rotate(16deg)', 'scale(1.08)');
      enter(
        'badge',
        895,
        305,
        'translate(10px,8px) rotate(-12deg) scale(.35)',
        'scale(1.055) rotate(2deg)',
      );
    } else if (scene === 'reset') {
      // This timeline only runs on mount. No input or request state drives the dots or badge.
      enter('sky', 0, 380, 'scale(.86)', 'scale(1.02)');
      enter('orbit', 65, 425, 'rotate(-9deg)', 'rotate(1deg)');
      enter('body', 80, 395, 'translateY(45px) scale(.84)', 'translateY(-3px) scale(1.02)');
      enter('shackle', 340, 310, 'translateY(-25px)', 'translateY(3px)');
      enter('star', 395, 305, 'scale(.25) rotate(-15deg)', 'scale(1.08)');
      enter('sun', 495, 360, 'scale(.3) rotate(14deg)', 'scale(1.06)');
      for (let i = 0; i < 4; i++) {
        enter(`dot-${i}`, 610 + i * 75, 155, 'scale(.2)', 'scale(1.12)');
      }
      enter(
        'badge',
        935,
        265,
        'translate(18px,14px) rotate(14deg) scale(.55)',
        'translate(-1px,-1px) rotate(-2deg) scale(1.035)',
      );
    } else if (scene === 'recover') {
      enter('sky', 0, 380, 'scale(.84)', 'scale(1.02)');
      enter('orbit', 60, 490, 'rotate(-10deg)', 'rotate(1deg)');
      enter(
        'front',
        80,
        470,
        'translateY(54px) rotate(5deg) scale(.91)',
        'translateY(-4px) rotate(-1deg)',
      );
      enter('letter', 375, 460, 'translateY(112px)', 'translateY(-5px)');
      enter('star', 470, 330, 'scale(.3) rotate(-16deg)', 'scale(1.08)');
      enter('sun', 600, 350, 'scale(.25) rotate(20deg)', 'scale(1.08)');
      enter(
        'badge',
        720,
        400,
        'translate(44px,-32px) rotate(-38deg) scale(.6)',
        'translate(-3px,2px) rotate(4deg) scale(1.03)',
      );
      enter('symbol', 825, 375, 'rotate(-70deg) scale(.83)', 'rotate(7deg)');
    } else if (scene === 'register') {
      // Assemble a blank profile, then stamp it with the plus badge.
      enter('sky', 0, 380, 'scale(.8)', 'scale(1.02)');
      enter('orbit', 50, 420, 'rotate(9deg)', 'rotate(-1deg)');
      enter(
        'back',
        70,
        440,
        'translate(42px,-28px) rotate(12deg)',
        'translate(-3px,2px) rotate(-1deg)',
      );
      enter(
        'front',
        160,
        450,
        'translate(-42px,24px) scale(.88)',
        'translate(3px,-2px) scale(1.02)',
      );
      enter('portrait', 390, 345, 'translateY(12px) scale(.4)', 'translateY(-1px) scale(1.055)');
      enter('star', 480, 340, 'scale(.35) rotate(18deg)', 'scale(1.07)');
      enter('name', 550, 290, 'scaleX(.01)', 'scaleX(1.03)');
      enter('detail', 660, 250, 'scaleX(.01)', 'scaleX(1.03)');
      enter('sun', 705, 345, 'scale(.25) rotate(-18deg)', 'scale(1.08)');
      enter(
        'badge',
        890,
        310,
        'translateY(15px) scale(.38) rotate(-14deg)',
        'translateY(-2px) scale(1.06) rotate(2deg)',
      );
    } else {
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
    }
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
    if (scene === 'recover' || scene === 'verify') {
      // The letter moves with the pocket and never clears its front flap.
      float('letter', 3, 4700);
    } else if (scene !== 'reset') float('back', 4, 5100, 1);
    if (scene === 'verify') {
      // Move the badge with the envelope, independently of the verification result.
      float('envelope', -4, 5400, -0.6);
    } else {
      float('front', -3, 5400, -0.6);
      float('badge', -5, 4300, 2);
    }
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
