// A laid three-strand fishing rope, rendered like the real thing:
//  - helical strands lit as round tubes (z-buffered, lambert shading, ambient occlusion)
//  - fibre striations, a second diagonal micro-twist, patchy hemp colour, pixel grain
//  - hairs standing out of the rope, loose fibres lying on it, frayed ends
//  - whipping (tight twine wraps) used instead of "knots"

const TAU = Math.PI * 2;

function hash(n) {
  n = (n ^ 61) ^ (n >>> 16); n = n + (n << 3); n = n ^ (n >>> 4);
  n = Math.imul(n, 0x27d4eb2d); n = n ^ (n >>> 15);
  return (n >>> 0) / 4294967296;
}
function rng(seed) {
  let a = seed | 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Pre-renders one seamless tile of straight rope (thickness T css px, device scale s).
export function makeRope(T, s) {
  const P = Math.round(T * 3.2);          // lay length: one full strand revolution
  const Wc = P * 6;                       // tile length (css px), multiple of the lay
  const w = Math.round(Wc * s), h = Math.ceil(T * s);
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  const cx = cv.getContext('2d');
  const img = cx.createImageData(w, h), d = img.data;

  const rs = T * 0.30, Rc = T * 0.20;     // strand radius, helix radius
  const L = [-0.35, -0.65, 0.68], ll = Math.hypot(...L); L[0] /= ll; L[1] /= ll; L[2] /= ll;
  const base = [178, 152, 104];
  const tint = [1, 0.94, 1.06];
  const f1 = TAU * Math.round(0.35 * Wc / TAU) / Wc;
  const f2 = TAU * Math.round(0.92 * Wc / TAU) / Wc;
  const f3 = TAU / (Wc / 2), f4 = TAU / (Wc / 3);

  for (let py = 0; py < h; py++) {
    const y = (py + 0.5) / s - T / 2;
    for (let px = 0; px < w; px++) {
      const x = (px + 0.5) / s;
      let best = -1e9, bk = -1, bdy = 0, bd = 0, bm = 0;
      for (let k = 0; k < 3; k++) {
        const a = TAU * x / P + TAU * k / 3;
        const yk = Rc * Math.sin(a), zk = Rc * Math.cos(a);
        const m = Rc * (TAU / P) * Math.cos(a);
        const dy = y - yk, dd = Math.abs(dy) / Math.sqrt(1 + m * m);
        if (dd < rs) {
          const z = zk + Math.sqrt(rs * rs - dd * dd);
          if (z > best) { best = z; bk = k; bdy = dy; bd = dd; bm = m; }
        }
      }
      if (bk < 0) continue;
      const ny = (bdy / Math.sqrt(1 + bm * bm)) / rs;
      const nz = Math.sqrt(Math.max(0, 1 - ny * ny));
      let nx = -bm * ny * 0.5;
      const nl = Math.hypot(nx, ny, nz); nx /= nl;
      const lam = Math.max(0, nx * L[0] + (ny / nl) * L[1] + (nz / nl) * L[2]);
      let shade = 0.40 + 0.66 * lam;
      const dz = Math.max(0, Math.min(1, (best + Rc) / (2 * Rc + rs)));
      shade *= 0.70 + 0.40 * dz;
      const e = Math.max(0, (bd / rs - 0.70) / 0.30);
      shade *= 1 - 0.46 * e * e;
      const fib = 1 + 0.10 * Math.sin(ny * 11 + bk * 2.1 + Math.sin(x * f1) * 1.5)
                    + 0.07 * Math.sin(x * f2 + y * 2.185 + bk);
      const grain = (hash((px * 374761393 + py * 668265263) | 0) - 0.5) * 0.17;
      const patch = 1 + 0.07 * Math.sin(x * f3 + bk * 1.7) + 0.05 * Math.sin(x * f4 + 2);
      const v = shade * fib * patch + grain;
      const i = (py * w + px) * 4;
      d[i] = Math.max(0, Math.min(255, base[0] * v * tint[bk]));
      d[i + 1] = Math.max(0, Math.min(255, base[1] * v * tint[bk]));
      d[i + 2] = Math.max(0, Math.min(255, base[2] * v * tint[bk] * 0.96));
      d[i + 3] = Math.round(255 * Math.min(1, (rs - bd) / 1.3));
    }
  }
  cx.putImageData(img, 0, 0);
  return { cv, T, s, Wc, P };
}

const HAIR = ['#e6d6ab', '#c6ad78', '#8c7144', '#f1e5c4'];

function hairs(ctx, rope, o) {
  const { x0, x1, yAt, phase, bound, dim } = o;
  const T = rope.T, k = T / 30, BUCKET = 3;
  ctx.lineCap = 'round';
  const b0 = Math.floor((x0 + phase) / BUCKET), b1 = Math.ceil((x1 + phase) / BUCKET);
  for (let b = b0; b < b1; b++) {
    const r = rng(Math.imul(b, 2654435761) ^ 0x9e3779b9);
    const n = r() < 0.30 ? 0 : (r() < 0.55 ? 1 : 2);
    for (let i = 0; i < n; i++) {
      const edge = r() < 0.5 ? -1 : 1;
      const x = b * BUCKET + r() * BUCKET - phase;
      if (x < x0 || x > x1) continue;
      const y0 = yAt(x) + edge * (T * 0.5 - T * 0.05 * r());
      const ang = (edge < 0 ? -Math.PI / 2 : Math.PI / 2) + (r() - 0.5) * 2.0;
      const len = (2.2 + Math.pow(r(), 2.3) * 10 + (r() < 0.045 ? 12 + r() * 10 : 0)) * Math.max(0.5, k);
      const ex = x + Math.cos(ang) * len, ey = y0 + Math.sin(ang) * len;
      const bend = (r() - 0.5) * len * 0.8;
      ctx.globalAlpha = (x < bound ? 1 : dim) * (0.5 + r() * 0.45);
      ctx.strokeStyle = HAIR[(r() * HAIR.length) | 0];
      ctx.lineWidth = (0.5 + r() * 0.6) * Math.max(0.55, k);
      ctx.beginPath(); ctx.moveTo(x, y0);
      ctx.quadraticCurveTo((x + ex) / 2 + bend * Math.sin(ang), (y0 + ey) / 2 - bend * Math.cos(ang), ex, ey);
      ctx.stroke();
    }
    // loose fibres lying across the body of the rope
    if (r() < 0.16) {
      const x = b * BUCKET + r() * BUCKET - phase;
      if (x >= x0 && x <= x1) {
        const y = yAt(x) + (r() - 0.5) * T * 0.7;
        const ang = (r() - 0.5) * 1.2 + 0.7;
        const len = (5 + r() * 9) * Math.max(0.5, k);
        ctx.globalAlpha = (x < bound ? 1 : dim) * (0.30 + r() * 0.3);
        ctx.strokeStyle = r() < 0.6 ? '#f0e3bf' : '#6f5836';
        ctx.lineWidth = 0.6 * Math.max(0.55, k);
        ctx.beginPath(); ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + Math.cos(ang) * len * 0.5, y + Math.sin(ang) * len * 0.5 + (r() - 0.5) * 2,
          x + Math.cos(ang) * len, y + Math.sin(ang) * len);
        ctx.stroke();
      }
    }
  }
  ctx.globalAlpha = 1;
}

// the cut end of a rope: strands untwist into a brush of fibres
function fray(ctx, rope, x, y, alpha, dir = 1) {
  const T = rope.T, k = Math.max(0.5, T / 30), r = rng(77);
  ctx.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const oy = (r() - 0.5) * T * 0.84;
    const ang = (r() - 0.5) * 1.5;
    const len = (4 + Math.pow(r(), 1.6) * 24) * k;
    ctx.globalAlpha = alpha * (0.45 + r() * 0.5);
    ctx.strokeStyle = HAIR[(r() * HAIR.length) | 0];
    ctx.lineWidth = (0.5 + r() * 0.8) * Math.max(0.55, k);
    ctx.beginPath(); ctx.moveTo(x - 2 * dir, y + oy);
    ctx.quadraticCurveTo(x + dir * len * 0.5, y + oy + Math.sin(ang) * len * 0.5 + (r() - 0.5) * 5, x + dir * Math.cos(ang) * len, y + oy + Math.sin(ang) * len + (r() - 0.5) * 3);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

export function drawRope(ctx, rope, o) {
  const { x0 = 0, x1, yAt, phase = 0, bound = Infinity, dim = 1, frayEnd = false, frayStart = false } = o;
  const T = rope.T, s = rope.s, Wc = rope.Wc;
  ctx.imageSmoothingEnabled = true;
  for (let x = Math.floor(x0); x < x1; x++) {
    const sx = (((x + phase) % Wc) + Wc) % Wc;
    ctx.globalAlpha = x < bound ? 1 : dim;
    const sw = Math.ceil(s), srcX = Math.min(Math.round(sx * s), rope.cv.width - sw);
    ctx.drawImage(rope.cv, srcX, 0, sw, rope.cv.height, x, yAt(x) - T / 2, 1, T);
  }
  ctx.globalAlpha = 1;
  hairs(ctx, rope, { x0, x1, yAt, phase, bound, dim });
  if (frayEnd) fray(ctx, rope, x1, yAt(x1), x1 < bound ? 1 : dim);
  if (frayStart) fray(ctx, rope, x0, yAt(x0), 1, -1);
}

// whipping: tight twine wraps around the rope, with the two twine ends left hanging
export function drawWhip(ctx, x, y, T, lit) {
  const k = T / 30, wraps = 7, gap = 3.2 * k, w0 = x - (wraps * gap) / 2;
  ctx.save();
  ctx.lineCap = 'round';
  // soft shadow under the wraps
  const g = ctx.createLinearGradient(0, y - T / 2 - 2, 0, y + T / 2 + 2);
  g.addColorStop(0, 'rgba(30,20,8,.0)'); g.addColorStop(0.5, 'rgba(30,20,8,.22)'); g.addColorStop(1, 'rgba(30,20,8,.0)');
  ctx.fillStyle = g; ctx.fillRect(w0 - 2, y - T / 2 - 2, wraps * gap + 4, T + 4);
  if (lit) { ctx.shadowColor = 'rgba(224,186,110,.95)'; ctx.shadowBlur = 16 * k; }
  for (let i = 0; i < wraps; i++) {
    const xi = w0 + i * gap + gap / 2;
    const curve = (dx) => { ctx.beginPath(); ctx.moveTo(xi + dx, y - T / 2 - 1.6 * k); ctx.quadraticCurveTo(xi + dx + 2.4 * k, y, xi + dx + 0.8 * k, y + T / 2 + 1.6 * k); };
    ctx.lineWidth = 3.5 * k; ctx.strokeStyle = lit ? '#a8813f' : '#31251a'; curve(0); ctx.stroke();
  }
  ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
  for (let i = 0; i < wraps; i++) {
    const xi = w0 + i * gap + gap / 2;
    ctx.lineWidth = 1.1 * k; ctx.strokeStyle = lit ? '#f4e0a4' : '#85693f';
    ctx.beginPath(); ctx.moveTo(xi - 0.9 * k, y - T / 2 - 1 * k); ctx.quadraticCurveTo(xi + 1.2 * k, y, xi - 0.1 * k, y + T / 2 + 1 * k); ctx.stroke();
  }
  // loose twine ends
  const r = rng(Math.round(x * 13) ^ 5);
  ctx.strokeStyle = lit ? '#d9b673' : '#4a3a24'; ctx.lineWidth = 1.5 * k;
  for (let i = 0; i < 2; i++) {
    const sx = w0 + (i ? wraps * gap : 0), dir = i ? 1 : -1, sy = y + T / 2 - 1;
    ctx.beginPath(); ctx.moveTo(sx, sy);
    ctx.quadraticCurveTo(sx + dir * 5 * k, sy + 8 * k, sx + dir * (8 + r() * 5) * k, sy + (12 + r() * 6) * k); ctx.stroke();
    ctx.lineWidth = 0.7 * k;
    for (let j = 0; j < 3; j++) { ctx.beginPath(); ctx.moveTo(sx + dir * 8 * k, sy + 13 * k); ctx.lineTo(sx + dir * (10 + r() * 5) * k, sy + (16 + r() * 5) * k); ctx.stroke(); }
    ctx.lineWidth = 1.5 * k;
  }
  ctx.restore();
}
