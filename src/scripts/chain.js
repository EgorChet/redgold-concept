import { makeRope, drawRope, drawWhip } from './rope.js';

// One laid rope is lowered down the page as you scroll. Stations hang off it on
// alternating sides; each is lashed to the rope with a whipping of twine.
export function initChain() {
  const sec = document.querySelector('[data-chain]');
  if (!sec) return;
  const rail = sec.querySelector('[data-rail]'), outro = sec.querySelector('.outro'), canvas = sec.querySelector('canvas.ropev');
  const sts = [...sec.querySelectorAll('[data-st]')];
  const ctx = canvas.getContext('2d');
  const mq = matchMedia('(max-width:900px)');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const CW = 240, CX = CW / 2;
  let vw = 0, vh = 0, dpr = 1, T = 30, spine = 0, rope = null, raf = 0;

  function layout() {
    vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    const mob = mq.matches;
    T = mob ? 22 : 30;
    spine = mob ? 30 : vw / 2;
    canvas.width = CW * dpr; canvas.height = vh * dpr;
    canvas.style.width = CW + 'px'; canvas.style.height = vh + 'px';
    canvas.style.left = (spine - CX) + 'px';
    rope = makeRope(T, dpr);
    update();
  }

  function update() {
    raf = 0;
    if (!rope) return;
    const r = rail.getBoundingClientRect();
    const visible = r.bottom > -80 && r.top < vh + 80;
    canvas.style.display = visible ? 'block' : 'none';
    if (!visible) return;

    // the rope is paid out down to this line of the screen
    const front = vh * 0.72;
    const stop = outro.getBoundingClientRect().top - 26;   // the rope ends above the closing line
    const y0 = Math.max(r.top, -T), y1 = Math.min(stop, front);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, CW, vh);

    sts.forEach((s) => {
      const b = s.getBoundingClientRect(), sy = b.top + b.height / 2;
      const f = clamp(1 - Math.abs(sy - vh * 0.5) / (vh * 0.46), 0, 1);
      s.style.setProperty('--f', f.toFixed(3));
      s.classList.toggle('lit', sy < y1 - 16);
    });
    if (y1 <= y0 + 2) return;

    ctx.save();
    ctx.translate(CX, 0);
    ctx.rotate(Math.PI / 2);               // draw the horizontal rope pointing down the screen
    drawRope(ctx, rope, {
      x0: y0, x1: y1, yAt: () => 0, phase: -r.top,
      frayEnd: true, frayStart: r.top > -40,
    });
    sts.forEach((s) => {
      const b = s.getBoundingClientRect(), sy = b.top + b.height / 2;
      if (sy > y0 + 6 && sy < y1 - 14) drawWhip(ctx, sy, 0, T, sy < y1 - 16);
    });
    ctx.restore();
  }

  const req = () => { if (!raf) raf = requestAnimationFrame(update); };
  addEventListener('scroll', req, { passive: true });
  addEventListener('resize', layout);
  mq.addEventListener('change', layout);
  layout();
  window.__chain = { update };
}
