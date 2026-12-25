const $ = (q, el = document) => el.querySelector(q);
const $$ = (q, el = document) => [...el.querySelectorAll(q)];
const seg = (p, a, b) => { const t = Math.min(1, Math.max(0, (p - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;
const moving = root.classList.contains('moving');
const HALO_MB = 108.6, CODE_MB = 1233.7;

const opening = () => document.getAnimations().filter((a) => a.animationName?.startsWith('open-'));
const faster = (n) => opening().forEach((a) => a.updatePlaybackRate(n));
if (root.dataset.opening === 'again') faster(5);
for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(type, () => faster(10), { once: true, passive: true });
Promise.allSettled(opening().map((a) => a.finished)).then(() => {
  if (moving) root.dataset.opening = 'done';
  try { sessionStorage.opened = 1; } catch {}
});

const stage = $('#stage'), hold = $('.hold', stage), darkBand = $('.dark .band', stage);
const lightBand = darkBand.cloneNode(true);
$$('img', lightBand).forEach((img) => { img.src = img.getAttribute('src').replace('-dark', '-light'); img.alt = ''; });
$('.light .inner', stage).append(lightBand, $('.thread', stage).cloneNode());
const both = (q) => [$(q, darkBand), $(q, lightBand)];

const PICS = { find: [760, 416], fix: [680, 416], test: [760, 416], diff: [830, 416], graph: [290, 331] };
const CARET_X = 539.5, ROW_Y = 140.3, FIX_X = [225, 232.7, 240.6];
let vw = 0, vh = 0, phone = false, geo = {};

function place(q, x, y, w, h) {
  for (const el of both(q)) Object.assign(el.style, { left: x + 'px', top: y + 'px', width: w ? w + 'px' : '', height: h ? h + 'px' : '' });
}

function layout() {
  vw = root.clientWidth; vh = hold.clientHeight; phone = vw <= 820;
  root.style.setProperty('--strip', vw * HALO_MB / CODE_MB + 'px');
  const low = vh < 520;
  const H0 = phone ? vh * .46 : vh * .78, k0 = H0 / 900, copy = $('.copy');
  const m = phone ? 28 : Math.min(72, vw * .05), tall = (phone ? H0 : vh * (low ? .48 : .555)) / 416;
  const k = phone ? tall : Math.min(tall, Math.max(1, (vw - 96 - m / 2) / (PICS.diff[0] + PICS.graph[0]))), Hs = 416 * k;
  const h1 = phone ? Math.min(vw * .162, vh * .1, 92) : Math.min(vw * .086, vh * .135, 190);
  const cap = phone ? Math.min(vw * .135, vh * .085, 72) : Math.min(vw * .062, vh * .098, 120);
  stage.style.setProperty('--h1', h1 + 'px');
  stage.style.setProperty('--cap', cap + 'px');
  const G = phone ? vw * .7 : Math.min(vw - 80, copy.offsetWidth);
  const T = Math.round(phone ? Math.max(vh * .5, copy.offsetTop + copy.offsetHeight + 24) : low ? 70 : Math.max(84, vh * .115));
  const L = T + 216 * k0, P = L - ROW_Y * k;
  const vars = { G, wr: (1440 - CARET_X) * k0, T, H0, L, row: 19 * k };
  for (const name in vars) stage.style.setProperty('--' + name, vars[name] + 'px');
  place('.window', -CARET_X * k0, T, 1440 * k0, H0);
  let x = (1440 - CARET_X) * k0 + m;
  geo = { k, k0, m, x: {}, cam: {} };
  for (const name in PICS) {
    const [w, h] = PICS[name];
    geo.x[name] = x;
    place('.' + name, x, P, w * k, h * k);
    x += w * k + (name === 'diff' ? m / 2 : m);
  }
  const focus = phone ? { find: 190, fix: 190, test: 190, diff: 150 } : { find: 380, fix: 340, test: 380 };
  for (const name in focus) geo.cam[name] = vw / 2 - geo.x[name] - focus[name] * k;
  const end = geo.x.graph + PICS.graph[0] * k;
  if (!phone) geo.cam.diff = Math.min(vw / 2 - (geo.x.diff + end) / 2, vw - 24 - end);
  geo.cam.graph = phone ? vw / 2 - geo.x.graph - PICS.graph[0] / 2 * k : geo.cam.diff;
  const after = { find: 'fix', fix: 'test', test: 'diff' };
  for (const el of [...$$('.cap', darkBand), ...$$('.cap', lightBand)]) {
    const name = el.dataset.for, left = phone ? 20 - geo.cam[name] : Math.max(geo.x[name], 48 - geo.cam[name]);
    Object.assign(el.style, { left: left + 'px', top: phone ? Math.max(76, P - cap - (low ? 62 : 136)) + 'px' : P + Hs + vh * .052 + 'px', width: phone ? Math.min(vw - 40, after[name] ? geo.cam[name] - geo.cam[after[name]] - 24 : vw) + 'px' : 'max-content', maxWidth: phone ? '' : (name === 'diff' ? end - geo.x.diff : PICS[name][0] * k + m * .4) + 'px' });
  }
}

const fixFrames = both('.fix').map((el) => $$('img', el));
let frame = -1;
function showFix(n) {
  if (n === frame) return;
  frame = n;
  fixFrames.forEach((list) => list.forEach((img, i) => img.classList.toggle('on', i === n)));
}
showFix(0);

function drawStage(p) {
  const g = phone ? 0 : 1 - seg(p, .03, .16);
  const cam = vw / 2, c = geo.cam;
  let at = mix(cam, c.find, seg(p, .21, .33));
  at = mix(at, c.fix, seg(p, .42, .53));
  at = mix(at, c.test, seg(p, .69, .79));
  at = mix(at, c.diff, seg(p, .86, .955));
  if (phone) at = mix(at, c.graph, seg(p, .955, 1));
  lastCaps.forEach((el) => { el.style.translate = phone && at < c.diff ? c.diff - at + 'px 0' : ''; });
  const typed = p < .585 ? 0 : p < .625 ? 1 : 2;
  showFix(typed);
  caretAt += (FIX_X[typed] - caretAt) * .4;
  const onCode = at + geo.x.fix + caretAt * geo.k;
  let e = mix(at, vw * (phone ? .62 : .57), seg(p, .21, .33));
  e = mix(e, onCode, seg(p, .42, .53));
  e = mix(e, vw * .22, seg(p, .69, .79));
  e = mix(e, -4, seg(p, .86, .955));
  const s = stage.style;
  s.setProperty('--g', g);
  s.setProperty('--cam', at + 'px');
  s.setProperty('--e', e + 'px');
  s.setProperty('--caps', seg(p, .1, .2));
  if (phone) { s.setProperty('--copy', 1 - seg(p, .02, .12)); s.setProperty('--up', (1 - seg(p, .06, .18)) * (parseFloat(s.getPropertyValue('--T')) - 16) + 'px'); }
  else { s.removeProperty('--copy'); s.setProperty('--up', '0px'); }
  return g > .02 && !phone ? e + g * parseFloat(s.getPropertyValue('--G')) / 2 : e;
}
let caretAt = FIX_X[0];
const lastCaps = both('[data-for=diff]');

function edge(section, x) {
  $('.side.light', section).style.transform = `translate3d(${x}px,0,0)`;
  $('.side.light > .inner', section).style.transform = `translate3d(${-x}px,0,0)`;
  $('.caret.right', section).style.transform = `translate3d(${x}px,0,0)`;
}

function sharp(canvas) {
  const ratio = Math.min(2, devicePixelRatio || 1), w = canvas.clientWidth, h = canvas.clientHeight;
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
  const pen = canvas.getContext('2d');
  pen.setTransform(ratio, 0, 0, ratio, 0, 0);
  return [pen, w, h];
}

const memory = $('#memory'), rulers = $$('.ruler', memory), weights = $$('.weight', memory);
const zoomOut = CODE_MB / HALO_MB;
const claims = $$('h2', memory), note = $('.note', memory);
let probe = null, weightSize = [0, 0], claim = {};
const weightBase = () => note.offsetTop - 8;
function layoutMemory() {
  weights.forEach((el) => { el.style.fontSize = '100px'; el.style.transform = 'none'; });
  const strip = vw * HALO_MB / CODE_MB, wide = weights.map((el) => el.offsetWidth / 100);
  const under = claims[1].offsetTop + claims[1].offsetHeight, room = (weightBase() - under - 24) / .9;
  weightSize = [strip * .86 / wide[0], Math.min((vw - strip) * .9 / wide[1], vh * .34, room), Math.min(vw * .86 / wide[0], room)];
  weights[0].style.fontSize = weightSize[2] + 'px';
  weights[1].style.fontSize = weightSize[1] + 'px';
  claim = { free: claims[1].offsetLeft, left: claims[0].offsetLeft, wide: claims[0].offsetWidth, under };
}
function drawRuler(canvas, px, dark) {
  const [pen, w, h] = sharp(canvas);
  const ink = dark ? '233 237 243' : '28 31 37', last = Math.min(CODE_MB, w / px);
  pen.clearRect(0, 0, w, h);
  const base = h - 34, step = px > 5 ? 10 : px > .42 ? 100 : 200;
  pen.font = '500 13px Switzer, sans-serif'; pen.textBaseline = 'top';
  for (let mb = 1; mb <= last; mb++) {
    const mine = mb <= HALO_MB;
    if (mine !== dark) continue;
    const major = mb % 100 === 0, mid = mb % 10 === 0, tall = major ? base - 8 : mid ? base * .62 : base * .4;
    const near = probe == null ? 0 : Math.max(0, 1 - Math.abs(mb * px - probe) / 90);
    pen.fillStyle = mine ? `rgb(159 220 247 / ${major ? 1 : mid ? .92 : .66})` : `rgb(${ink} / ${major ? .8 : mid ? .42 : Math.min(.3, .1 + px * .06)})`;
    const wide = major ? 2 : Math.min(1.5, Math.max(.6, px * .5));
    pen.fillRect(mb * px - wide, base - tall - near * near * 14, wide, tall + near * near * 14);
    if (mb % step === 0 && mb * px < w - 60 && mb * px > 40) { pen.fillStyle = `rgb(${ink} / .72)`; const label = mb.toLocaleString('en') + (mb === step ? ' MB' : ''), lw = pen.measureText(label).width; pen.fillText(label, Math.min(mb * px - lw / 2, dark ? HALO_MB * px - lw - 8 : w), base + 9); }
  }
  if (probe != null && (probe / px <= HALO_MB) === dark && probe / px <= CODE_MB) {
    const label = `${(probe / px).toFixed(1)} MB`; pen.font = '600 14px Switzer, sans-serif';
    const lw = pen.measureText(label).width, lx = Math.min(w - lw - 14, Math.max(8, probe + 10));
    pen.fillStyle = dark ? '#1e2024' : '#f5f6f8'; pen.fillRect(lx - 6, 2, lw + 12, 24);
    pen.fillStyle = `rgb(${ink})`; pen.fillText(label, lx, 6); pen.fillRect(probe - .5, 0, 1, base);
  }
}
let lastMemory = '';
function drawMemory(p) {
  const z = Math.exp(Math.log(zoomOut) * (1 - seg(p, .1, .86)));
  const px = vw / CODE_MB * z, x = Math.min(vw + 4, HALO_MB * px), key = `${z.toFixed(4)} ${vw} ${vh} ${probe}`;
  edge(memory, z > zoomOut - .02 ? vw + 4 : x);
  if (key !== lastMemory) {
    lastMemory = key;
    drawRuler(rulers[0], px, true); drawRuler(rulers[1], px, false);
    const base = weightBase(), strip = vw * HALO_MB / CODE_MB, up = phone ? 1 - seg(x, strip * 1.5, strip * 3.6) : 0;
    const small = mix(weightSize[0] * Math.exp(Math.log(weightSize[2] / weightSize[0]) * Math.log(z) / Math.log(zoomOut)), strip * .7, up);
    weights[0].style.transform = `translate3d(${mix(x * .07, strip * .86, up)}px,${base - weightSize[2]}px,0) rotate(${-90 * up}deg) scale(${small / weightSize[2]})`;
    weights[1].style.transform = `translate3d(${x + (vw - vw * HALO_MB / CODE_MB) * .05 * z}px,${base - weightSize[1]}px,0) scale(${z})`;
    const clear = Math.max(1.02, (base - claim.under) / (weightSize[1] * .86));
    claims[0].style.opacity = seg(x, claim.left + claim.wide * .55, claim.left + claim.wide);
    claims[1].style.opacity = note.style.opacity = 1 - Math.max(seg(z, clear, clear * 1.3), seg(x, claim.free - 28, claim.free + 2));
  }
  return x;
}
memory.addEventListener('pointermove', (e) => { const box = rulers[0].getBoundingClientRect(); probe = e.pointerType !== 'touch' && e.clientY > box.top ? e.clientX : null; wake(); });
memory.addEventListener('pointerleave', () => { probe = null; wake(); });

const file = $('#file'), dots = $('.bytes', file), bytes = new Image(), hexView = new Image();
const NAME = 22357571 / 32, COLS = 1456, ROWS = 899, HEX = { w: 680, h: 780, x: 513, y: 450.5 };
const fileTitle = $('.dark .title', file), fileEnd = $('.end', file);
let lastFile = '';
for (const [img, src] of [[bytes, 'img/bytes.webp'], [hexView, 'img/hex.webp']]) img.onload = () => { lastFile = ''; wake(); };
function drawBytes(p) {
  const key = `${p.toFixed(4)} ${vw} ${vh} ${bytes.complete} ${hexView.complete}`;
  if (key === lastFile || !bytes.naturalWidth) return;
  lastFile = key;
  const [pen, w, h] = sharp(dots), cover = Math.max(w / COLS, h / ROWS);
  const t = seg(p, .56, .84), cell = cover * Math.exp(Math.log((phone ? 34 : 54) / cover) * t);
  const col = NAME % COLS, row = Math.floor(NAME / COLS) + .5;
  const tx = phone ? w * .5 : w * .443, ty = phone ? h * .32 : h * .578;
  const fx = (w - COLS * cover) / 2 + col * cover, fy = (h - ROWS * cover) / 2 + row * cover;
  const ease = Math.min(1, (1 - cover / cell) / (1 - cover / (phone ? 34 : 54)));
  const x0 = Math.min(0, Math.max(w - COLS * cell, mix(fx, tx, ease) - col * cell)), y0 = Math.min(0, Math.max(h - ROWS * cell, mix(fy, ty, ease) - row * cell));
  pen.imageSmoothingEnabled = cell < 1.2;
  pen.fillStyle = '#1e2024'; pen.fillRect(0, 0, w, h);
  pen.drawImage(bytes, x0, y0, COLS * cell, ROWS * cell);
  if (cell > 7) {
    pen.globalAlpha = Math.min(1, (cell - 7) / 12); pen.fillStyle = '#1e2024';
    const gap = Math.max(1, cell * .07);
    for (let x = ((x0 % cell) + cell) % cell; x < w; x += cell) pen.fillRect(x - gap / 2, 0, gap, h);
    for (let y = ((y0 % cell) + cell) % cell; y < h; y += cell) pen.fillRect(0, y - gap / 2, w, gap);
    const near = pen.createRadialGradient(tx, ty, cell, tx, ty, Math.hypot(w, h) * .62);
    near.addColorStop(0, 'rgb(30 32 36 / 0)'); near.addColorStop(1, 'rgb(30 32 36 / .86)');
    pen.fillStyle = near; pen.fillRect(0, 0, w, h);
    pen.globalAlpha = 1;
  }
  const turn = seg(p, .78, .93);
  if (turn > 0) {
    const k = phone ? Math.max(1.1, w / 420) : Math.max(1.15, h / 778), hx = tx - HEX.x * k, hy = ty - HEX.y * k, s = hexView.naturalWidth / HEX.w;
    for (let y = ((y0 % cell) + cell) % cell - cell; y < h; y += cell) for (let x = ((x0 % cell) + cell) % cell - cell; x < w; x += cell) {
      const far = Math.hypot(x + cell / 2 - tx, y + cell / 2 - ty) / Math.hypot(w, h), jitter = Math.abs(Math.sin(Math.round((x - x0) / cell) * 12.9 + Math.round((y - y0) / cell) * 78.2)) * .16;
      const a = Math.min(1, Math.max(0, (turn * 1.5 - far * 1.35 - jitter) / .16));
      if (!a) continue;
      pen.globalAlpha = a; pen.fillStyle = '#1e2024'; pen.fillRect(x, y, cell + .6, cell + .6);
      const l = Math.max(x, hx), r = Math.min(x + cell + .6, hx + HEX.w * k), top = Math.max(y, hy + 21 * k), b = Math.min(y + cell + .6, hy + HEX.h * k);
      if (r > l && b > top && s) pen.drawImage(hexView, (l - hx) / k * s, (top - hy) / k * s, (r - l) / k * s, (b - top) / k * s, l, top, r - l, b - top);
    }
    pen.globalAlpha = 1;
    const lit = seg(p, .9, .96), nw = 32.6 * k, nh = 19 * k;
    if (lit) {
      pen.globalAlpha = lit; pen.strokeStyle = '#9fdcf7'; pen.lineWidth = 2; pen.fillStyle = 'rgb(159 220 247 / .2)';
      pen.beginPath(); pen.roundRect(tx - nw / 2 - 5, ty - nh / 2, (nw + 10) * lit, nh, 4); pen.fill(); pen.stroke(); pen.globalAlpha = 1;
    }
    if (phone) { const cut = fileEnd.offsetTop, fade = pen.createLinearGradient(0, cut - 110, 0, cut - 16); fade.addColorStop(0, 'rgb(30 32 36 / 0)'); fade.addColorStop(1, `rgb(30 32 36 / ${turn})`); pen.fillStyle = fade; pen.fillRect(0, cut - 110, w, h); }
    else { const fade = pen.createLinearGradient(w * .55, 0, w * .6, 0); fade.addColorStop(0, 'rgb(30 32 36 / 0)'); fade.addColorStop(1, `rgb(30 32 36 / ${turn})`); pen.fillStyle = fade; pen.fillRect(w * .55, 0, w * .45, h); }
  }
}
function drawFile(p) {
  const x = mix(vw * HALO_MB / CODE_MB, vw + 160, seg(p, .06, .4));
  edge(file, x);
  drawBytes(p);
  const out = seg(p, .54, .6), end = seg(p, .88, .96);
  fileTitle.style.opacity = 1 - out; fileTitle.style.transform = `translateY(${-40 * out}px)`; fileTitle.style.visibility = out === 1 ? 'hidden' : '';
  fileEnd.style.opacity = end; fileEnd.style.transform = `translateY(${28 * (1 - end)}px)`; fileEnd.style.visibility = end ? '' : 'hidden';
  return x;
}

const nav = $('.nav'), links = $$('.links a', nav);
const pins = [[stage, drawStage], [memory, drawMemory], [file, drawFile]].map(([el, draw]) => ({ el, draw, p: 0, top: 0, run: 1, x: 0 }));
const plain = $$('.rest, .commands, .themes, .download');
const spot = $('#line');
let tops = [], job = 0, last = 0, wentUp = true, before = scrollY;

function measure() {
  layout(); layoutMemory();
  lastMemory = lastFile = '';
  pins.forEach((pin) => { pin.top = pin.el.getBoundingClientRect().top + scrollY; pin.run = Math.max(1, pin.el.offsetHeight - vh); });
  spot.style.top = pins[0].run * spot.dataset.at + 'px';
  tops = links.map((a) => { const to = $(a.hash); return to.getBoundingClientRect().top + scrollY - vh * .4; });
  plain.forEach((el) => { el.__top = el.getBoundingClientRect().top + scrollY; el.__end = el.__top + el.offsetHeight; });
}
const goal = (pin) => Math.min(1, Math.max(0, (scrollY - pin.top) / pin.run));

function tone() {
  const y = scrollY + 44;
  for (const pin of pins) if (y >= pin.top && y < pin.top + pin.run + vh) return pin.x < vw / 2 ? 'light' : 'dark';
  for (const el of plain) if (y >= el.__top && y < el.__end) return el.classList.contains('rest') ? 'light' : el.dataset.theme?.endsWith('light') ? 'light' : 'dark';
  return 'dark';
}
function chrome() {
  const y = scrollY;
  if (Math.abs(y - before) > 3) { wentUp = y < before; before = y; }
  nav.classList.toggle('away', y > 60 && !wentUp);
  let on = -1;
  tops.forEach((t, i) => { if (y >= t) on = i; });
  links.forEach((a, i) => i === on ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
  const now = tone();
  if (nav.dataset.tone !== now) nav.dataset.tone = now;
}

function tick(now) {
  const dt = Math.min(.05, Math.max(0, now - last) / 1000); last = now;
  let busy = false;
  for (const pin of pins) {
    const to = goal(pin), seen = scrollY + vh * 1.2 > pin.top && scrollY < pin.top + pin.run + vh * 1.2;
    const from = pin.p;
    pin.p += (to - pin.p) * (1 - Math.exp(-dt * 13));
    if (Math.abs(to - pin.p) < .00008 || !seen) pin.p = to;
    if (pin.p !== to) busy = true;
    if (seen || from !== pin.p) pin.x = pin.draw(pin.p);
  }
  if (Math.abs(FIX_X[frame] - caretAt) > .05) busy = true;
  chrome();
  job = busy ? requestAnimationFrame(tick) : 0;
}
function wake() { if (moving && !job) { last = performance.now(); job = requestAnimationFrame(tick); } }

if (moving) {
  measure();
  pins.forEach((pin) => { pin.p = goal(pin); pin.x = pin.draw(pin.p); });
  chrome();
  addEventListener('scroll', wake, { passive: true });
  new ResizeObserver(() => { measure(); pins.forEach((pin) => { pin.p = goal(pin); pin.x = pin.draw(pin.p); }); chrome(); }).observe(document.body);
  document.fonts.ready.then(() => { measure(); wake(); });
  coastScroll();
} else {
  layout(); layoutMemory(); $('.stage').style.removeProperty('--g');
  bytes.addEventListener('load', () => drawFile(.45));
  const calmDraw = () => { vw = root.clientWidth; vh = innerHeight; layoutMemory(); lastMemory = lastFile = ''; drawMemory(1); drawFile(.45); };
  calmDraw(); addEventListener('resize', calmDraw); document.fonts.ready.then(calmDraw);
}
new IntersectionObserver((seen, eye) => { if (seen.some((s) => s.isIntersecting)) { bytes.src ||= 'img/bytes.webp'; hexView.src ||= 'img/hex.webp'; eye.disconnect(); } }, { rootMargin: '250% 0px' }).observe(file);

const replay = $('.replay');
replay.addEventListener('click', () => {
  if (!moving || phone) return;
  stage.getAnimations().filter((a) => a.id === 'again').forEach((a) => a.cancel());
  const g = +getComputedStyle(stage).getPropertyValue('--g'), shut = 340, wait = 200, open = 322, all = shut + wait + open;
  stage.animate([{ '--g': g, easing: 'cubic-bezier(.5,0,.2,1)' }, { '--g': 0, offset: shut / all }, { '--g': 0, offset: (shut + wait) / all, easing: 'cubic-bezier(.3,0,.2,1)' }, { '--g': g }], { id: 'again', duration: all });
});

const os = /Win/.test(navigator.userAgent) ? 'win' : /Mac/.test(navigator.userAgent) && !navigator.maxTouchPoints ? 'mac' : /Linux/.test(navigator.userAgent) && !/Android/.test(navigator.userAgent) ? 'linux' : '';
const mine = os && $(`.files [data-os=${os}]`);
$$('.js-download').forEach((btn) => {
  if (mine) {
    btn.href = mine.href;
    $('.js-label', btn).textContent = 'Download for ' + $('b', mine).textContent;
    $('.js-size', btn).textContent = $('em', mine).textContent;
  }
  btn.addEventListener('click', () => act(btn));
});
$$('.js-out').forEach((btn) => btn.addEventListener('click', () => act(btn)));

slideMark($('.links'), $('.links > i'), { hover: true });
slideMark($('.tabs'), $('.tabs > i'));
const mark = document.createElement('i'); mark.className = 'mark'; $('#files').prepend(mark); slideMark($('#files'), mark, { hover: true });
pointerLight();
travelLinks();
foldDetails();

const themes = $('#themes'), shown = $('#shown'), tabs = $$('.tabs button'), wipe = $('.caret', shown);
tabs.forEach((tab) => { const img = new Image(); tab.__img = `img/theme-${tab.dataset.pick}.webp`; tab.addEventListener('pointerenter', () => { img.src = tab.__img; }, { once: true }); });
let turn = 0;
async function setTheme(tab) {
  if (tab.getAttribute('aria-selected') === 'true') return;
  const old = tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'), back = tabs.indexOf(tab) < old, mineTurn = ++turn;
  tabs.forEach((t) => { t.setAttribute('aria-selected', t === tab); t.tabIndex = t === tab ? 0 : -1; });
  shown.setAttribute('aria-labelledby', tab.id);
  const img = new Image(); img.src = tab.__img; img.alt = $('img', shown).alt; img.width = 2880; img.height = 1800;
  await img.decode().catch(() => {});
  if (mineTurn !== turn) return;
  themes.dataset.theme = tab.dataset.pick;
  wipe.before(img);
  const olds = $$('img', shown).slice(0, -1);
  const how = { duration: moving ? 620 : 0, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'backwards' };
  wipe.classList.toggle('back', back);
  wipe.animate([{ opacity: 1, left: back ? '100%' : '0%' }, { opacity: 1, left: back ? '0%' : '100%' }], how);
  await img.animate([{ clipPath: back ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], how).finished.catch(() => {});
  olds.forEach((el) => el.remove());
  chrome();
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => setTheme(tab));
  tab.addEventListener('keydown', (e) => {
    const to = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
    if (to == null) return;
    e.preventDefault(); const next = tabs[(to + tabs.length) % tabs.length]; next.focus(); setTheme(next);
  });
});

const film = $('.commands video'), play = $('.play');
let wanted = moving, visible = false;
const run = () => { if (wanted && visible) film.play().catch(() => {}); else film.pause(); play.setAttribute('aria-pressed', wanted); $('span', play).textContent = wanted ? 'Pause' : 'Play'; };
play.addEventListener('click', () => { wanted = !wanted; run(); });
new IntersectionObserver(([seen]) => { visible = seen.isIntersecting; if (visible) film.preload = 'auto'; run(); }, { threshold: .15 }).observe(film);
run();
