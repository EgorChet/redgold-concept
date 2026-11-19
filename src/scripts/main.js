import { species, shots, points } from '../data/site.js';
import { u } from '../lib/url.js';
import { makeRope, drawRope } from './rope.js';
import { initChain } from './chain.js';

const q = new URLSearchParams(location.search);
const NORV = q.has('norv');
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ---- loader: a quiet fade, never shorter than ~1.9 s
(function () {
  const t0 = Date.now();
  const done = () => document.body.classList.add('loaded');
  if (q.has('noloader')) { done(); return; }
  const go = () => setTimeout(done, Math.max(0, 1900 - (Date.now() - t0)));
  if (document.readyState === 'complete') go(); else addEventListener('load', go);
  setTimeout(done, 7000);
})();

// ---- header
const nav = $('#nav');
// ---- thin braided rope along the top edge = progress through the whole site
const top = $('#topRope');
const tctx = top ? top.getContext('2d') : null;
let topRope = null, topDpr = 0;
function drawTop() {
  if (!tctx) return;
  const vw = innerWidth, dpr = Math.min(2, devicePixelRatio || 1);
  if (top.width !== Math.round(vw * dpr) || topDpr !== dpr) { top.width = Math.round(vw * dpr); top.height = 12 * dpr; top.style.width = vw + 'px'; top.style.height = '12px'; topRope = makeRope(9, dpr); topDpr = dpr; }
  tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  tctx.clearRect(0, 0, vw, 12);
  const h = document.documentElement, p = Math.max(0, Math.min(1, scrollY / Math.max(1, h.scrollHeight - innerHeight)));
  if (p > 0.002) drawRope(tctx, topRope, { x0: 0, x1: vw * p, yAt: () => 6, phase: 0, frayEnd: p < 0.995 });
}
function onScroll() { nav.classList.toggle('s', scrollY > 80); drawTop(); }
addEventListener('scroll', onScroll, { passive: true });
addEventListener('resize', drawTop);
onScroll();

// ---- reveal: replays every time a block enters the viewport
const io = new IntersectionObserver((es) => es.forEach((e) => {
  if (e.intersectionRatio >= 0.14) e.target.classList.add('in');
  else if (e.intersectionRatio === 0) e.target.classList.remove('in');
}), { threshold: [0, 0.14] });
$$('.rv').forEach((el, i) => { el.style.transitionDelay = (i % 3) * 0.12 + 's'; io.observe(el); });
if (NORV) $$('.rv').forEach((e) => { e.style.transition = 'none'; e.classList.add('in'); });

// ---- counters: count up on every entry, reset on exit
$$('.num b').forEach((el) => {
  const to = +el.dataset.to, from = +(el.dataset.from || 0), suf = el.dataset.suf || '';
  let raf = 0, tok = 0;
  el.textContent = from;
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.intersectionRatio >= 0.6) {
      const my = ++tok, t0 = performance.now(), dur = 2300;
      cancelAnimationFrame(raf);
      (function f(now) {
        if (my !== tok) return;
        const p = Math.min(1, (now - t0) / dur), k = 1 - Math.pow(1 - p, 4);
        el.textContent = Math.round(from + (to - from) * k) + (p >= 1 ? suf : '');
        if (p < 1) raf = requestAnimationFrame(f);
      })(t0);
    } else if (e.intersectionRatio === 0) { tok++; cancelAnimationFrame(raf); el.textContent = from; }
  }), { threshold: [0, 0.6] }).observe(el);
});

// ---- species: real photo + a loupe ring showing the real size
(function () {
  const items = $$('#fish li'), bead = $('#bead'), ph = $('#ph'), MM = 37.8;
  let cur = -1;
  function pick(i) {
    if (i === cur) return; cur = i;
    const s = species[i], slug = ['gorbusha', 'kata', 'nerka', 'kizhuch', 'chavycha'][i];
    items.forEach((li, j) => li.classList.toggle('on', i === j));
    bead.style.setProperty('--d', (s[2] * MM) + 'px');
    $('.stage .rule').style.setProperty('--mm', MM + 'px');
    ph.style.opacity = 0; ph.classList.remove('z');
    setTimeout(() => { ph.style.backgroundImage = `url(${u('img/species/' + slug + '.jpg')})`; bead.style.backgroundImage = `url(${u('img/species/' + slug + '-1.jpg')})`; ph.style.opacity = 1; setTimeout(() => ph.classList.add('z'), 80); }, 380);
  }
  items.forEach((li, i) => $('button', li).addEventListener('click', () => pick(i)));
  pick(0);
})();

// ---- map: points fly in from Kamchatka every time the map comes into view
(function () {
  const map = $('#map');
  if (!map) return;
  const NS = 'http://www.w3.org/2000/svg', W = 1600, H = 866;
  let run = 0;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'routes'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('preserveAspectRatio', 'none');
  map.appendChild(svg);
  const els = points.map((p, i) => {
    const d = document.createElement('div');
    d.className = 'pt' + (i === 0 ? ' hub' : ''); d.style.left = p[1] + '%'; d.style.top = p[2] + '%';
    d.style.setProperty('--d', (i * 0.13) + 's'); d.innerHTML = `<b>${p[0]}</b>`;
    map.appendChild(d); return d;
  });
  const ease = (x) => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  function reset() { run++; els.forEach((e) => e.classList.remove('on')); while (svg.firstChild) svg.removeChild(svg.firstChild); $$('.fly', map).forEach((d) => d.remove()); }
  function fly(i, delay, id) {
    const o = points[0], t = points[i];
    const ox = o[1] * W / 100, oy = o[2] * H / 100, tx = t[1] * W / 100, ty = t[2] * H / 100;
    const dist = Math.hypot(tx - ox, ty - oy);
    const cx = (ox + tx) / 2, cy = (oy + ty) / 2 - Math.max(50, dist * 0.28);
    const path = document.createElementNS(NS, 'path');
    path.setAttribute('d', `M${ox},${oy} Q${cx},${cy} ${tx},${ty}`); svg.appendChild(path);
    const len = path.getTotalLength(); path.style.strokeDasharray = len; path.style.strokeDashoffset = len;
    const dot = document.createElement('div'); dot.className = 'fly'; dot.style.display = 'none'; map.appendChild(dot);
    const dur = 1300 + dist * 0.9, t0 = performance.now() + delay;
    (function frame(now) {
      if (id !== run) { dot.remove(); return; }
      let p = (now - t0) / dur;
      if (p < 0) { requestAnimationFrame(frame); return; }
      if (p > 1) p = 1;
      const e = ease(p), pt = path.getPointAtLength(len * e);
      path.style.strokeDashoffset = len * (1 - e);
      dot.style.display = 'block'; dot.style.left = (pt.x / W * 100) + '%'; dot.style.top = (pt.y / H * 100) + '%';
      if (p < 1) requestAnimationFrame(frame);
      else { dot.remove(); els[i].classList.add('on'); path.classList.add('done'); }
    })(performance.now());
  }
  function go() {
    reset(); const id = run;
    setTimeout(() => { if (id === run) els[0].classList.add('on'); }, 500);
    for (let i = 1; i < points.length; i++) fly(i, 900 + i * 190, id);
  }
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.intersectionRatio >= 0.35) go(); else if (e.intersectionRatio === 0) reset();
  }), { threshold: [0, 0.35] }).observe(map);
})();

// ---- partners: real colours on hover and in a slow wave on every entry
(function () {
  const L = $('#logos');
  if (!L) return;
  let wave = [];
  const stop = () => { wave.forEach(clearTimeout); wave = []; [...L.children].forEach((d) => d.classList.remove('lit')); };
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.intersectionRatio >= 0.4) {
      stop();
      [...L.children].forEach((d, i) => {
        wave.push(setTimeout(() => d.classList.add('lit'), i * 160));
        wave.push(setTimeout(() => d.classList.remove('lit'), i * 160 + 1500));
      });
    } else if (e.intersectionRatio === 0) stop();
  }), { threshold: [0, 0.4] }).observe(L);
})();

// ---- form
$('#f').addEventListener('submit', (e) => { e.preventDefault(); e.target.style.display = 'none'; $('#ok').style.display = 'block'; });

initChain();
