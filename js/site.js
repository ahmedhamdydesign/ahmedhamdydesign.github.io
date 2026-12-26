import { World, clamp, lerp, seg, ease } from './world.js';
import { Book } from './book.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const data = JSON.parse($('#data').textContent), S = data.scenes, still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nap = ms => new Promise(r => setTimeout(r, ms));
// a dropped connection must not leave a hole in the page, so every picture gets three tries
const again = async f => { for (let n = 0; ; n++) try { return await f(n); } catch (e) { if (n > 1) throw e; await nap(700 * (n + 1)); } };
const pic = u => again(async n => { const i = new Image(); i.src = n ? `${u}?${n}` : u; await i.decode(); return i; });

/* ---------- full-size view (works in every mode) ---------- */
{
  const box = $('#box'), im = $('img', box), cp = $('figcaption', box), links = $$('a[data-cap]').filter(a => still || !a.closest('.flat')); let n = 0;
  const open = i => { n = (i + links.length) % links.length; im.src = links[n].href; im.alt = $('img', links[n]).alt; cp.textContent = links[n].dataset.cap; };
  links.forEach((a, i) => a.addEventListener('click', e => { if (e.metaKey || e.ctrlKey || e.shiftKey || !box.showModal) return; e.preventDefault(); open(i); box.showModal(); }));
  $('.x', box).onclick = () => box.close(); $('.p', box).onclick = () => open(n - 1); $('.n', box).onclick = () => open(n + 1);
  box.addEventListener('click', e => { if (e.target === box || e.target.tagName === 'FIGURE') box.close(); });
  box.addEventListener('keydown', e => { if (e.key === 'ArrowRight') open(n + 1); if (e.key === 'ArrowLeft') open(n - 1); });
  let x = null; box.addEventListener('touchstart', e => { x = e.touches[0].clientX; }, { passive: true }); box.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x; if (Math.abs(d) > 45) open(n + (d < 0 ? 1 : -1)); }, { passive: true });
}

/* ---------- what each cut-out does ---------- */
const sway = (ax, ay, r, sp, ph = 0) => t => ({ x: Math.sin(t * sp + ph) * ax, y: Math.cos(t * sp * .83 + ph) * ay, r: Math.sin(t * sp * .6 + ph) * r });
const tall = () => innerWidth / innerHeight < 1.05, low = f => t => { const o = f(t); if (tall()) o.y += 62; return o; };
S.reef.act = {
  dol: { d: 1.1, bend: .10, sp: 3.2, f: (t, p) => ({ x: Math.sin(t * .5) * 12 + p * 330, y: Math.cos(t * .5) * 8 - p * 90, r: Math.sin(t * .5) * .05 }) },
  dol2: { d: .8, bend: .05, sp: 3.4, f: (t, p) => ({ x: Math.sin(t * .45 + 1) * 10 + p * 220, y: Math.cos(t * .5 + 1) * 8 - p * 60, r: .04 * Math.sin(t * .5) }) },
  jelly: { d: .5, bend: .02, sp: 2, f: t => ({ x: Math.sin(t * .4) * 5 - (tall() ? 190 : 0), y: Math.sin(t * .9) * 11, r: Math.sin(t * .4) * .05 }) },
  diver: { d: 2.2, bend: .03, sp: 2.4, f: (t, p) => ({ x: Math.sin(t * .6) * 6 + p * 110, y: Math.cos(t * .7) * 8 - p * 40, r: Math.sin(t * .6) * .025 }) },
  girl: { d: 2.6, bend: .035, sp: 2.8, f: (t, p) => ({ x: Math.sin(t * .6 + 1) * 7 + p * 130, y: Math.cos(t * .7 + 1) * 9 - p * 60, r: Math.sin(t * .7 + 1) * .035 }) },
  turtle: { d: 2.4, bend: .03, sp: 2.2, f: (t, p) => ({ x: -p * 160 + Math.sin(t * .4) * 5, y: Math.sin(t * .8) * 5 - p * 40, r: Math.sin(t * .8) * .03 }) },
  b1: { d: 1.4, bend: .06, sp: 6, f: sway(16, 6, .06, .5) }, b2: { d: 1.8, bend: .06, sp: 6, f: sway(18, 6, .06, .45, 2) },
  c1: { d: 1.9, bend: .1, sp: 8, f: low(sway(20, 5, .08, .7, 1)) }, c2: { d: 2, bend: .1, sp: 8, f: low(sway(22, 5, .08, .62, 3)) },
  y1: { d: 1.5, bend: .07, sp: 7, f: sway(24, 6, .06, .5, 4) }, y2: { d: 1.6, bend: .07, sp: 7, f: sway(24, 6, .06, .5, 5) }
};
S.shore.act = { diver: { d: .35, f: t => ({ y: Math.sin(t * 1.3) * 1.1 }) } };
S.beach.act = { parrot: { d: 2, bend: .035, sp: 9, f: (t, p) => ({ x: Math.sin(t * .7) * 22 - p * 60, y: Math.cos(t * 1.1) * 16 - p * 40, r: Math.sin(t * .7) * .08 }) }, turtle: { d: 1.2, f: (t, p) => ({ x: -p * 46, r: Math.sin(t * 2) * .012 }) }, girl: { d: .35, f: t => ({ y: Math.sin(t * 1.5) * 1.2 }) }, boy: { d: .3, f: t => ({ y: Math.sin(t * 1.5 + 1) * 1 }) } };
S.cave.act = { boy: { d: .4 }, girl: { d: .3 } };
S.surf.act = { dad: { d: .8, f: t => ({ x: Math.sin(t * .7) * 16, y: Math.sin(t * 1.4) * 9, r: Math.sin(t * 1.4 + .6) * .035 }) }, girl: { d: 2.2, f: t => ({ x: Math.sin(t * .7 + 1) * 12, y: Math.sin(t * 1.4 + 1.4) * 11, r: Math.sin(t * 1.4 + 2) * .05 }) } };

async function start() {
  if (still) return;
  const small = innerWidth < 900, world = new World($('#world')), pre = 'assets/world/';
  const get = (w, k) => Promise.all([w.load(k + '-bg', `${pre}${k}-bg.webp`), ...Object.keys(S[k].layers).map(n => w.load(`${k}-${n}`, `${pre}${k}-${n}.webp`))]);
  await Promise.all([get(world, 'reef'), document.fonts.load('100px Caprasimo'), document.fonts.load('17px Figtree')]);
  // on a slow line people may have scrolled already: keep them in the section they are reading
  const at = scrollY > 40 ? $$('section, footer').filter(e => e.getBoundingClientRect().top < innerHeight * .5).pop() : null;
  root.classList.add('live'); world.size(); if (at) scrollTo({ top: at.getBoundingClientRect().top + scrollY, behavior: 'instant' });

  /* the name, swimming between the layers */
  let ntex = null;
  const name = () => {
    const c = document.createElement('canvas'), h = $('h1'), r = h.getBoundingClientRect(), p = $('.pin').getBoundingClientRect(), d = world.dpr, x = c.getContext('2d'), fs = parseFloat(getComputedStyle(h).fontSize) * d, pad = fs * .25;
    x.font = `${fs}px Caprasimo`; x.letterSpacing = -.02 * fs + 'px'; const w = Math.max(x.measureText('Ahmed').width, x.measureText('Hamdy').width);
    c.width = w + pad * 2; c.height = fs * 1.95 + pad * 2; x.font = `${fs}px Caprasimo`; x.letterSpacing = -.02 * fs + 'px'; x.textBaseline = 'alphabetic';
    const g = x.createLinearGradient(0, pad, 0, c.height - pad); g.addColorStop(0, '#fffdf2'); g.addColorStop(1, '#ffe9a8'); x.shadowColor = 'rgba(0,60,80,.45)'; x.shadowBlur = fs * .09; x.shadowOffsetY = fs * .03; x.fillStyle = g;
    x.fillText('Ahmed', pad, pad + fs * .78); x.fillText('Hamdy', pad, pad + fs * 1.62); world.put('name', c); ntex = { x: (r.left - p.left) * d - pad, y: (r.top - p.top) * d - pad + fs * .02, w: c.width, h: c.height };
  };
  name();

  /* bubbles */
  { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); const g = x.createRadialGradient(32, 32, 14, 32, 32, 30); g.addColorStop(0, 'rgba(255,255,255,.04)'); g.addColorStop(.85, 'rgba(220,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); x.fillStyle = 'rgba(255,255,255,.9)'; x.beginPath(); x.ellipse(22, 20, 6, 4, -.7, 0, 7); x.fill(); world.put('bub', c);
    const s = document.createElement('canvas'); s.width = s.height = 64; const y = s.getContext('2d'), k = y.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, 'rgba(255,240,190,1)'); k.addColorStop(.25, 'rgba(255,214,120,.5)'); k.addColorStop(1, 'rgba(255,200,80,0)'); y.fillStyle = k; y.fillRect(0, 0, 64, 64); world.put('spark', s); }
  const bub = Array.from({ length: small ? 26 : 54 }, (_, i) => ({ x: Math.random(), y: Math.random(), r: 3 + Math.random() ** 3 * 26, s: .03 + Math.random() * .07, p: i }));

  /* pointer and tilt */
  const m = { x: 0, y: 0, tx: 0, ty: 0 }; addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; m.tx = e.clientX / innerWidth * 2 - 1; m.ty = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  const secs = {}; for (const k of ['dive', 'paint', 'book', 'people', 'rough', 'covers', 'drifter', 'brands', 'said', 'end']) secs[k] = { el: $('.' + k) };
  const measure = () => { for (const k in secs) { const r = secs[k].el.getBoundingClientRect(); secs[k].top = r.top + scrollY; secs[k].h = r.height; } };
  const P = k => clamp((scrollY - secs[k].top) / (secs[k].h - innerHeight)), seen = k => scrollY + innerHeight > secs[k].top && scrollY < secs[k].top + secs[k].h, thru = k => clamp((scrollY + innerHeight - secs[k].top) / (secs[k].h + innerHeight));
  const ready = { reef: 1 }, rest = ['shore', 'beach', 'cave'];
  $$('.vol img, .sky > img').forEach(i => { i.loading = 'eager'; });
  const scenes = (async () => { for (const k of rest) await get(world, k).then(() => { ready[k] = 1; }).catch(() => {}); })();

  /* ---------- 1. the dive ---------- */
  const vert2 = () => world.W / world.H < 1.05;
  const caps = $$('.dive .shot h2'), title = $('.title'), cue = $('.cue'), born = performance.now();
  // [scene, from, to, iris start in the picture before it, focus x start>end, focus y, narrow focus x start>end]
  const cuts = [['reef', 0, .27, null, [800, 860], 405, [440, 560]], ['shore', .22, .53, [545, 285], [800, 800], 405, [540, 1090]], ['beach', .47, .78, [945, 385], [800, 800], 405, [400, 640]], ['cave', .72, 1, [1085, 505], [800, 800], 405, [690, 1000]]];
  const dive = (t, p) => {
    const vert = world.W / world.H < 1.05, dark = ease(clamp((performance.now() - born) / 1900)); let spot = null;
    cuts.forEach(([k, a, b, hole, fx, fy, nx], i) => {
      if (!ready[k]) return; const next = cuts[i + 1], grow = i ? clamp((p - a) / .085) : 1; if (i && grow <= 0) return;
      const nextIn = next && ready[next[0]] ? clamp((p - next[1]) / .085) : 0; if (nextIn >= 1) return;
      const q = clamp((p - a) / (b - a)), F = vert ? nx : fx;
      let zoom = i ? lerp(1.32, 1, ease(grow)) : lerp(1.5, 1, dark) + p * .35, X = lerp(F[0], F[1], vert && i ? seg(q, .54, .82) : ease(q)), Y = fy;
      if (vert && !i) { zoom *= 1.2; Y = lerp(0, 405, ease(clamp(p / .2))); }
      if (next) { const e = ease(clamp((p - next[1] + .035) / .12)); zoom += e * .5; X = lerp(X, next[3][0], e * .7); Y = lerp(Y, next[3][1], e * .7); }
      let clip = null; if (i && spot) { const [cx, cy] = spot(hole), R = Math.hypot(Math.max(cx, world.W - cx), Math.max(cy, world.H - cy)) * 1.03; clip = grow < 1 ? [cx, cy, Math.pow(grow, 1.7) * R] : null; if (clip) S[k]._c = clip; }
      const v = { zoom, fx: X, fy: Y, clip, p: q };
      if (!i) { v.mid = 1; v.text = () => { if (!ntex) return; const o = ntex, u = p * 9, up = (1 - dark) * world.H * .12 - u * world.H * .16, z = 1 + u * .16; world.quad('name', o.x - (z - 1) * o.w / 2 - m.x * world.W * .004, o.y + up - (z - 1) * o.h / 2, o.w * z, o.h * z, { mode: 2, alpha: dark * clamp(1.6 - u * .95) }); }; }
      spot = world.scene(S[k], v, t, m); S[k]._p = q;
      if (k === 'reef') for (const b of bub) { const y = ((b.y - t * b.s - p * b.r * .25) % 1 + 1) % 1, r = b.r * world.dpr; world.quad('bub', (b.x + Math.sin(t * .8 + b.p) * .008) * world.W - m.x * r * .9, y * (world.H + r * 2) - r, r, r, { alpha: .8 * dark }); }
      if (k === 'cave') for (const b of bub) { const r = (8 + b.r) * world.dpr * 1.5; world.quad('spark', (b.x + Math.sin(t * .3 + b.p) * .02) * world.W, ((b.y - t * b.s * .3) % 1 + 1) % 1 * world.H, r, r, { alpha: (.25 + .55 * Math.sin(t * 1.6 + b.p) ** 2) * (clip ? 0 : 1) }); }
    });
    title.style.opacity = clamp(1 - p * 16) * dark; title.style.transform = `translate3d(0,${-p * 900}px,0)`; cue.style.opacity = clamp(1 - p * 30);
    [[.3, vert2() ? .375 : .455], [.56, .705], [.81, 1.2]].forEach(([a, b], i) => { const o = seg(p, a, a + .035) * (1 - seg(p, b, b + .03)) * (ready[rest[i]] || 0); caps[i].style.opacity = o; caps[i].style.transform = `translate3d(0,${(1 - seg(p, a, a + .05)) * 70}px,0)`; });
  };

  /* ---------- 2. pencil to paint ---------- */
  const pg = $('#page'), px = pg.getContext('2d'), paper = $('.paper'), hint = $('.hint'), ph = $('.paint h2'); let A, B, mask, mx, brush, done = 0, hand = false, dirty = false; const path = [];
  { const c = brush = document.createElement('canvas'); c.width = 260; c.height = 260; const x = c.getContext('2d'); for (let i = 0; i < 900; i++) { const a = Math.random() * 6.283, r = 118 * Math.sqrt(Math.random()), s = 5 + Math.random() * 13; x.globalAlpha = .34 * (1 - (r / 122) ** 6); x.beginPath(); x.ellipse(130 + Math.cos(a) * r, 130 + Math.sin(a) * r, s, s * .5, 1, 0, 7); x.fill(); }
    const rows = 7; for (let j = 0; j < rows; j++) for (let i = 0; i <= 90; i++) { const k = j % 2 ? 1 - i / 90 : i / 90; path.push([k * 1720 - 90, 40 + j * 160 + (i / 90) * 120 + Math.sin(i * .35) * 14, 1.05 + Math.sin(i * .2 + j) * .12]); } }
  const dab = (x, y, s = 1, r = 0) => { mx.save(); mx.translate(x, y); mx.rotate(r); mx.drawImage(brush, -130 * s, -130 * s, 260 * s, 260 * s); mx.restore(); dirty = true; };
  const show = () => { if (!dirty) return; dirty = false; mx.save(); const w = show.w || (show.w = Object.assign(document.createElement('canvas'), { width: 1540, height: 1027 })), wx = w.getContext('2d'); wx.globalCompositeOperation = 'copy'; wx.drawImage(mask, 0, 0); wx.globalCompositeOperation = 'source-in'; wx.drawImage(B, 0, 0, 1540, 1027); mx.restore(); px.globalCompositeOperation = 'source-over'; px.drawImage(A, 0, 0, 1540, 1027); px.drawImage(w, 0, 0); };
  Promise.all([pic('assets/img/hero-pencil-1540.webp'), pic('assets/img/hero-paint-1540.webp')]).then(r => { [A, B] = r; mask = document.createElement('canvas'); mask.width = 1540; mask.height = 1027; mx = mask.getContext('2d'); dirty = true; });
  { let last = null; const at = e => { const r = pg.getBoundingClientRect(); return [e.offsetX / pg.clientWidth * 1540, e.offsetY / pg.clientHeight * 1027]; };
    pg.addEventListener('pointermove', e => { if (!mask || (e.pointerType !== 'mouse' && !hand)) return; const [x, y] = at(e); if (last) { const n = Math.ceil(Math.hypot(x - last[0], y - last[1]) / 26); for (let i = 1; i <= n; i++) dab(lerp(last[0], x, i / n), lerp(last[1], y, i / n), small ? 1.2 : .8, Math.random() * 6); } last = [x, y]; });
    pg.addEventListener('pointerleave', () => { last = null; }); pg.addEventListener('pointerdown', e => { last = null; });
    $('#again').addEventListener('click', () => { if (!mask) return; mx.clearRect(0, 0, 1540, 1027); hand = true; dirty = true; done = path.length; pg.style.touchAction = 'none'; $('#again').textContent = 'Wipe it again'; }); }
  const paint = p => {
    const e = seg(p, 0, .3); paper.style.transform = `translate3d(0,${lerp(46, 0, e)}vh,0) rotateX(${lerp(52, 0, e) - m.y * 2.5}deg) rotateY(${m.x * 3.5}deg) rotateZ(${lerp(-13, -1.2, e)}deg) scale(${lerp(.8, 1, e)})`;
    ph.style.transform = `translate3d(0,${-seg(p, .12, .42) * (innerWidth < 900 ? 0 : 60)}vh,0)`;
    hint.style.opacity = seg(p, .24, .34);
    if (mask) { const want = Math.floor(clamp((p - .3) / .5) * path.length); if (!hand) while (done < want) { const [x, y, s] = path[done]; dab(x, y, s, done * 1.7); done++; } show(); }
  };

  /* ---------- 3. the book ---------- */
  let book = null; const bk = $('.book'), bh = $('.book h2'), cap = $('#cap'), n = data.spreads.length; let tgt = 0, cur = 0, lab = -1;
  const cover = () => { const c = document.createElement('canvas'); c.width = 900; c.height = 1111; const x = c.getContext('2d'); x.fillStyle = '#b5322c'; x.fillRect(0, 0, 900, 1111);
    for (let i = 0; i < 1111; i += 3) { x.fillStyle = `rgba(0,0,0,${Math.random() * .055})`; x.fillRect(0, i, 900, 1.4); } for (let i = 0; i < 900; i += 3) { x.fillStyle = `rgba(255,220,200,${Math.random() * .05})`; x.fillRect(i, 0, 1.4, 1111); }
    x.fillStyle = 'rgba(0,0,0,.22)'; x.fillRect(52, 0, 9, 1111); x.strokeStyle = '#f3c65b'; x.lineWidth = 7; x.strokeRect(118, 62, 724, 987); x.lineWidth = 2.5; x.strokeRect(136, 80, 688, 951); x.fillStyle = '#f3c65b'; x.textAlign = 'center'; x.font = '158px Caprasimo'; x.fillText('Picture', 480, 420); x.fillText('books', 480, 565); x.font = '54px Caprasimo'; x.fillText('Ahmed Hamdy', 480, 940); return c; };
  const openBook = async () => { if (book) return; book = 1; const b = new Book($('#leaf')); b.put(0, cover(), .81); await Promise.all(data.spreads.map(async (s, i) => { const im = await pic(small ? s.m : s.s); b.put(i + 1, im, im.width / im.height); })); book = b; };
  const mix = (a, b, t) => { const f = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), x = f(a), y = f(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t))).join()})`; };
  const pal = ['#0c2f3b', ...data.spreads.map(s => s.b)];
  // scroll > pages: short turns, long looks
  const turnAt = p => { const q = clamp((p - .05) / .93) * n, i = Math.min(n - 1, Math.floor(q)), f = q - i; return i + clamp(f / .5); };
  const go = i => { const q = i <= 0 ? .02 : .05 + (i - 1 + .76) / n * .93; scrollTo({ top: secs.book.top + q * (secs.book.h - innerHeight), behavior: 'smooth' }); };
  $('#next').onclick = () => go(Math.min(n, Math.round(turnAt(P('book'))) + 1)); $('#prev').onclick = () => go(Math.max(0, Math.round(turnAt(P('book'))) - 1));
  const readBook = (p, t) => {
    if (!book || book === 1) return; tgt = turnAt(p); cur = Math.abs(tgt - cur) < .0004 ? tgt : lerp(cur, tgt, .2); const o = clamp(cur), i = Math.min(n, Math.floor(cur)), fr = cur - i;
    bk.style.background = mix(pal[i], pal[Math.min(n, i + 1)], ease(fr)); bh.style.opacity = 1 - seg(cur, .25, .7); bh.style.transform = `translate3d(0,${-o * 14}vh,0)`;
    const k = Math.round(cur); if (k !== lab) { lab = k; cap.textContent = k ? data.spreads[k - 1].c : 'Picture books'; }
    const vert = book.ar < 1, q = clamp((p - .05) / .93) * n, look = clamp((q - Math.floor(q) - .5) / .42), side = cur < .5 ? 0 : vert ? (q >= n ? -.5 : tgt % 1 === 0 || look > 0 ? lerp(.5, -.5, ease(look)) : lerp(-.5, .5, ease(fr))) : 0;
    book.side = lerp(book.side || 0, side, .16); const s = vert ? 1 : 1;
    book.draw(cur, { rx: lerp(.72, vert ? .16 : .3, ease(o)) + m.y * .05, ry: lerp(-.32, 0, ease(o)) + m.x * .07, rz: lerp(.2, 0, ease(o)), wide: vert ? lerp(1.55, 1.18, ease(o)) : 2.42, x: vert ? book.side : 0, y: lerp(-.2, vert ? .02 : -.03, ease(o)) + Math.sin(t) * .006 });
  };

  /* ---------- 4. the parade ---------- */
  const walk = $('.walk'), huge = $('.huge'), who = $$('.who').map(e => ({ e, i: $('img', e), c: e.dataset.bg })), pp = $('.people'); let ww = 0, hw = 0;
  const size4 = () => { ww = walk.scrollWidth; hw = huge.scrollWidth; who.forEach(w => { w.x = w.e.offsetLeft + w.e.offsetWidth / 2; }); };
  const parade = (p, t) => {
    const x = p * (ww - innerWidth), mid = x + innerWidth / 2; walk.style.transform = `translate3d(${-x}px,0,0)`; huge.style.transform = `translate3d(${lerp(innerWidth * .22, innerWidth - hw - innerWidth * .1, p)}px,0,0)`;
    let i = who.findIndex(w => w.x > mid); if (i < 0) i = who.length; const a = who[Math.max(0, i - 1)], b = who[Math.min(who.length - 1, i)], f = a === b ? 0 : clamp((mid - a.x) / (b.x - a.x)); pp.style.background = mix(a.c, b.c, seg(f, .3, .7));
    who.forEach((w, j) => { if (Math.abs(w.x - mid) > innerWidth * 1.2) return; const s = x * .021 + j * 1.3 + t * .9; w.i.style.transform = `translate3d(0,${-Math.abs(Math.sin(s)) * 2.4}%,0) rotate(${Math.sin(s) * 2.6}deg)`; });
  };

  /* ---------- 5. smaller scenes ---------- */
  const films = $$('.film'), vols = $$('.vol'), fan = $('.fan'), arts = $$('.brands article'), seal = $('.seal'), band = $('.band');
  const lit = $('.lit'); lit.innerHTML = lit.textContent.split(' ').map(w => `<span>${w}</span>`).join(' '); const words = $$('span', lit);

  /* ---------- 6. the last wave ---------- */
  let surf = null; const wave = async () => { if (surf) return; surf = 1; const w = new World($('#surf')); await get(w, 'surf'); w.size(); surf = w; S.surf.dim = 0; $('.end').classList.add('on'); };

  const fit = () => { world.size(); if (book && book !== 1) book.size(); if (surf && surf !== 1) surf.size(); measure(); size4(); };
  let wide = innerWidth; addEventListener('resize', () => { fit(); if (innerWidth !== wide) { wide = innerWidth; name(); } }); measure(); size4(); addEventListener('load', fit); setTimeout(fit, 1500);
  if (location.hash) { const e = $(location.hash); if (e) e.scrollIntoView(); }
  document.addEventListener('click', e => { const a = e.target.closest('a[href^="#"]'); if (!a) return; const id = a.getAttribute('href').slice(1), el = document.getElementById(id); if (!el) return; e.preventDefault(); measure(); const k = Object.keys(secs).find(s => secs[s].el === el); scrollTo({ top: id === 'top' ? 0 : (k ? secs[k].top : el.offsetTop) + (id === 'paint' ? innerHeight * .75 : id === 'people' ? innerHeight * .15 : 2), behavior: 'auto' }); history.replaceState(null, '', '#' + id); });

  let sp = P('dive'), pp2 = P('people'), on = true; const io = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; if (e.target === bk) openBook().catch(() => {}); else wave().catch(() => {}); }), { rootMargin: '250% 0px' }); io.observe(bk); io.observe($('.end'));
  // then fetch the rest in the order people scroll, so nothing is still loading when they arrive
  scenes.then(async () => { $$('img[loading=lazy]').forEach(i => { i.loading = 'eager'; }); await nap(300); await openBook().catch(() => {}); await wave().catch(() => {}); });
  const frame = ms => {
    requestAnimationFrame(frame); const t = ms / 1000; m.x = lerp(m.x, m.tx, .06); m.y = lerp(m.y, m.ty, .06);
    if (seen('dive')) { sp = lerp(sp, P('dive'), .14); dive(t, sp); } else sp = P('dive');
    if (seen('paint')) paint(P('paint'));
    if (seen('rough')) { const p = thru('rough'), w = innerWidth; films[0].style.transform = `rotate(-2.2deg) translate3d(${lerp(0, -(films[0].scrollWidth - w * 1.08), p)}px,0,0)`; films[1].style.transform = `rotate(-2.2deg) translate3d(${lerp(-(films[1].scrollWidth - w * 1.08), 0, p)}px,0,0)`; }
    if (seen('book')) readBook(P('book'), t);
    if (seen('people')) { pp2 = lerp(pp2, P('people'), .16); parade(pp2, t); } else pp2 = P('people');
    if (seen('covers')) vols.forEach((v, i) => { const r = v.getBoundingClientRect(), k = (r.top + r.height / 2) / innerHeight - .5; v.style.setProperty('--ry', `${k * (i ? -44 : 44) + m.x * 12 + (i ? 46 : 0)}deg`); v.style.setProperty('--rx', `${-m.y * 6}deg`); });
    if (seen('drifter')) fan.style.setProperty('--f', seg(thru('drifter'), .16, .5));
    if (seen('brands')) { arts.forEach((a, i) => { const nx = arts[i + 1]; if (!nx) return; const k = clamp(1 - nx.getBoundingClientRect().top / innerHeight); a.style.transform = k > 0 && k < 1.01 ? `scale(${1 - k * .07})` : ''; a.style.filter = k > 0 ? `brightness(${1 - k * .45})` : ''; }); seal.style.transform = `perspective(1200px) rotateY(${m.x * 16}deg) rotateX(${-m.y * 13}deg) rotate(${lerp(-14, 0, seg(thru('brands'), 0, .16))}deg)`; band.style.transform = `translate3d(${lerp(-40, 0, seg(thru('brands'), .02, .17))}vw,0,0)`; }
    if (seen('said')) { const r = lit.getBoundingClientRect(), k = clamp((innerHeight * .86 - r.top) / (r.height + innerHeight * .28)) * words.length; words.forEach((w, i) => w.classList.toggle('on', i < k)); }
    if (surf && surf !== 1 && seen('end')) surf.scene(S.surf, { zoom: 1, fx: innerWidth < 900 ? 760 : 640, fy: innerWidth < 900 ? 900 : 0 }, t, m);
  };
  requestAnimationFrame(frame);
}
start().catch(e => { root.classList.remove('live'); console.warn('Showing the still version:', e.message); });
