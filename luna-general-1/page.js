const root = document.documentElement;
const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
const part = (v, a, b) => clamp((v - a) / (b - a)), soft = (t) => t * t * (3 - 2 * t), ease = (v, a, b) => soft(part(v, a, b));
const still = calm.matches, phone = matchMedia('(max-width:720px),(max-width:1000px) and (max-aspect-ratio:1)'), small = matchMedia('(max-width:1000px),(max-height:560px)');
let lean = [0, 0], leanTo = [0, 0], fly = null, last = {}, raf = 0, then = 0;
let vh = innerHeight, vw = innerWidth, y = scrollY;

const ICON = { play: 'Play', pause: 'Pause', again: 'Play again' };
class Film {
  constructor(fig) {
    this.fig = fig; this.pic = $('.pic', fig); this.names = fig.dataset.films.split(',').filter(Boolean); this.made = {}; this.held = false; this.chain = this.names.length > 1; this.name = this.names[0];
    for (const b of $$('.spot', fig)) b.addEventListener('click', () => { this.chain = false; this.held = false; this.play(b.dataset.film, true); });
    this.button = $(`.play[data-of="${fig.id}"]`); this.lists = $$(`[data-for="${fig.id}"]`);
    this.button?.addEventListener('click', () => this.press()); this.from = +fig.dataset.from || 0;
    for (const list of this.lists) this.wire(list);
    this.face('play');
  }
  wire(list) {
    const all = $$('[data-film]', list);
    all.forEach((b, i) => {
      b.tabIndex = i ? -1 : 0;
      b.addEventListener('click', () => { this.chain = false; this.held = false; this.play(b.dataset.film, true); });
      b.addEventListener('keydown', (e) => {
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
        if (!step) return;
        e.preventDefault(); const next = all[(i + step + all.length) % all.length]; next.focus(); next.click();
      });
    });
  }
  mark() {
    for (const list of this.lists) for (const b of $$('[data-film]', list)) { const on = b.dataset.film === this.name; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; }
    for (const b of $$('.spot', this.fig)) b.setAttribute('aria-pressed', b.dataset.film === this.name && this.started === true);
    this.fig.dataset.now = this.name;
  }
  file(name) {
    const need = this.pic.offsetWidth * Math.min(2, Math.max(2, devicePixelRatio)), slow = navigator.connection?.saveData || /2g|3g/.test(navigator.connection?.effectiveType || '');
    return `film/${name}${phone.matches ? '-p' : need <= 1960 || slow ? '-m' : ''}.mp4`;
  }
  video(name) {
    if (this.made[name]) return this.made[name];
    const v = document.createElement('video');
    Object.assign(v, { muted: true, playsInline: true, preload: 'auto', src: this.file(name) });
    v.setAttribute('aria-hidden', 'true'); v.disableRemotePlayback = true;
    v.addEventListener('ended', () => this.ended(name));
    v.addEventListener('error', () => { if (this.made[name] === v && this.name === name) this.fail(name); });
    const view = v.view = document.createElement('canvas'), pen = view.getContext('2d', { alpha: false }); view.className = 'reel'; view.width = view.height = 0; this.pic.insertBefore(view, $('.dockpic', this.pic) || $('.map', this.pic));
    const paint = () => { if (this.made[name] !== v) return; if (v.readyState > 1) { const w = this.fig.id === 'w-vault' ? v.videoWidth : Math.min(v.videoWidth, Math.ceil(this.pic.offsetWidth * devicePixelRatio)) || v.videoWidth; if (view.width !== w) { view.width = w; view.height = Math.round(w * v.videoHeight / v.videoWidth); pen.imageSmoothingQuality = 'medium'; } pen.drawImage(v, 0, 0, view.width, view.height); } if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(paint); else if (!v.paused) requestAnimationFrame(paint); };
    if (v.requestVideoFrameCallback) v.requestVideoFrameCallback(paint); else v.addEventListener('playing', paint);
    return (this.made[name] = v);
  }
  warm() { if (!still && this.names.length) this.video(this.name); }
  fail() { this.fig.classList.add('broken'); this.face('play'); }
  face(is) { this.is = is; if (!this.button) return; this.button.dataset.is = is; this.button.ariaLabel = ICON[is]; $('.tip', this.button).textContent = ICON[is]; }
  async play(name = this.name, fresh = false) {
    this.started = true; const changed = name !== this.name; this.name = name; this.mark(); this.fig.dispatchEvent(new Event('pick'));
    const v = this.video(name), back = (fresh || v.ended) && v.currentTime > 0, shown = v.classList.contains('on'); this.turn = (this.turn || 0) + 1; const mine = this.turn; clearTimeout(this.next);
    this.face('pause');
    if (back && shown) { v.classList.remove('on'); v.view.classList.remove('on'); v.pause(); await wait(260); if (mine !== this.turn) return; }
    if (back) v.currentTime = 0; else if (this.from && !v.currentTime) v.currentTime = this.from;
    const drawn = new Promise((r) => { v.requestVideoFrameCallback ? v.requestVideoFrameCallback(r) : v.addEventListener('timeupdate', r, { once: true }); });
    try { await v.play(); } catch { if (mine === this.turn) this.face('play'); return; }
    await Promise.race([drawn, wait(2000)]);
    if (mine !== this.turn) { if (this.name !== name) v.pause(); return; }
    const others = Object.entries(this.made).filter(([n]) => n !== name);
    for (const [, o] of others) { o.pause(); o.view.style.zIndex = ''; } v.view.style.zIndex = changed ? 1 : ''; v.classList.add('on'); v.view.classList.add('on');
    setTimeout(() => { if (mine === this.turn) this.free([name]); }, 280);
  }
  ended(name) {
    if (name !== this.name) return;
    const later = this.names[this.names.indexOf(name) + 1];
    if (this.chain && later && this.seen) { this.next = setTimeout(() => this.seen && !this.held && this.play(later, true), 900); return; }
    this.face('again');
  }
  free(keep = []) {
    for (const [n, v] of Object.entries(this.made)) if (!keep.includes(n)) { delete this.made[n]; v.view.remove(); v.removeAttribute('src'); v.load(); }
    if (!keep.length && this.started) { this.started = false; this.held = false; this.face('play'); }
  }
  pause() { this.turn = (this.turn || 0) + 1; clearTimeout(this.next); this.made[this.name]?.pause(); if (this.is === 'pause') this.face('play'); }
  press() {
    if (this.is === 'pause') { this.held = true; this.pause(); return; }
    this.held = false; this.play(this.name, this.is === 'again');
  }
  see(on) {
    if (on === this.seen) return; this.seen = on;
    if (still) return;
    if (!on) { this.pause(); return; }
    if (!this.held && (!this.started || !this.made[this.name]?.ended)) this.play();
  }
}
const films = Object.fromEntries($$('.win[data-films]').map((f) => [f.id.slice(2), new Film(f)]));
const scenes = Object.fromEntries($$('.scene').map((el) => [el.id, { el, stage: $('.stage', el), len: +el.dataset.len }]));
const S = (id) => scenes[id], ids = Object.keys(scenes);
const pos = (el, x, yy, more = '') => { el.style.transform = `translate3d(${x}px,${yy}px,0)${more}`; };
const seen = (el, o) => { el.style.opacity = o; el.style.visibility = o < .01 ? 'hidden' : ''; };
const mine = (el, o) => { el.style.setProperty('--mine', o); el.style.visibility = o < .01 ? 'hidden' : ''; };
let boxes = {}, kbds = [], spots = new Map();
const place = (el, stage) => { let x = 0, t = 0; for (let e = el; e && e !== stage; e = e.offsetParent) { x += e.offsetLeft; t += e.offsetTop; } return { left: x, top: t, width: el.offsetWidth, height: el.offsetHeight }; };
const spot = (q) => { if (!spots.has(q)) { const el = $(q); spots.set(q, place(el, el.closest('.stage'))); } return spots.get(q); };

const hero = S('hero').el, heroWin = $('#w-pulse'), papers = $('.papers'), heroSays = $$('.hero-say .d', hero), heroAct = $('.hero-act'), later = $('.later'), heroWipe = $('.wipe', hero), heroInput = $('input', heroWipe);
const looks = S('looks').el, looksWipe = $('.wipe', looks), looksInput = $('input', looksWipe);
let heroEdge = .5, looksAt = .5, looksIn = 0, grip = 1;
const heroHand = follow((v) => { heroEdge = v; kick(); }, { start: .5, speed: 16 });
const looksHand = follow((v) => { looksAt = v; kick(); }, { start: .5, speed: 16 });
const fromInput = (input) => (56 + input.value / 100 * (vw - 112)) / vw;
heroInput.addEventListener('input', () => { finish(); heroHand.to(fromInput(heroInput)); });
looksInput.addEventListener('input', () => { if (looksIn < grip) { grip = looksIn; looksHand.to(S('looks').edge, true); } looksHand.to(fromInput(looksInput)); });

const lerpBox = (el, from, t, target) => {
  const w = mix(from.w, target.width, t) / target.width, h = mix(from.h, target.height, t) / target.height;
  el.style.clipPath = t >= 1 ? '' : `inset(calc(${(1 - h) * 50}% - ${t ** 4 * 96}px) calc(${(1 - w) * 50}% - ${t ** 4 * 96}px) round 12px)`; pos(el, mix(from.x, cx(target), t) - cx(target), mix(from.y, cy(target), t) - cy(target));
};

const layer = $('.cut'), shades = $$('.shade', layer);
const starPath = (x, y, R, turn = 0) => {
  const c = Math.cos(turn), s = Math.sin(turn), at = (a, b) => `${(x + (a * c - b * s) * R).toFixed(2)} ${(y + (a * s + b * c) * R).toFixed(2)}`, q = .12;
  return `M${at(0, -1)}Q${at(q, -q)} ${at(1, 0)}Q${at(q, q)} ${at(0, 1)}Q${at(-q, q)} ${at(-1, 0)}Q${at(-q, -q)} ${at(0, -1)}Z`;
};
const coverR = (x = vw / 2, y = vh / 2) => 3 * Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y));
const winOf = (id) => $('#w-' + id), boxOf = (id) => boxes[id], full = () => ({ left: 0, top: 0, width: vw, height: vh });
const lerp = (a, b, t) => ({ left: mix(a.left, b.left, t), top: mix(a.top, b.top, t), width: mix(a.width, b.width, t), height: mix(a.height, b.height, t) });
const cx = (b) => b.left + b.width / 2, cy = (b) => b.top + b.height / 2;
const around = (x, y, w, h) => ({ left: x - w / 2, top: y - h / 2, width: w, height: h });
const show = (el, o) => { el.style.opacity = o >= 1 ? '' : Math.max(.001, o); };
const place3 = (id, to, more = '') => { const el = winOf(id), b = boxOf(id); el.style.transform = `translate3d(${cx(to) - cx(b)}px,${cy(to) - cy(b)}px,0) ${more} scale(${to.width / b.width},${to.height / b.height})`; };
const rest = (id) => { const s = winOf(id).style; s.transform = s.opacity = s.clipPath = s.transformOrigin = ''; };
const talk = (id, o) => S(id).stage.style.setProperty('--say', o);
const keyOf = (win) => { const el = shown(win); return el.tagName === 'VIDEO' ? el.src + el.currentTime : `still${win.id === 'w-looks' ? S('looks').edge.toFixed(4) : ''}`; };
const shown = (win) => { const f = films[win.id.slice(2)], v = f?.made[f.name]; return v?.classList.contains('on') && v.readyState > 1 ? v : $('.pic img', win); };

const copyOf = (win, b, page) => {
  const el = document.createElement('div'), css = getComputedStyle(win), bar = $('.bar', win), pic = $('.pic', win), clean = pic.cloneNode(false);
  el.className = 'copy'; el.style.cssText = `left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px;border-radius:${css.borderTopLeftRadius};${page ? `box-shadow:${css.boxShadow}` : ''}`;
  if (bar) { const c = bar.cloneNode(true); c.style.height = bar.offsetHeight + 'px'; el.append(c); }
  clean.style.cssText = `height:${pic.offsetHeight}px;aspect-ratio:auto`; for (const x of $$(':scope > picture,:scope > .dockpic,:scope > .orbitpic', pic)) { const c = x.cloneNode(true); for (const img of $$('img', c)) { img.loading = 'eager'; img.decoding = 'sync'; img.alt = ''; } clean.append(c); }
  const film = document.createElement('canvas'); film.className = 'film'; film.width = film.height = 0; clean.append(film); el.append(clean); return { el, film, win, top: bar ? bar.offsetHeight : 0, high: pic.offsetHeight, box: b };
};

class Cut {
  constructor(cols, rows, front, back, { flip = 'Y', ring = 0 } = {}) {
    Object.assign(this, { cols, rows, faces: [front, back].filter(Boolean), flip, ring, n: cols * rows, on: false, fresh: false });
    this.group = document.createElement('div'); this.group.className = 'group'; layer.append(this.group);
    this.cells = Array.from({ length: this.n }, () => { const el = document.createElement('i'); this.group.append(el); return { el, sheets: this.faces.map((f, i) => { const c = document.createElement('div'); c.className = this.faces.length > 1 ? 'sheet two' : 'sheet'; el.append(c); return c; }) }; });
  }
  keys() { return this.faces.map((f) => f.win ? keyOf(winOf(f.win)) : $$('.win', S(f.page).stage).map(keyOf).join()).join(); }
  box(f) { return f.page ? full() : boxOf(f.win); }
  draw() {
    this.copies = [];
    this.faces.forEach((f, side) => {
      const b = this.box(f), w = b.width / this.cols, h = b.height / this.rows, wins = f.page ? $$('.win', S(f.page).stage).filter((x) => x.id !== 'w-files') : [winOf(f.win)];
      this.cells.forEach(({ sheets }, i) => {
        const el = sheets[side], q = this.ring ? 1 - i / this.n : 1, W = this.ring ? b.width * q : w, H = this.ring ? b.height * q : h, x = this.ring ? (b.width - W) / 2 : (i % this.cols) * w, yy = this.ring ? (b.height - H) / 2 : Math.floor(i / this.cols) * h;
        const over = this.ring ? 0 : 1; el.style.cssText = `width:${W + over}px;height:${H + over}px;left:${-W / 2}px;top:${-H / 2}px;${f.page ? 'background:var(--paper);' : ''}`; el.w = W; el.h = H; el.now = '';
        if (this.ring) { const g = i ? 1 : 1.45, e = (rx, ry) => `M${W / 2 - rx} ${H / 2}a${rx} ${ry} 0 1 0 ${rx * 2} 0a${rx} ${ry} 0 1 0 ${-rx * 2} 0Z`, p = 1 - (i + 1) / this.n; el.style.clipPath = `path(evenodd,'${e(W / 2 * g, H / 2 * g)}${i < this.n - 1 ? e(b.width * p / 2, b.height * p / 2) : ''}')`; }
        el.replaceChildren(...wins.map((win) => { const o = boxOf(win.id.slice(2)), made = copyOf(win, { left: (f.page ? o.left : 0) - x, top: (f.page ? o.top : 0) - yy, width: o.width, height: o.height }, f.page); this.copies.push({ ...made, W, H }); return made.el; }));
      });
    });
    this.fresh = true; this.key = ''; if (!this.on) { this.group.classList.add('warm'); const b = this.box(this.faces[0]); this.cells.forEach((_, i) => this.set(i, this.ring ? { left: cx(b) - this.cells[i].sheets[0].w / 2, top: cy(b) - this.cells[i].sheets[0].h / 2, width: this.cells[i].sheets[0].w, height: this.cells[i].sheets[0].h } : this.part(b, i))); }
  }
  films() {
    const key = this.keys(); if (key === this.key) return; this.key = key; const k = Math.min(2, Math.max(1, devicePixelRatio));
    for (const { film, win, top, high, box, W, H } of this.copies) {
      const v = shown(win); if (win.id === 'w-looks') film.parentNode.parentNode.style.setProperty('--in', looks.style.getPropertyValue('--in'));
      if (v.tagName !== 'VIDEO') { film.style.display = 'none'; continue; }
      const x0 = Math.max(0, -box.left), y0 = Math.max(0, -box.top - top), x1 = Math.min(box.width, W - box.left), y1 = Math.min(high, H - box.top - top); if (x1 <= x0 || y1 <= y0) continue;
      film.width = Math.ceil((x1 - x0) * k); film.height = Math.ceil((y1 - y0) * k); film.style.cssText = `left:${x0}px;top:${y0}px;width:${film.width / k}px;height:${film.height / k}px`;
      try { film.getContext('2d').drawImage(v, -x0 * k, -y0 * k, box.width * k, high * k); } catch {}
    }
  }
  use(on) {
    if (on === this.on) return; this.on = on;
    if (on) { if (!this.fresh) this.draw(); this.films(); }
    this.group.classList.toggle('on', on);
  }
  drop() { if (this.on || !this.fresh) return; this.fresh = false; this.group.classList.remove('warm'); this.copies = []; for (const { sheets } of this.cells) for (const c of sheets) c.replaceChildren(); }
  set(i, b, turn = '', o = 1, tint = '') {
    const { el, sheets } = this.cells[i]; el.style.transform = `translate3d(${cx(b)}px,${cy(b)}px,0) ${turn}`; el.style.opacity = o;
    sheets.forEach((c, side) => { const t = `${side ? `rotate${this.flip}(180deg) ` : ''}scale(${(b.width / c.w).toFixed(5)},${(b.height / c.h).toFixed(5)})`; if (t !== c.now) c.style.transform = c.now = t; });
    if (tint !== (el.tint || '')) { el.tint = tint; el.classList.toggle('tint', !!tint); el.style.setProperty('--tint', tint || 'transparent'); }
    if (tint) { el.style.setProperty('--tw', b.width + 'px'); el.style.setProperty('--th', b.height + 'px'); }
  }
  part(b, i) { const w = b.width / this.cols, h = b.height / this.rows; return { left: b.left + (i % this.cols) * w, top: b.top + Math.floor(i / this.cols) * h, width: w, height: h }; }
}
const zone = (id, [x, yy, w, h], W = 1280, H = 752) => { const m = spot(`#w-${id} .map`), p = spot(`#w-${id} .pic`), l = Math.max(p.left, m.left + x / W * m.width), t = m.top + yy / H * m.height, r = Math.min(p.left + p.width, m.left + (x + w) / W * m.width); return { left: l, top: t, width: r - l, height: h / H * m.height }; };
const reel = (id, k) => { const win = winOf(id), pic = $('.pic picture', win), film = shown(win).tagName === 'VIDEO'; pic.style.zIndex = k > 0 && film ? 2 : ''; pic.style.opacity = k > 0 && k < 1 && film ? k : ''; };
const fit = (el, b) => { const key = [b.left, b.top, b.width, b.height].map((n) => n.toFixed(2)).join(); if (el.fits === key) return; el.fits = key; el.style.cssText += `;left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`; };
class Bits {
  constructor(id, zones, { live = false, host = layer, cls = '' } = {}) {
    Object.assign(this, { id, zones, live, on: false, fresh: false }); this.group = document.createElement('div'); this.group.className = 'bits ' + cls; host.append(this.group);
    this.cells = zones().map(() => { const el = document.createElement('canvas'); this.group.append(el); return el; });
  }
  draw(from = $('.pic img', winOf(this.id))) {
    const p = spot(`#w-${this.id} .pic`), k = Math.min(2, Math.max(1.5, devicePixelRatio)) * (this.id === 'nebula' ? 1.5 : 1), sx = (from.naturalWidth || from.videoWidth || from.width) / p.width, sy = (from.naturalHeight || from.videoHeight || from.height) / p.height; const some = from.complete !== false && sx > 0; if (!some && !this.waits) { this.waits = true; from.addEventListener('load', () => { this.waits = false; if (this.on) kick(); }, { once: true }); }
    this.zones().forEach((b, i) => { const el = this.cells[i]; el.box = b; el.width = Math.ceil(b.width * k); el.height = Math.ceil(b.height * k); el.style.width = b.width + 'px'; el.style.height = b.height + 'px'; if (some) el.getContext('2d').drawImage(from, (b.left - p.left) * sx, (b.top - p.top) * sy, b.width * sx, b.height * sy, 0, 0, el.width, el.height); });
    this.fresh = some;
  }
  async early() {
    const img = $('.pic img', winOf(this.id)), src = img.currentSrc; if (!src || this.fresh || this.on || this.busy) return; this.busy = true;
    try { const map = await createImageBitmap(await (await fetch(src)).blob()); if (!this.fresh && !this.on && img.currentSrc === src) await new Promise((r) => soon(() => { if (!this.fresh && !this.on) this.draw(map); r(); })); map.close(); } catch {} this.busy = false;
  }
  use(on) { if (on === this.on && (!on || this.fresh)) return; this.on = on; if (on) { const now = shown(winOf(this.id)); if (this.live && now.tagName === 'VIDEO') this.draw(now); else if (!this.fresh) this.draw(); } this.group.classList.toggle('on', on); }
  drop() { if (this.on || !this.fresh) return; this.fresh = false; for (const c of this.cells) c.width = c.height = 0; }
  set(i, b, o = 1, more = '') { const el = this.cells[i], s = b.width / el.box.width, cutY = Math.max(0, el.box.height - b.height / s) / 2; el.style.transform = `translate3d(${cx(b) - el.box.width / 2}px,${cy(b) - el.box.height / 2}px,0) scale(${s}) ${more}`; el.style.clipPath = cutY > .2 ? `inset(${cutY}px 0)` : ''; el.style.opacity = Math.max(.001, o); }
}
class Parts {
  constructor(names, host = layer) { this.fresh = true; this.on = false; this.group = document.createElement('div'); this.group.className = 'bits'; host.append(this.group); for (const n of names) { this[n] = document.createElement('i'); this[n].className = n; this.group.append(this[n]); } }
  use(on) { if (on !== this.on) this.group.classList.toggle('on', this.on = on); }
  draw() { this.fresh = true; }
  drop() {}
}
const well = document.createElement('i'); well.className = 'well'; well.style.background = 'rgb(24 10 5)'; S('time').stage.prepend(well);
const under = $('.under'), CODE = [242, 262, 282, 302, 322, 342, 362].map((yy) => [641, yy - 9, 594, 20]), TILES = [344, 442].flatMap((yy) => [461, 568.5, 676, 783].map((x) => [x, yy, 100, 90])), AMOUNT = [549, 247, 59, 20], DONUT = [884, 259, 160, 160], ROW = [336, 520, 768, 60];
const SLICES = [['#249fdc', .6571], ['#fa7316', .8583], ['#e8b40c', .9128], ['#6466f0', .9585], ['#eb4899', .9816], ['#9a6426', 1]];
const sweep = (el, D, to) => {
  const k = Math.min(2, Math.max(1, devicePixelRatio)), size = Math.round(D * k), key = size + '/' + to.toFixed(4); if (el.key === key) return; el.key = key; if (!el.pen) { el.pen = document.createElement('canvas').getContext('2d'); el.append(el.pen.canvas); }
  const c = el.pen, r = size / 2; if (c.canvas.width !== size) c.canvas.width = c.canvas.height = size; c.clearRect(0, 0, size, size); c.lineWidth = r * .3; let from = 0;
  for (const [color, end] of SLICES) { if (from >= to) break; c.strokeStyle = color; c.beginPath(); c.arc(r, r, r * .85, (from - .25) * Math.PI * 2, (Math.min(end, to) - .25) * Math.PI * 2); c.stroke(); from = end; }
};
const purse = () => Math.min(vw * 1.3, vh) * .52;
const cuts = {}, wide = () => !phone.matches;
const SETS = {
  files2: () => ({ rows: new Cut(1, 12, { win: 'files' }, { win: 'terminal' }, { flip: 'X' }) }),
  looks: () => ({ doors: new Cut(2, 1, { page: 'files' }) }),
  courier: () => ({ fold: new Cut(1, 3, { win: 'looks' }), rear: new Parts(['rear', 'flap in'], under), mail: new Parts(['pocket', 'flap']) }),
  vault: () => ({ purse: new Parts(['ring', 'bill']) }),
  study: () => ({ book: new Cut(2, 1, { page: 'ask' }), leaf: new Cut(2, 1, { win: 'observatory' }) }),
  hunt: () => ({ a: new Cut(wide() ? 6 : 4, 1, { win: 'archive' }), b: new Cut(wide() ? 6 : 4, 1, { win: 'hunt' }) }),
  nebula: () => ({ tint: new Parts(CODE.map((_, i) => 'tint-' + (i > 1 && i < 4 ? 'out' : i > 3 && i < 6 ? 'in' : 'none') + ' n' + i)), old: new Bits('hunt', () => { const p = spot('#w-hunt .pic'); return CODE.map((_, i) => ({ ...p, top: p.top + p.height * i / 7, height: p.height / 7 })); }, { live: true }), now: new Bits('nebula', () => CODE.map((z) => zone('nebula', z))) }),
  play: () => ({ rings: new Cut(5, 1, { win: 'nebula' }, null, { ring: 1 }) }),
  packages: () => ({ slots: new Parts(TILES.map((_, i) => 'slot n' + i)), tiles: new Bits('play', () => TILES.map((z) => zone('play', z))) }),
  device: () => ({ back: new Parts(['tab', 'back'], under), front: new Parts(['front']), row: new Bits('packages', () => [zone('packages', ROW)], { live: true }) }),
};
const cut = (id) => (cuts[id] ??= SETS[id]());
const ready = (id) => { if (!SETS[id] || still) return; for (const c of Object.values(cut(id))) c.early ? c.early() : soon(() => { if (!c.fresh && !c.on) c.draw(); }); };
const shade = (n, b, o) => { const s = shades[n]; s.style.opacity = o; if (o > .01) s.style.cssText = `opacity:${o};left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`; };
const swap = (c, a, b, from, to, t) => { const on = t > from && t < to; c.forEach((x) => x.use(on)); show(a, t > from ? 0 : 1); show(b, t < to ? 0 : 1); return on; };

const disc = (w, h, x, y, r) => `inset(${y - r}px ${w - x - r}px ${h - y - r}px ${x - r}px round ${r}px)`;
const into = {
  taskbar(t) {
    const h = S('hero').el, a = boxOf('pulse'), b = boxOf('bar'), out = t > 0 && t < 1; h.classList.toggle('clear', out);
    talk('hero', 1 - ease(t, 0, .16)); talk('taskbar', ease(t, .84, 1));
    const c = Math.max(vw / b.width, vh / b.height) * 1.06, k = ease(t, .02, .56), z = mix(c, 1, k), mid = { x: mix(vw / 2, cx(b), k), y: mix(vh / 2, cy(b), k) };
    const desk = around(mid.x, mid.y, b.width * z, b.height * z);
    if (t >= 1) rest('bar'); else { place3('bar', desk); show(winOf('bar'), ease(t, 0, .2)); }
    const open = ease(t, .5, .84); winOf('bar').style.setProperty('--open', `${((1 - open) * 50).toFixed(2)}%`); $('.icons', winOf('bar')).style.opacity = open < 1 ? 0 : 1;
    if (t <= 0 || t >= 1) { rest('pulse'); if (t >= 1) show(winOf('pulse'), 0); return; }
    const small = lerp(a, around(cx(desk), desk.top + desk.height * .45, Math.min(a.width, desk.width * .7), Math.min(a.width, desk.width * .7) * a.height / a.width), k), down = part(t, .56, .84) ** 1.7;
    const home = { left: desk.left + desk.width * .012, top: desk.top + desk.height * .955, width: desk.width * .1, height: desk.height * .03 };
    const now = { ...lerp(small, home, down), left: mix(small.left, home.left, down ** .7) }; place3('pulse', now, `perspective(1200px) rotateX(${down * -34}deg)`); show(winOf('pulse'), 1 - ease(t, .79, .84));
  },
  keys(t) {
    const a = boxOf('bar'), b = boxOf('keys'), k = ease(t, .08, .72), now = lerp(a, b, k); talk('taskbar', 1 - ease(t, 0, .12)); talk('keys', ease(t, .8, 1));
    if (t <= 0) rest('bar'); else { place3('bar', now); show(winOf('bar'), t < .52 ? 1 : 0); }
    if (t >= 1) rest('keys'); else { place3('keys', now); show(winOf('keys'), ease(t, .1, .5)); }
    const from = [16, 183, 750, 855];
    $$('.keys kbd').forEach((el, i) => {
      const q = ease(t, .1 + i * .07, .6 + i * .08), b2 = kbds[i]; if (q >= 1) { el.style.transform = el.style.opacity = ''; return; }
      const x = now.left + now.width * (wide() ? from[i] / 1280 : .2 + i * .2), yy = now.top + now.height * .97;
      el.style.transform = `translate3d(${(x - cx(b2)) * (1 - q)}px,${(yy - cy(b2)) * (1 - q) - Math.sin(q * Math.PI) * 72}px,0) rotate(${Math.sin(q * Math.PI) * (i % 2 ? 9 : -9)}deg) scale(${mix(.3, 1, q)})`; show(el, ease(t, .1 + i * .07, .18 + i * .07));
    });
  },
  files(t) {
    const st = S('files').stage, i = $$('.keys button').findIndex((b) => b.ariaSelected === 'true' || b.getAttribute('aria-selected') === 'true'), key = kbds[Math.max(0, i)], card = $('.keycard');
    talk('keys', 1 - ease(t, 0, .14)); talk('files', ease(t, .82, 1)); $('.keys').style.opacity = t > 0 ? 1 - ease(t, .02, .16) : '';
    const k = ease(t, .1, .92), size = lerp(key, full(), k ** 1.35), turn = ease(t, .24, .76) * 180, lift = Math.sin(k * Math.PI) * -vh * .06, front = turn < 90;
    const from = k > 0 && k < 1; card.style.display = from && front ? 'grid' : ''; winOf('keys').style.transform = t > 0 && t < 1 ? `translate3d(0,0,0) scale(${1 - ease(t, .1, .6) * .12})` : ''; show(winOf('keys'), 1 - ease(t, .5, .74));
    if (from && front) { card.textContent = $$('.keys kbd')[Math.max(0, i)].textContent; card.style.width = key.width + 'px'; card.style.height = key.height + 'px'; card.style.transform = `translate3d(${cx(size)}px,${cy(size) + lift}px,0) perspective(1600px) rotateX(${turn}deg) scale(${size.width / key.width},${size.height / key.height}) translate(-50%,-50%)`; }
    st.style.opacity = t <= 0 || (from && front) || !k ? 0 : ''; if (t >= 1 || k >= 1) { st.style.transform = st.style.clipPath = ''; return; }
    if (!front) { const s = Math.max(size.width / vw, .02), h = size.height / vh; st.style.transform = `translate3d(${cx(size) - vw / 2}px,${cy(size) + lift - vh / 2}px,0) perspective(1600px) rotateX(${turn - 180}deg) scale(${s},${h})`; st.style.clipPath = `inset(0 round ${(1 - k) * 48}px)`; }
  },
  files2(t) {
    const { rows } = cut('files2'), a = winOf('files'), b = winOf('terminal'), box = boxOf('files'), on = swap([rows], a, b, .1, .9, t);
    shades[0].classList.add('pale'); shade(0, box, on ? 1 : 0); if (!on) { shades[0].classList.remove('pale'); return; }
    rows.cells.forEach((_, i) => { const q = ease(t, .1 + i * .04, .42 + i * .04); rows.set(i, rows.part(box, i), `translateZ(${Math.sin(q * Math.PI) * 40}px) rotateX(${q * 180}deg)`); });
  },
  looks(t) {
    const { doors } = cut('looks'), a = S('files').stage; talk('files', 1 - ease(t, 0, .1)); talk('looks', ease(t, .84, 1));
    const on = t > .1 && t < .94; doors.use(on); a.style.opacity = t > .1 ? 0 : '';
    const k = ease(t, .1, .94), z = mix(.8, 1, ease(t, .1, .9)); winOf('looks').style.transform = t >= 1 ? '' : `scale(${z})`; show(winOf('looks'), t > .1 ? 1 : 0); if (!on) return;
    doors.set(0, doors.part(full(), 0), `translateX(${-vw / 4}px) rotateY(${k * -112}deg) translateX(${vw / 4}px)`); doors.set(1, doors.part(full(), 1), `translateX(${vw / 4}px) rotateY(${k * 112}deg) translateX(${-vw / 4}px)`);
  },
  courier(t) {
    const { fold, rear, mail: post } = cut('courier'), a = boxOf('looks'), b = boxOf('courier'), m = mail(), w = winOf('courier'); talk('looks', 1 - ease(t, 0, .1)); talk('courier', ease(t, .84, 1));
    const on = t > .1 && t < .54, env = t > .42 && t < .94; fold.use(on); rear.use(env); post.use(env); if (env) under.style.zIndex = 0; show(winOf('looks'), t > .1 ? 0 : 1); shade(0, a, on ? 1 - ease(t, .1, .2) : 0);
    if (on) {
      const k = ease(t, .1, .46), whole = lerp(a, { left: m.left + 8, width: m.width - 16, top: m.top + 8 - (m.height - 16) * .96, height: (m.height - 16) * 2.92 }, k), up = ease(t, .14, .36) * 178, down = ease(t, .24, .46) * 178, h = whole.height / 3;
      fold.set(1, fold.part(whole, 1)); fold.set(2, fold.part(whole, 2), `translateY(${-h / 2}px) rotateX(${up}deg) translateY(${h / 2}px)`, 1, `rgb(230 232 252/${ease(t, .18, .32)})`); fold.set(0, fold.part(whole, 0), `translateY(${h / 2}px) rotateX(${-down}deg) translateY(${-h / 2}px) translateZ(1px)`, 1, `rgb(230 232 252/${ease(t, .28, .42)})`);
    }
    const o = ease(t, .42, .48), open = ease(t, .5, .66), fall = part(t, .66, .87) ** 1.6 * (vh - m.top + m.height * .7), y0 = `translate3d(0,${fall}px,0)`;
    if (env) { for (const el of [rear.rear, rear['flap in'], post.pocket, post.flap]) fit(el, m); rear.rear.style.transform = post.pocket.style.transform = y0; rear.rear.style.opacity = post.pocket.style.opacity = o; post.flap.style.transform = `${y0} perspective(${m.width * 1.5}px) rotateX(${-open * 180}deg)`; rear['flap in'].style.transform = `${y0} perspective(${m.width * 1.5}px) rotateX(${180 - open * 180}deg)`; post.flap.style.opacity = open < .5 ? o : 0; rear['flap in'].style.opacity = open < .5 ? 0 : 1; }
    if (t >= 1) { rest('courier'); return; }
    show(w, t > .5 ? 1 : 0); const s = m.width * .9 / b.width, g = ease(t, .7, .97), rise = ease(t, .58, .78), inside = { left: cx(m) - b.width * s / 2, top: m.top + m.height * .05 - rise * m.height * .62, width: b.width * s, height: b.height * s }, p = lerp(inside, b, g), z = p.width / b.width, low = m.top + m.height * .97 + fall;
    place3('courier', p); const over = Math.max(0, p.top + p.height - low) / z; w.style.clipPath = over > 0 ? `inset(-96px -96px ${over}px)` : '';
  },
  vault(t) {
    const { purse: all } = cut('vault'), { ring, bill } = all, a = boxOf('courier'), b = boxOf('vault'), w = winOf('vault'), from = zone('courier', AMOUNT), to = zone('vault', DONUT); talk('courier', 1 - ease(t, 0, .1)); talk('vault', ease(t, .86, 1));
    const on = t > .04 && t < .92; all.use(on); reel('courier', ease(t, 0, .1)); if (t <= 0) rest('courier'); else { const z = 1 - ease(t, .06, .5) * .14; place3('courier', around(cx(a), cy(a), a.width * z, a.height * z)); show(winOf('courier'), 1 - ease(t, .24, .5)); }
    if (t >= 1) { rest('vault'); return; }
    const P = pen(), D = purse(), m = ease(t, .56, .82), c = lerp(P, to, m), q = ease(t, .04, .4), far = Math.hypot(b.width, b.height) * 1.1, z = c.width / to.width, r = mix(c.width * .5 * ease(t, .55, .66), far, ease(t, .58, .94) ** 1.5) / z;
    show(w, t > .55 ? 1 : 0); place3('vault', around(cx(c) + (cx(b) - cx(to)) * z, cy(c) + (cy(b) - cy(to)) * z, b.width * z, b.height * z)); w.style.clipPath = t < .55 ? '' : disc(b.width, b.height, cx(to) - b.left, cy(to) - b.top, r); if (!on) return;
    fit(ring, P); ring.style.transform = `translate3d(${cx(c) - cx(P)}px,${cy(c) - cy(P)}px,0) scale(${c.width / D})`; sweep(ring, D, ease(t, .24, .58)); ring.style.opacity = 1 - ease(t, .82, .91);
    bill.textContent ||= '$84.20'; bill.w ||= bill.offsetWidth; const s = mix(from.width, D * .5, q) / bill.w; bill.style.transform = `translate3d(${mix(cx(from), cx(P), q)}px,${mix(cy(from), cy(P), q) - Math.sin(q * Math.PI) * vh * .05}px,0) scale(${s}) translate(-50%,-50%)`; bill.style.opacity = Math.min(ease(t, .04, .1), 1 - ease(t, .52, .62));
  },
  time(t) {
    const a = S('vault').stage, b = S('time').stage, d = spot('.donut'), x = cx(d), yy = cy(d), hole = d.width * .33; talk('vault', 1 - ease(t, 0, .14)); talk('time', ease(t, .84, 1));
    const far = Math.hypot(Math.max(x, vw - x), Math.max(yy, vh - yy)) * 1.15, k = ease(t, .1, .9), s = (far / hole) ** k, r = hole * s * ease(t, .06, .2), w = winOf('engine');
    a.style.transform = t > 0 && t < 1 ? `scale(${s})` : ''; a.style.transformOrigin = `${x}px ${yy}px`; a.style.opacity = t >= 1 ? 0 : '';
    const e = boxOf('engine'), on = t > 0 && t < 1, D = Math.hypot(Math.max(x - e.left, e.left + e.width - x), Math.max(yy - e.top, e.top + e.height - yy)); well.style.display = on ? 'block' : ''; well.style.transform = `translate3d(${x}px,${yy}px,0) scale(${r / 320})`;
    b.style.backgroundColor = ''; w.style.transformOrigin = t < 1 ? `${x - e.left}px ${yy - e.top}px` : ''; w.style.transform = t < 1 ? `scale(${Math.min(mix(.24, 1, ease(t, .1, .96)), r * .94 / D)})` : '';
  },
  time2(t) {
    const w = winOf('engine'), h = winOf('horizon'), k = ease(t, .06, .9); w.style.transformOrigin = '50% 0'; w.style.transform = t > 0 ? `perspective(2600px) rotateX(${k * 104}deg)` : ''; show(w, 1 - ease(t, .74, .84)); show(h, t > .04 ? 1 : 0); h.style.transform = t < 1 ? `scale(${mix(.94, 1, k)})` : ''; h.style.filter = t < 1 && t > 0 ? `brightness(${mix(.5, 1, k)})` : '';
  },
  ask(t) {
    const st = S('time').stage, log = boxOf('log'), askB = boxOf('ask'), row = { left: log.left + log.width * .043, top: log.top + log.height * .125, width: log.width * .914, height: log.height * .1 }; talk('time', 1 - ease(t, 0, .12)); talk('ask', ease(t, .36, .56));
    const k = ease(t, .04, .48), s = mix(1, row.width / vw, k), high = mix(vh, row.height / s, k), mx = mix(vw / 2, cx(row), k), my = mix(vh / 2, cy(row), k);
    const out = t > 0 && t < 1; st.style.backgroundColor = out ? `rgb(${HORIZON})` : ''; st.style.transformOrigin = '50% 50%'; st.style.transform = out ? `translate3d(${mx - vw / 2}px,${my - vh / 2}px,0) scale(${s})` : ''; st.style.clipPath = out && k > 0 ? `inset(${(vh - high) / 2}px 0 round ${mix(0, 14 / s, k)}px)` : ''; st.style.opacity = t >= 1 ? 0 : t > .46 ? 1 - ease(t, .46, .54) : '';
    const u = ease(t, .28, .72), n = ease(t, .56, .94), a = winOf('log'), b = winOf('ask');
    show(a, t > .26 ? 1 : 0); show(b, t > .56 ? 1 : 0); if (t >= 1) { rest('log'); rest('ask'); return; }
    const edge = (q, side) => { const o = q ** 4 * 96; return `inset(calc(${mix(12.500, 0, q)}% - ${o}px) calc(${mix(side, 0, q)}% - ${o}px) calc(${mix(77.500, 0, q)}% - ${o}px) round 14px)`; }; a.style.clipPath = t > .26 ? edge(u, 4.300) : ''; b.style.clipPath = t > .56 ? edge(n, 0) : ''; b.style.transform = `translate3d(${(cx(log) - cx(askB)) * (1 - n)}px,${(cy(log) - cy(askB)) * (1 - n)}px,0)`;
  },
  study(t) {
    const { book, leaf } = cut('study'), b = boxOf('observatory'), st = S('ask').stage; talk('ask', 1 - ease(t, 0, .1)); talk('study', ease(t, .84, 1));
    const one = t > .1 && t < .58, two = t >= .34 && t < .92; book.use(one); leaf.use(two); st.style.opacity = t > .1 ? 0 : ''; show(winOf('observatory'), t < .92 ? 0 : 1); shade(1, b, two ? ease(t, .82, .92) : 0);
    if (one) { const k = ease(t, .1, .58), z = mix(1, .62, k), p = around(vw / 2, vh / 2, vw * z, vh * z), q = p.width / 4; for (const i of [0, 1]) { const d = i ? 1 : -1; book.set(i, book.part(p, i), `translateX(${-d * q}px) rotateY(${d * -88 * k}deg) translateX(${d * q}px)`); } }
    if (two) { const k = ease(t, .34, .92), p = lerp(around(vw / 2, vh / 2, b.width * .62, b.height * .62), b, k), q = p.width / 4; for (const i of [0, 1]) { const d = i ? 1 : -1; leaf.set(i, leaf.part(p, i), `translateX(${-d * q}px) rotateY(${d * -88 * (1 - k)}deg) translateX(${d * q}px)`); } }
  },
  weather(t) {
    const a = boxOf('observatory'), b = boxOf('atmosphere'), line = vh * .62; talk('study', 1 - ease(t, 0, .12)); talk('weather', ease(t, .84, 1));
    const k = ease(t, .06, .46), n = ease(t, .44, .94), one = t < .54;
    show(winOf('observatory'), 1 - ease(t, .46, .54)); show(winOf('atmosphere'), ease(t, .4, .48));
    if (t > 0 && one) place3('observatory', around(mix(cx(a), vw / 2, k), mix(cy(a), line, k), mix(a.width, vw * 1.02, k), a.height), `perspective(1800px) rotateX(${k * 80}deg)`); else rest1('observatory', t <= 0);
    if (t > .4 && t < 1) place3('atmosphere', around(cx(b), mix(line, cy(b), n), mix(vw * 1.02, b.width, n), b.height), `perspective(1800px) rotateX(${(1 - n) * -80}deg)`); else if (t >= 1) rest('atmosphere');
  },
  week(t) {
    const a = boxOf('atmosphere'), b = boxOf('orbit'), R = Math.min(vw, vh) * (wide() ? .2 : .3); talk('weather', 1 - ease(t, 0, .12)); talk('week', ease(t, .7, .92));
    const go = ease(t, .22, .82), turn = -Math.PI * .85 + go * Math.PI * 1.7 + Math.PI / 2, rx = Math.min(vw * (wide() ? .3 : .22), vh * .52), deep = Math.sin(turn), p = { x: vw / 2 + Math.cos(turn) * rx * -1, y: vh / 2 + deep * vh * .14 }, near = 1 + deep * (wide() ? .28 : .12);
    const lay = (id, box, k) => {
      const el = winOf(id), pic = spot(`#w-${id} .pic`), hb = pic.top - box.top, m = Math.min(box.width, pic.height) * .46, s = mix(1, R * near / m, k), top = (hb + pic.height / 2 - m) * k, low = (pic.height / 2 - m) * k, side = (box.width / 2 - m) * k, off = (top - low) / 2 * s;
      el.style.transform = `translate3d(${mix(cx(box), p.x, k) - cx(box)}px,${mix(cy(box), p.y, k) - off - cy(box)}px,0) scale(${s})`; el.style.clipPath = k > 0 ? `inset(${top}px ${side}px ${low}px round ${mix(12, m, Math.min(1, k * 1.6))}px)` : '';
    };
    const f = ease(t, .06, .34), g = 1 - ease(t, .58, .93), m = ease(t, .46, .54);
    if (t <= 0) rest('atmosphere'); else { lay('atmosphere', a, f); show(winOf('atmosphere'), t > .54 ? 0 : 1); }
    if (t >= 1) rest('orbit'); else { lay('orbit', b, g); show(winOf('orbit'), m); }
  },
  week2(t) {
    const a = winOf('orbit'), b = winOf('archive'), q = boxOf('archive'), k = ease(t, .04, .92), s = mix(0, 1.5, k ** 1.6), turn = (1 - k) * .9, P = [[0, -.62], [.4, -.3], [.46, .16], [.1, .62], [-.3, .5], [-.46, .02], [-.34, -.36]];
    show(b, t > .03 ? 1 : 0); a.style.filter = t > 0 ? `brightness(${1 - k * .4})` : '';
    b.style.clipPath = t < 1 ? `polygon(${P.map(([x, yy]) => { const c = Math.cos(turn), d = Math.sin(turn), m = Math.max(q.width, q.height) * s; return `${(q.width / 2 + (x * c - yy * d) * m).toFixed(1)}px ${(q.height / 2 + (x * d + yy * c) * m).toFixed(1)}px`; })})` : ''; b.style.transform = t < 1 ? `scale(${mix(.86, 1, k)})` : '';
  },
  hunt(t) {
    const { a, b } = cut('hunt'), A = boxOf('archive'), B = boxOf('hunt'), one = t > .1 && t < .57, two = t >= .43 && t < .92; talk('week', 1 - ease(t, 0, .1)); talk('hunt', ease(t, .84, 1));
    a.use(one); b.use(two); show(winOf('archive'), t > .1 ? 0 : 1); show(winOf('hunt'), t < .92 ? 0 : 1); show(winOf('orbit'), 1 - ease(t, .04, .3)); shade(0, A, one ? 1 - ease(t, .1, .2) : 0); shade(1, B, two ? ease(t, .82, .92) : 0);
    const f = Math.min(ease(t, .1, .43), 1 - ease(t, .57, .92)), th = f * 74, mid = lerp(A, B, .5);
    for (const [c, on, from, o] of [[a, one, A, 1], [b, two, B, ease(t, .43, .56)]]) {
      if (!on) continue;
      const p = lerp(from, mid, f), w = p.width / c.n, step = w * Math.cos(th * Math.PI / 180);
      c.cells.forEach((_, i) => c.set(i, around(cx(p) + (i - (c.n - 1) / 2) * step, cy(p), w, p.height), `rotateY(${i % 2 ? th : -th}deg)`, o, `rgb(0 0 0/${(i % 2 ? .5 : .12) * f})`));
    }
  },
  nebula(t) {
    const { tint, old, now } = cut('nebula'), A = spot('#w-hunt .pic'), B = boxOf('nebula'), w = winOf('nebula'), h = winOf('hunt'); talk('hunt', 1 - ease(t, 0, .1)); talk('nebula', ease(t, .86, 1));
    const on = t > .06 && t < .95; for (const c of [tint, old, now]) c.use(on); if (t <= 0) rest('hunt'); else { const all = boxOf('hunt'); show(h, t < .95 ? 1 - ease(t, .06, .2) : 0); h.style.clipPath = on ? `inset(0 0 ${all.height - (A.top - all.top)}px)` : ''; }
    if (t >= 1) { rest('nebula'); return; }
    const F = CODE.map((z) => zone('nebula', z)), last = F[6], area = { left: F[0].left, top: F[0].top, width: F[0].width, height: last.top + last.height - F[0].top }, W = Math.min(A.width, vw - 32), D = around(vw / 2, vh / 2, W, W * area.height / area.width);
    const k = ease(t, .5, .94), wide2 = D.width * (area.width / D.width) ** k, j = (D.width - wide2) / (D.width - area.width || 1), C = around(mix(cx(D), cx(area), j), mix(cy(D), cy(area), j), wide2, wide2 * area.height / area.width), z = C.width / area.width;
    show(w, ease(t, .46, .64)); place3('nebula', around(cx(C) + (cx(B) - cx(area)) * z, cy(C) + (cy(B) - cy(area)) * z, B.width * z, B.height * z)); if (!on) return;
    F.forEach((f, i) => { const s = .07 + i * .03, q = ease(t, s, s + .3), line = { left: C.left, top: C.top + C.height * i / 7, width: C.width, height: C.height / 7 }, box = lerp({ ...A, top: A.top + A.height * i / 7, height: A.height / 7 }, line, q), el = Object.values(tint).find((x) => x?.classList?.contains('n' + i)), end = 1 - ease(t, .86, .94);
      el.style.transform = `translate3d(${box.left}px,${box.top}px,0) scale(${box.width / 100},${box.height / 100})`; el.style.opacity = ease(q, .1, .5) * end; old.set(i, box, 1 - ease(q, .5, .84)); now.set(i, line, ease(q, .62, 1) * (t > .9 ? 1 - ease(t, .9, .95) : 1)); });
  },
  play(t) {
    const { rings } = cut('play'), A = boxOf('nebula'), B = boxOf('play'), w = winOf('play'); talk('nebula', 1 - ease(t, 0, .1)); talk('play', ease(t, .86, 1));
    const on = t > .1 && t < .92; rings.use(on); show(winOf('nebula'), t > .1 ? 0 : 1); shade(0, A, on ? 1 - ease(t, .1, .18) : 0); const k = ease(t, .1, .94);
    if (t >= 1) rest('play'); else { show(w, ease(t, .1, .24)); const z = mix(.16, 1, k ** 1.3), p = around(mix(cx(A), cx(B), k), mix(cy(A), cy(B), k), B.width * z, B.height * z); place3('play', p, `rotate(${(1 - k) * -50}deg)`); w.style.clipPath = k < 1 ? `inset(${50 - mix(46, 92, k)}% round ${mix(46, 92, k)}%)` : ''; }
    if (on) rings.cells.forEach(({ sheets: [c] }, i) => { const j = 4 - i, q = ease(t, .1 + j * .05, .62 + j * .07), z = 1 + q * 2.6; rings.set(i, around(mix(cx(A), vw / 2, k), mix(cy(A), vh / 2, k), c.w * z, c.h * z), `rotate(${(i % 2 ? -1 : 1) * q * (50 + j * 22)}deg)`, 1 - ease(q, .5, .95)); });
  },
  packages(t) {
    const { slots, tiles } = cut('packages'), A = boxOf('play'), B = boxOf('packages'), w = winOf('packages'), u = spot('#w-packages .map').width / 1280, ua = spot('#w-play .map').width / 1280, bar = spot('#w-packages .pic').top - B.top; talk('play', 1 - ease(t, 0, .1)); talk('packages', ease(t, .84, 1));
    const on = t > .1 && t < .95, gone = 1 - ease(t, .2, .34); slots.use(on); tiles.use(on); reel('play', ease(t, 0, .1)); show(winOf('play'), gone);
    if (t >= 1) rest('packages'); else { show(w, ease(t, .34, .4)); const edge = bar + (265 + (t - .5) / .05 * 63) * u; w.style.clipPath = `inset(-96px -96px ${Math.max(-96, B.height - edge)}px)`; } if (!on) return;
    const all = Object.values(slots).filter((x) => x?.classList?.contains('slot')), big = Math.min(1.7, (vw - 32) / (430 * ua));
    TILES.forEach((T, i) => { const from = zone('play', T), up = ease(t, .1, .34), s = .3 + i * .05, q = ease(t, s, s + .22), hover = around(vw / 2 + (i % 4 - 1.5) * 107.5 * ua * big, vh * .56 + ((i > 3) - .5) * 98 * ua * big, from.width * big, from.height * big), size = 32 / 32 * u, row = spot('#w-packages .map'), land = around(row.left + 994 * u, row.top + (234 + i * 63) * u + 12 * size, 100 * size, 90 * size), p = lerp(lerp(from, hover, up), land, q);
      fit(all[i], from); all[i].style.opacity = ease(t, .1, .14) * gone; p.left += Math.sin(q * Math.PI) * vw * .05; tiles.set(i, p, 1 - ease(t, s + .2, s + .25)); const c = ease(q, .1, .7); tiles.cells[i].style.clipPath = `inset(${17 / .9 * c}% ${34 * c}% ${41 / .9 * c}% ${34 * c}% round ${mix(10, 7, c) * ua}px)`; });
  },
  device(t) {
    const { back, front, row } = cut('device'), A = boxOf('packages'), f = folder(), st = S('device').stage, w = winOf('packages'); talk('packages', 1 - ease(t, 0, .12)); talk('device', ease(t, .86, 1));
    const on = t > .04 && t < .9; for (const c of [back, front, row]) c.use(on); if (on) under.style.zIndex = 1;
    if (t <= 0) rest('packages'); else { const z = 1 - ease(t, .06, .44) * .1; place3('packages', around(cx(A), cy(A), A.width * z, A.height * z)); show(w, 1 - ease(t, .16, .42)); }
    const q = ease(t, .05, .38), open = ease(t, .46, .72), fall = part(t, .6, .88) ** 1.6 * (vh - f.top + f.height * .4), k = ease(t, .54, .96);
    if (on) {
      const from = zone('packages', ROW), box = lerp(from, f, q), tall = { ...f, top: f.top - f.height * .14, height: f.height * .5 }; fit(front.front, f); fit(back.back, f); fit(back.tab, tall);
      front.front.style.transform = `translate3d(${cx(box) - cx(f)}px,${box.top + box.height - f.top - f.height + fall}px,0) perspective(${f.width * 1.8}px) rotateX(${open * -58}deg) scale(${box.width / f.width},${box.height / f.height})`; front.front.style.opacity = ease(q, .1, .46);
      row.set(0, around(cx(box), cy(box), box.width, box.width * from.height / from.width), Math.min(ease(t, .04, .08), 1 - ease(q, .3, .64)));
      const o = ease(t, .36, .4); back.back.style.opacity = back.tab.style.opacity = o; back.back.style.transform = ''; back.tab.style.transform = `translate3d(0,${(1 - ease(t, .36, .48)) * f.height * .16}px,0)`;
    }
    const g = 1 - k, inn = .05, tip = open * 58 * Math.PI / 180, lip = f.top + f.height * 1.06 + fall - f.height * Math.cos(tip) / (1 - f.height * Math.sin(tip) / (f.width * 1.8)); st.style.opacity = t < .46 ? 0 : ''; st.style.clipPath = t < 1 ? `inset(${(f.top + f.height * inn) * g}px ${(vw - f.left - f.width * (1 - inn)) * g}px ${Math.max(0, vh - lip)}px ${(f.left + f.width * inn) * g}px round ${12 * g}px)` : '';
    const d = boxOf('data'); if (t < 1) { const z = mix(f.width * .84 / d.width, 1, k); place3('data', around(mix(cx(f), cx(d), k), mix(cy(f), cy(d), k), d.width * z, d.height * z)); } else rest('data');
  },
  end(t) {
    const st = S('device').stage, r = spot('.rest'), k = ease(t, .06, .8), R = coverR(cx(r), cy(r)) * ((r.width * .5) / coverR(cx(r), cy(r))) ** k; talk('device', 1 - ease(t, 0, .1)); const o = ease(t, .84, 1);
    st.style.clipPath = t > 0 && t < 1 ? `path('${starPath(cx(r), cy(r), R, (1 - k) * -.9)}')` : ''; st.style.opacity = t >= 1 ? 0 : t > .8 ? 1 - ease(t, .8, .92) : ''; show(winOf('data'), t < 1 ? 1 - ease(t, .1, .34) : 1); winOf('evening').style.transform = t < 1 ? `scale(${mix(1.14, 1, k)})` : '';
    for (const el of [$('.acts'), $('.close h2')]) show(el, o);
  },
};
const rest1 = (id, on) => { if (on) rest(id); };
const mail = () => { const s = Math.min(vw * 1.25, vh); return around(vw / 2, vh * .54, s * .7, s * .44); };
const folder = () => { const s = Math.min(vw * 1.2, vh); return around(vw / 2, vh * .54, s * .72, s * .46); };
const pen = () => around(vw / 2, vh / 2, purse(), purse());

const two = (id, k) => { const st = S(id).stage, o = 1 - ease(k, 0, .14), n = ease(k, .84, 1); mine($('.one', st), o); mine($('.two', st), n); const t = $('.tabs', st); if (t) mine(t, o); };
const move = {
  hero(v) {
    const k = ease(v, .05, .95), e = mix(heroEdge, -.04, k);
    hero.style.setProperty('--e', (e * 100).toFixed(3) + '%'); S('hero').edge = e;
    const gone = 1 - ease(v, .06, .5); heroSays.forEach((h) => { seen(h, gone); pos(h, 0, (1 - gone) * -16); }); seen(heroAct, gone); heroAct.style.pointerEvents = gone < .5 ? 'none' : '';
    heroWipe.classList.toggle('off', v > .04 && !still); const come = ease(v, 1, 1.35); mine(later, still ? 0 : come); pos(later, 0, (1 - come) * 24);
  },
  files(v) { const k = part(v, 1.5, 2.6); two('files', k); step('files2', k); },
  looks(v) {
    const was = looksIn; looksIn = ease(v, 0, .7); if (looksIn >= 1) grip = 1;
    const e = still ? looksAt : mix(.04, looksAt, Math.min(1, looksIn / grip)); S('looks').edge = e; if (!still && Math.min(was, looksIn) < 1 && !looksInput.matches(':active')) looksInput.value = (e * vw - 56) / (vw - 112) * 100; looks.style.setProperty('--e', (e * 100).toFixed(3) + '%');
    const b = boxes.looks; looks.style.setProperty('--in', (clamp((e * vw - b.left) / b.width) * 100).toFixed(3) + '%'); looksWipe.classList.toggle('off', !still && (v < .15 || v > 1.55));
  },
  time(v) { const k = part(v, 1.4, 2.4); two('time', k); step('time2', k); },
  week(v) { const k = part(v, 1.1, 2.1); two('week', k); step('week2', k); },
};
const PLAY = { pulse: ['hero', 1.1, 2.62], bar: ['taskbar'], keys: ['keys'], files: ['files', 0, 1.52], terminal: ['files', 2.58, 3.9], courier: ['courier'], vault: ['vault'], engine: ['time', 0, 1.42], horizon: ['time', 2.38, 3.7], log: ['ask'], ask: ['ask', .5], observatory: ['study'], atmosphere: ['weather'], orbit: ['week', 0, 1.12], archive: ['week', 2.08, 3.2], hunt: ['hunt'], nebula: ['nebula'], play: ['play'], packages: ['packages'] };
const past = {}, step = (id, t) => { if (past[id] === t && (t <= 0 || t >= 1)) return; past[id] = t; into[id](t); };

const GROUNDS = { hero: [5, 5, 6], taskbar: [5, 5, 6], keys: [5, 5, 6], files: [5, 5, 6], looks: [6, 7, 13], courier: [12, 15, 36], vault: [10, 17, 36], time: [24, 10, 5], ask: [4, 11, 26], study: [13, 12, 38], weather: [5, 27, 34], week: [6, 14, 28], hunt: [10, 14, 34], nebula: [17, 6, 31], play: [24, 15, 8], packages: [26, 8, 20], device: [26, 8, 20], end: [5, 5, 6] };
const HORIZON = [4, 11, 26], PAPER = ['files', 'ask', 'device'], groundEl = $('.ground');

function measure() {
  vh = S('taskbar').stage.offsetHeight; vw = root.clientWidth; y = scrollY; spots.clear(); boxes = {}; free(); let top = 0;
  for (const id of ids) { const s = scenes[id]; s.top = top; top += s.len * vh; for (const w of $$('.win', s.stage)) boxes[w.id.slice(2)] = place(w, s.stage); }
  kbds = $$('.keys kbd').map((k) => place(k, S('keys').stage));
  const h = boxes.pulse, u = phone.matches ? h.width / 600 : h.width / 1280, bar = phone.matches ? h.width * .1 : 0;
  papers.style.cssText = `--u:${u};--x:${h.left - 512 * u - (phone.matches ? 60 * u : 0)};--y:${h.top + bar - 318 * u - (phone.matches ? 108 * u : 0)}`;
  S('hero').mid = h.top + h.height * .52; hero.style.setProperty('--sy', S('hero').mid + 'px');
  const l = boxes.looks; S('looks').half = l.height / 2; S('looks').mid = cy(l); looks.style.setProperty('--sy', cy(l) + 'px');
  S('hero').cut = heroAct.offsetTop + $('.btn', heroAct).offsetTop - 12;
  const words = document.createRange();
  for (const id of ids) { const d = $('.say.top .d', S(id).el); S(id).wide = 0; if (d) { words.selectNodeContents(d); S(id).wide = words.getBoundingClientRect().right; } }
  for (const c of Object.values(cuts)) for (const x of Object.values(c)) x.fresh = false;
  star?.size(); last = {}; for (const k in past) delete past[k]; kick();
}

const rect = (q, r = 0) => () => { const b = spot(q); return { x: cx(b), y: cy(b), hw: b.width / 2, hh: b.height / 2, r }; };
const asBox = (f, r) => () => { const b = f(); return { x: cx(b), y: cy(b), hw: b.width / 2, hh: b.height / 2, r }; };
const flying = () => clamp(Math.min(vw, vh) * .062, 30, 60);
const sky = () => { const b = boxes.atmosphere, gap = vw - b.left - b.width, room = gap > 88, R = room ? Math.min(flying(), gap / 2 - 16) : 28; return { x: room ? b.left + b.width + gap / 2 : b.left + b.width - 24, y: room ? b.top + b.height * .16 : b.top - 4, hw: R, hh: R, cut2: vh * 2 }; };
const middle = (z = 1) => () => ({ x: vw / 2, y: vh / 2, hw: flying() * z, hh: flying() * z });
const WHITE = [.93, .94, .98, 1], INDIGO = [.36, .35, .93, 1];
const K = [
  { id: 'hero', a: 0, b: .95, at: () => ({ x: S('hero').edge * vw, y: S('hero').mid, hw: heroSize(), hh: heroSize(), bv: vh * 1.2, cut: S('hero').cut }), shape: 'star', alpha: 1 },
  { id: 'hero', a: 1.4, b: 2.7, at: rect('.home', 8), shape: 'box', col: [.24, .24, .26, 1], alpha: 0 },
  { id: 'taskbar', a: -.14, b: 1.8, at: rect('.strip', 14), shape: 'box', col: [.09, .09, .10, 1], alpha: 0, early: 1 },
  { id: 'keys', a: 0, b: 1.6, at: rect('.keys [aria-selected=true] kbd', 8), shape: 'box', col: INDIGO, alpha: 0 },
  { id: 'files', a: 0, b: 1.5, at: rect('.panebox', 6), shape: 'box', col: [.12, .12, .14, 1], alpha: 0 },
  { id: 'files', a: 2.6, b: 3.9, at: rect('.prompt'), shape: 'chevron', col: WHITE, alpha: 0 },
  { id: 'looks', a: 0, b: 1.6, at: () => ({ x: S('looks').edge * vw, y: S('looks').mid, hw: flying() * .9, hh: flying() * .9, bv: S('looks').half }), shape: 'star', alpha: 1 },
  { id: 'courier', a: -.56, b: -.5, at: () => { const m = mail(); return { x: cx(m), y: m.top + m.height * .58, hw: m.height * .13, hh: m.height * .13 }; }, shape: 'star', alpha: 1 },
  { id: 'courier', a: 0, b: 1.5, at: () => { const b = zone('courier', AMOUNT); return { x: cx(b), y: cy(b), hw: b.width / 2, hh: b.height / 2, r: 4 }; }, shape: 'box', col: [.90, .91, .99, 1], alpha: 0 },
  { id: 'vault', a: -.76, b: -.42, at: () => { const P = pen(), n = ease(vOf('vault') + 1, .24, .58) * Math.PI * 2 - Math.PI / 2, r = P.width * .425; return { x: cx(P) + Math.cos(n) * r, y: cy(P) + Math.sin(n) * r, hw: P.width * .1, hh: P.width * .1 }; }, shape: 'star', alpha: 1 },
  { id: 'vault', a: 0, b: 1.5, at: rect('.donut'), shape: 'ring', col: [.16, .62, .87, 1], alpha: 0 },
  { id: 'time', a: 0, b: 1.4, at: rect('.timer'), shape: 'ring', col: [.86, .48, .20, 1], alpha: 0 },
  { id: 'time', a: 2.4, b: 3.7, at: rect('.tray', 14), shape: 'box', col: [.23, .52, .96, 1], alpha: 0 },
  { id: 'ask', a: 0, b: 1.7, at: rect('.caret', 1), shape: 'box', col: INDIGO, alpha: 0 },
  { id: 'study', a: -.56, b: -.44, at: middle(1.2), shape: 'star', alpha: 1 },
  { id: 'study', a: 0, b: 1.5, at: rect('.card', 14), shape: 'box', col: [.95, .95, .99, 1], alpha: 0 },
  { id: 'weather', a: -.70, b: -.68, at: () => ({ x: vw / 2, y: vh * .62 + flying() * 1.5, hw: flying() * 1.2, hh: flying() * 1.2, cut2: vh * .62 }), shape: 'disc', col: [1, .80, .42, 1], alpha: 1, sun: 1 },
  { id: 'weather', a: -.48, b: -.42, at: () => ({ x: vw / 2, y: vh * .62 - flying() * 1.7, hw: flying() * 1.2, hh: flying() * 1.2, cut2: vh * .62 }), shape: 'disc', col: [1, .80, .42, 1], alpha: 1, stay: 1 },
  { id: 'weather', a: 0, b: .5, at: () => sky(), shape: 'disc', col: [1, .80, .42, 1], alpha: 1, stay: 1 },
  { id: 'weather', a: .8, b: 1.6, at: () => sky(), shape: 'moon', col: [.90, .92, 1, 1], alpha: 1, stay: 1 },
  { id: 'week', a: -.74, b: -.26, at: middle(1.25), shape: 'star', alpha: 1, turn: 1 },
  { id: 'week', a: 0, b: 1.1, at: rect('.habit', 14), shape: 'box', col: [.24, .52, .60, 1], alpha: 0 },
  { id: 'week', a: 2.1, b: 3.2, at: rect('.page', 8), shape: 'box', col: [.42, .24, .72, 1], alpha: 0 },
  { id: 'hunt', a: 0, b: 2.1, at: () => { const st = S('hunt').stage.getBoundingClientRect(), h = $('.hub').getBoundingClientRect(), on = $('.compass [aria-selected=true]').getBoundingClientRect(); return { x: h.left + 32, y: h.top - st.top + 32, hw: 6, hh: 24, point: Math.atan2(on.left + on.width / 2 - h.left - 32, 60) }; }, shape: 'needle', col: [.86, .72, .42, 1], alpha: 1 },
  { id: 'nebula', a: 0, b: 1.5, at: rect('.cursor', 8), shape: 'box', col: [.36, .16, .62, 1], alpha: 0 },
  { id: 'play', a: 0, b: 1.5, at: rect('.pad .cross'), shape: 'plus', col: INDIGO, alpha: 0 },
  { id: 'packages', a: 0, b: 1.2, at: rect('.undo', 10), shape: 'box', col: [.86, .42, .50, 1], alpha: 0 },
  { id: 'device', a: -.64, b: -.54, at: () => { const f = folder(); return { x: cx(f), y: cy(f), hw: f.height * .17, hh: f.height * .17 }; }, shape: 'star', alpha: 1 },
  { id: 'device', a: 0, b: 1.2, at: rect('.tabbox', 8), shape: 'box', col: [.22, .22, .23, 1], alpha: 0 },
  { id: 'end', a: -.10, b: 9, at: () => { const r = rect('.rest')(); return { ...r, hh: r.hw, lean: 1 }; }, shape: 'star', alpha: 1, born: 1 },
];
const vOf = (id) => (y - S(id).top) / vh;
let grow = 1;
const heroSize = () => flying() * 1.1 * grow;
let star = null;
try { if (!still) star = new Star($('canvas.star')); } catch {}
star?.canvas.addEventListener('back', () => { last.star = null; kick(); }); root.classList.toggle('flat', !star); root.classList.toggle('calm', still);

addEventListener('pointermove', (e) => { if (e.pointerType === 'touch') return; leanTo = [(e.clientX / vw - .5) * 1.1, (e.clientY / vh - .5) * .9]; if (vOf('end') > -.2) kick(); }, { passive: true });

function starAt() {
  const at = (k, e) => S(k.id).top + k[e] * vh; let i = 0; while (i < K.length - 1 && y > at(K[i], 'b')) i++;
  if (y >= at(K[i], 'a') || i === 0) return i;
  const from = at(K[i - 1], 'b'); return i - 1 + clamp((y - from) / Math.max(1, at(K[i], 'a') - from)) * .9995;
}
function starState(goal) {
  const i = Math.min(K.length - 1, Math.floor(goal)), t = goal - i, A = K[i], a = A.at(), base = { deep: 0, r: 0, bv: 0, bh: 0, point: 0, cut2: 0, rx: 0, ry: 0, rz: 0 };
  const whole = (k, q) => ({ ...base, ...q, col: k.col || WHITE, kind: k.shape === 'star' ? 1 : 0, alpha: k.alpha });
  if (t < .001 || i === K.length - 1) {
    const q = whole(A, a), min = Math.min(q.hw, q.hh), s = { ...q, a: A.shape, b: A.shape, t: 0, deep: Math.min(18, min * (q.kind ? .24 : .16)), rz: -q.point };
    if (A.turn) s.ry = Math.PI * 2 * ease(vOf(A.id), A.a, A.b);
    if (q.lean) { s.ry = lean[0]; s.rx = lean[1]; }
    return s;
  }
  const B = K[i + 1], b = B.at(), p = whole(A, a), q = whole(B, b), e = soft(t);
  if (B.born) return { ...q, a: 'star', b: 'star', t: 0, alpha: ease(t, .86, 1), deep: Math.min(18, q.hw * .24), ry: 0, rx: 0 };
  if (B.sun && A.shape !== 'disc') { const go = ease(t, 0, .7); return { ...p, a: 'star', b: A.shape, t: 0, kind: 1, hw: flying() * (1 - go), hh: flying() * (1 - go), alpha: go < 1 ? ease(t, 0, .15) : 0, deep: 8 }; }
  if (B.stay) return { ...q, a: A.shape, b: B.shape, t: e, ...Object.fromEntries(['x', 'y', 'hw', 'hh', 'r', 'alpha', 'cut2'].map((k) => [k, mix(p[k], q[k], e)])), col: p.col.map((c, n) => mix(c, q.col[n], e)), kind: 0, deep: Math.min(12, Math.min(q.hw, q.hh) * .16) };
  const big = (k, s) => k.alpha < .01 && Math.min(s.hw, s.hh) > 48, bornA = big(A, p), goneB = big(B, q), R = flying(), side = i % 2 ? 1 : -1, w = Math.sin(Math.PI * t), roll = Math.sin(Math.PI * clamp((t - .3) / .36));
  const k = soft(clamp((t - .06) / .88)), keep = Math.min(1, w * 1.5); let x = mix(p.x, q.x, k) + side * w * Math.min(vw * .10, 160), yy = mix(p.y, q.y, k) - w * vh * .05;
  x = mix(x, clamp(x, R * 1.4, vw - R * 1.4), keep); yy = mix(yy, clamp(yy, R * 1.6, vh - R * 1.6), keep);
  const leaving = t < .5, shape = leaving ? p : q, amount = leaving ? (bornA ? 0 : 1 - soft(clamp(t / .34))) : goneB ? 0 : soft(clamp((t - .62) / .38)), size = bornA && leaving ? soft(clamp(t / .3)) : goneB && !leaving ? 1 - soft(clamp((t - .72) / .28)) : 1;
  const fade = leaving ? mix(p.alpha, 1, soft(clamp(t / .12))) : mix(1, q.alpha, soft(clamp((t - (Math.max(q.hw, q.hh) > 120 ? .7 : .9)) / .1)));
  return { ...base, x, y: yy, hw: mix(R, shape.hw, amount) * size, hh: mix(R, shape.hh, amount) * size, r: shape.r, a: 'star', b: leaving ? A.shape : B.shape, t: amount, kind: 1 - amount * (1 - shape.kind), col: shape.col, alpha: size < 1 ? 1 : fade, bv: shape.bv * amount ** 3, bh: shape.bh * amount ** 3, deep: Math.min(18, Math.min(mix(R, shape.hw, amount), mix(R, shape.hh, amount)) * .24) * size, cut: shape.cut && amount > .5 ? shape.cut : 0, ry: Math.PI * 2 * soft(clamp((t - .28) / .4)) * side, rx: roll * .35, rz: -shape.point * amount + roll * .3 * side };
}
const PARTS = ['x', 'y', 'hw', 'hh', 'alpha', 't', 'ry', 'rx', 'rz', 'kind', 'bv', 'bh', 'r', 'cut2'];
function drawStar(dt) {
  const goal = starAt(); if (fly === null || Math.abs(goal - fly) > 1.5) fly = goal; else { fly += (goal - fly) * (1 - Math.exp(-dt * 24)); if (Math.abs(goal - fly) < .0008) fly = goal; }
  let leaning = 0; if (K[Math.floor(fly)].born) { lean = lean.map((v, n) => v + (leanTo[n] - v) * (1 - Math.exp(-dt * 6))); leaning = Math.abs(lean[0] - leanTo[0]) + Math.abs(lean[1] - leanTo[1]) > .002; }
  let s = starState(fly); const shaped = (q) => (q.t < 1 && q.a !== 'star') || (q.t > 0 && q.b !== 'star');
  if (fly !== goal) { const g = starState(goal); if (shaped(s) || shaped(g)) { fly = goal; s = g; } }
  if (trip) { const R = flying() * 1.5, m = trip.star; if (s.alpha < .01 && Math.min(s.hw, s.hh) > 48) s = { ...s, a: 'star', b: 'star', t: 0, kind: 1, hw: 0, hh: 0, alpha: 1 }; s = { ...s, a: 'star', b: s.t && s.b !== 'star' ? s.b : s.a, t: (1 - m) * (s.kind < 1 ? 1 : 0), kind: mix(s.kind, 1, m), ...Object.fromEntries([['x', vw / 2], ['y', vh / 2], ['hw', R], ['hh', R], ['alpha', 1], ['bv', 0], ['bh', 0], ['rx', 0], ['rz', 0]].map(([k, v]) => [k, mix(s[k], v, m)])), deep: mix(s.deep, 14, m), ry: trip.spin, cut: m > .1 ? 0 : s.cut, cut2: 0 }; }
  const same = last.star && last.star.b === s.b && PARTS.every((k) => Math.abs((s[k] || 0) - (last.star[k] || 0)) < .003);
  if (!same) { star.draw(s); last.star = s; }
  return leaning || Math.abs(goal - fly) > .0008;
}

function paintGround(i) {
  const id = ids[i], next = ids[i + 1]; let c = GROUNDS[id]; if (id === 'time') c = c.map((v, n) => mix(v, HORIZON[n], soft(part(vOf('time'), 1.4, 2.4))));
  if (next) { const t = PAPER.includes(id) ? (y > S(next).top - vh ? 1 : 0) : ease(vOf(next), -.8, -.2); c = c.map((v, n) => mix(v, GROUNDS[next][n], t)); }
  const css = `rgb(${c.map(Math.round)})`; if (css !== last.ground) groundEl.style.backgroundColor = last.ground = css;
}

const paperNow = () => { const next = ids[nowAt + 1]; return next && vOf(next) > -.5 ? PAPER.includes(next) : PAPER.includes(ids[nowAt]); };

const dock = $('header.dock'); let up = 0, lastY = y;
function placeDock() {
  const d = y - lastY; lastY = y; up = d < 0 ? up - d : d > 0 ? 0 : up;
  const under = scenes[ids.findLast((id) => scenes[id].top <= y + vh * .3)], free = y < vh * .1, away = !free && (up < 40 || small.matches || under?.wide > vw - 600);
  if (away !== last.away) { last.away = away; dock.classList.toggle('away', away); dock.inert = away; }
  const here = ['taskbar', 'files', 'courier', 'device'].filter((id) => y > scenes[id].top - vh * .5).pop();
  if (here !== last.here) { last.here = here; for (const a of $$('.links a', dock)) a.hash === '#' + here ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); }
}

const loaded = {};
const load = (id) => loaded[id] ??= Promise.all($$('picture img', S(id).el).map((img) => { img.loading = 'eager'; return (img.complete ? Promise.resolve() : new Promise((r) => { img.addEventListener('load', r, { once: true }); img.addEventListener('error', r, { once: true }); })).then(() => img.decode?.()).catch(() => {}); }));
const soon = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 600 }) : (f) => setTimeout(f, 60);
const INNER = { files: ['files2'] }, SOLO = { files: ['files', 'terminal'] };
let settle = 0, pace = 0, isOpen; const opened = new Promise((r) => { isOpen = r; });
const trim = (i) => { const keep = ids.slice(Math.max(0, i - 2), i + 4); for (const id of ids) if (!keep.includes(id)) { delete loaded[id]; scenes[id].primed = 0; } };
function ahead(i) {
  const id = ids[i]; load(id); if (!still) for (const k in PLAY) if (!S(PLAY[k][0]).live) films[k].free();
  load(ids[Math.min(ids.length - 1, i + 1)]).then(() => { if (i + 2 < ids.length) load(ids[i + 2]); });
  ids.forEach((x, n) => S(x).stage.classList.toggle('warm', Math.abs(n - i) === 1));
  for (const f of $$('.win[data-films]', S(id).el)) films[f.id.slice(2)].warm();
  const list = [...(INNER[id] || []), ids[i + 1], id].filter((n) => SETS[n]);
  for (const n in cuts) if (!list.includes(n)) for (const c of Object.values(cuts[n])) c.drop();
  const next = () => { const n = list.shift(); if (!n || settle !== mineAt) return; const at = ids.includes(n) ? ids.indexOf(n) : i; Promise.all([load(ids[Math.max(0, at - 1)]), load(ids[at])]).then(() => soon(() => { if (settle === mineAt) ready(n); next(); })); }, mineAt = settle; next();
  (async () => { for (const n of [i + 1, i - 1]) if (ids[n]) { await load(ids[n]); await new Promise(soon); await prime(ids[n], mineAt); } await drill(mineAt); })();
}
const half = (more = '') => `style="left:4px;transform:translate(.3px,.3px) scale(.91);${more}"`, aside = (more = '') => `style="left:4px;${more}"`;
const tile = (css) => `<i ${css}><img src="img/dark.png"></i>`, reel1 = (css = '') => `<video src="film/dark.mp4" ${css}></video>`, dim = 'opacity:.5';
const DRILL = [
  '<b><img src="img/dark.webp"></b><b><img src="img/dark.png"></b>',
  `<b><img src="img/dark.webp" ${half()}></b><b><img src="img/dark.png" ${half()}></b>`,
  `<b>${reel1()}</b><b>${reel1(`style="${dim}"`)}</b>`,
  `<b>${tile(half())}</b><b>${tile(half(dim))}</b>`,
  `<b>${reel1(half())}</b><b>${reel1(half(dim))}</b>`,
  `<b>${tile(aside())}</b><b>${tile(aside(dim))}</b><b>${reel1(aside())}</b><b>${reel1(aside(dim))}</b>`,
  `<b>${tile('')}</b><b>${tile(`style="${dim}"`)}</b><b>${tile('style="transform:scale(1.73)"')}</b><b>${tile(`style="transform:scale(1.73);${dim}"`)}</b>`,
  `<b class="sharp">${tile(half())}</b><b class="sharp">${tile(half(dim))}</b><b class="sharp"><img src="img/dark.webp" ${half()}></b>`,
  `<b><i ${half('background:#050506')}></i></b><b><i ${aside('background:#050506')}></i></b><b><img src="img/dark.webp" ${half()}><img src="img/dark.png" ${half()}><svg viewBox="0 0 10 10"><path d="M1 5q3-6 8 0" stroke="rgb(5 5 6/.5)" fill="none"/></svg></b>`,
];
async function drill(at) {
  await opened;
  while (DRILL.length && settle === at && !nowAt && !trip && !still) {
    const el = document.createElement('div'); el.className = 'drill'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = DRILL[0];
    await Promise.race([wait(1500), Promise.all([...$$('img', el).map((x) => x.decode()), ...$$('video', el).map((v) => { v.muted = v.loop = v.playsInline = true; return v.play(); })]).catch(() => {})]);
    if (settle !== at) return; document.body.append(el); for (const v of $$('video', el)) v.play().catch(() => {});
    for (let k = 0; k < 4; k++) await new Promise((r) => requestAnimationFrame(r)); el.remove(); DRILL.shift();
  }
}
let primed = null;
const unprime = () => { if (!primed) return; primed.style.translate = ''; primed.classList.remove('prime'); primed = null; };
async function prime(id, at) {
  const s = scenes[id]; if (settle !== at || trip || still || !s.bare || primed || s.primed === vw) return;
  const top = s.stage.getBoundingClientRect().top; if (Math.abs(top) < vh) return; s.primed = vw; primed = s.stage; primed.classList.add('prime'); primed.style.translate = `0 ${-top}px`;
  for (let k = 0; k < 4; k++) await new Promise((r) => requestAnimationFrame(r)); if (primed === s.stage) unprime();
}
const INSIDE = { files: 'files2', time: 'time2', week: 'week2' };
const forget = (n) => { delete past[ids[n]]; delete past[ids[n + 1]]; delete past[INSIDE[ids[n]]]; };
const cover = (id, color) => { if (id !== 'hero' && !PAPER.includes(id)) S(id).stage.style.backgroundColor = color; };
const free = (keep = []) => ids.forEach((id, n) => { const s = scenes[id]; if (!s.bare || keep.includes(n)) return; s.bare = false; s.stage.classList.remove('bare'); s.el.classList.remove('below'); cover(id, ''); forget(n); });
function lay(i) {
  const id = ids[i], list = [i + 1, i - 1].filter((n) => ids[n]);
  cover(id, last.ground); S(id).solid = true;
  for (const n of list) {
    const x = ids[n], s = scenes[x]; s.el.classList.add('below'); if (s.bare) continue; s.bare = true; const st = s.stage.style; st.opacity = st.transform = st.clipPath = st.transformOrigin = ''; st.setProperty('--say', 1);
    for (const w of $$('.win', s.stage)) rest(w.id.slice(2)); if (x === 'keys') $('.keys').style.opacity = ''; delete past[INSIDE[x]]; move[x]?.(n > i ? 0 : s.len - 1);
    cover(x, `rgb(${n < i && x === 'time' ? HORIZON : GROUNDS[x]})`); s.stage.classList.add('bare');
  }
}
let calmer = 0, nowAt = -1, held = [0, 0];
function rested() { if (Math.abs(scrollY - y) > 1) { calmer = setTimeout(rested, 140); return; } calmer = 0; pace = 0; settle++; kick(); ahead(Math.max(0, nowAt)); }
function frame(now) {
  raf = 0; const dt = Math.min(.05, Math.max(.001, (now - then) / 1000)), before = y; then = now; y = trip?.hold ?? scrollY;
  if (y !== before) unprime(); if (y !== before || !settle) { pace = Math.abs(y - before) / vh / dt; clearTimeout(calmer); calmer = setTimeout(rested, 140); }
  let i = ids.length - 1; while (i > 0 && y < scenes[ids[i]].top) i--; if (!trip) held = [i, (y - scenes[ids[i]].top) / vh]; if (nowAt !== i) { nowAt = i; trim(i); ids.forEach((id, n) => { if (!still && Math.abs(n - i) > 1) for (const k in PLAY) if (PLAY[k][0] === id) films[k].free(); }); load(ids[i]); if (ids[i + 1]) load(ids[i + 1]).then(() => { if (nowAt === i) { S(ids[i + 1]).stage.classList.add('warm'); ready(ids[i + 1]); for (const n of INNER[ids[i]] || []) ready(n); } }); if (ids[i + 2] && !trip) load(ids[i + 2]); }
  const next = ids[i + 1], alone = !still && !trip && (!next || vOf(next) <= -1), keep = alone ? [i - 1, i + 1] : [];
  free(keep); for (const s of Object.values(scenes)) if (s.solid && !(alone && s === scenes[ids[i]])) { s.solid = false; if (!s.bare) cover(s.el.id, ''); }
  let moving = null;
  ids.forEach((id, n) => {
    const s = scenes[id], v = (y - s.top) / vh, live = n === i || (n === i + 1 && v > -1);
    if (still) { if (!s.set) { s.set = true; move[id]?.(0); } return; }
    if (live !== s.live) { s.live = live; s.stage.classList.toggle('idle', !live); s.stage.inert = false; }
    if (live || s.was !== live) move[id]?.(v); s.was = live;
    if (n) { const t = clamp(v + 1); if (t > 0 && t < 1) moving = [id, t]; else step(id, t); }
  });
  if (moving) step(...moving);
  for (const k in PLAY) { const [id, a = 0, b = S(id).len - 1] = PLAY[k], v = vOf(id), on = still || (v > a - .02 && v < b + .02); if (!on) films[k].see(false); else if (pace < 1.2 && !trip) films[k].see(true); }
  paintGround(i); if (alone) lay(i); placeDock();
  if (star && drawStar(dt)) kick();
}
function kick() { if (!raf) { if (performance.now() - then > 100) then = performance.now() - 16; raf = requestAnimationFrame(frame); } }

let trip = null; const iris = $('.iris');
const landing = (id) => id === 'top' || id === 'hero' ? 0 : S(id).top + vh * (id === 'end' ? S(id).len - 1 : .3);
async function travel(id, focus = true) {
  const scene = id === 'top' ? 'hero' : id, el = S(scene)?.el; if (!el) return;
  const arrive = () => { scrollTo({ top: still ? el.offsetTop : landing(id), behavior: 'instant' }); if (focus) { if (!el.hasAttribute('tabindex')) el.tabIndex = -1; el.focus({ preventScroll: true }); } };
  if (still || !star || Math.abs(landing(id) - scrollY) < vh * .05) { arrive(); return; }
  const me = trip = { star: 0, spin: 0, hold: scrollY }, col = GROUNDS[scene], small = flying() * 1.5; iris.style.backgroundColor = `rgb(${col})`;
  const run = (ms, f) => new Promise((done) => { let gone = 0, prev = performance.now(); const go = (now) => { if (trip !== me) return done(); const dt = clamp(now - prev, 0, 34); gone += dt; prev = now; const t = clamp(gone / ms); me.spin += dt * .009; f(t); last.star = null; kick(); t < 1 ? requestAnimationFrame(go) : done(); }; requestAnimationFrame(go); });
  const hole = (R, turn) => { iris.style.clipPath = R > 0 ? `path(evenodd,'M0 0H${vw}V${vh + 200}H0Z${starPath(vw / 2, vh / 2, R, turn)}')` : 'none'; }, cover = coverR();
  hole(cover, -.8); iris.style.display = 'block'; load(scene);
  await run(460, (t) => { const k = soft(t); me.star = ease(t, 0, .8); hole(cover * (small * .9 / cover) ** k, -.8 * (1 - k)); });
  if (trip !== me) return; hole(0); me.hold = undefined; arrive(); y = scrollY; fly = null;
  let come = false; const max = performance.now() + 1500; Promise.all([load(scene), new Promise((r) => setTimeout(r, 90))]).then(() => { come = true; });
  while (!come && performance.now() < max && trip === me) await run(50, () => { me.star = 1; });
  await run(520, (t) => { const k = soft(t); me.star = 1 - ease(t, .25, 1); hole(cover * (small * .9 / cover) ** (1 - k), .8 * k); });
  if (trip !== me) return; const turns = Math.PI * 2; if (me.spin % turns > .01) await run(1, () => {}); trip = null; iris.style.display = ''; last.star = null; rested();
}
addEventListener('click', (e) => {
  const link = e.target.closest?.('a[href^="#"]'); if (!link || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault(); if (location.hash !== link.hash) history.pushState(null, '', link.hash); travel(link.hash.slice(1) || 'top');
});
history.scrollRestoration = 'auto';
addEventListener('popstate', () => { if (location.hash) travel(location.hash.slice(1), false); });
addEventListener('pagehide', () => { try { sessionStorage.lunaAt = JSON.stringify(scrollY > vh * .5 ? paperNow() ? '#e2ddd8' : last.ground : 0); } catch {} });
addEventListener('focusin', (e) => { const id = e.target.closest?.('.scene')?.id; if (!id || still || trip || !e.target.matches(':focus-visible') || e.target.id === id || S(id).live) return; scrollTo({ top: landing(id), behavior: 'instant' }); cancelAnimationFrame(raf); frame(performance.now()); });

if (still) for (const f of Object.values(films)) { if (!f.names.length) continue; f.pic.querySelectorAll(':scope > picture').forEach((p) => { const n = f.names[0]; $('img', p).src = `img/${n}-end.webp`; $$('source', p).forEach((s, i) => { if (i) s.remove(); else s.srcset = `img/${n}-end-p.webp`; }); }); }

for (const list of $$('.tabs')) slideMark(list, $('.mark', list));
slideMark($('.dock .links'), $('.dock .mark'), { hover: true });
for (const b of $$('.btn', dock)) { b.addEventListener('click', () => { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }); b.addEventListener('pointerleave', () => b.classList.remove('hit')); }
addEventListener('pageshow', () => { for (const b of $$('.btn', dock)) b.classList.remove('hit'); });
for (const f of [films.keys, films.hunt]) f.fig.addEventListener('pick', () => { spots.clear(); last.star = null; kick(); });
coastScroll();
addEventListener('scroll', kick, { passive: true });
addEventListener('resize', () => { if (S('taskbar').stage.offsetHeight === vh && root.clientWidth === vw) return; const [i, v] = held; measure(); if (still) { for (const s of Object.values(scenes)) s.set = false; } else if (!trip) scrollTo({ top: scenes[ids[i]].top + v * vh, behavior: 'instant' }); kick(); });

document.addEventListener('visibilitychange', () => { for (const f of Object.values(films)) if (f.seen) { if (document.hidden) f.made[f.name]?.pause(); else if (f.is === 'pause') f.made[f.name]?.play().catch(() => {}); } });

let done = root.dataset.opening === 'none', finish = () => {}, skip = () => {};
const skipped = new Promise((r) => { skip = r; });
for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(type, () => { done = true; skip(); finish(); }, { once: true, passive: true });
async function open() {
  const again = root.dataset.opening === 'again', bar = $('.boot'); let got = .04;
  const step = (n) => { got += n; bar.style.setProperty('--got', Math.min(1, got)); };
  const ready = (img) => (img.complete ? Promise.resolve() : new Promise((r) => { img.onload = img.onerror = r; })).then(() => img.decode?.().catch(() => {}));
  const jobs = root.dataset.wait !== undefined ? [] : [document.fonts.load('700 40px Face').catch(() => {}), ready(papers), ready($('#w-pulse img:not(.bar img)') || $('#w-pulse .pic img'))];
  jobs.forEach((j) => j.then(() => step(.32)));
  if (!done) { const began = performance.now(); await Promise.race([Promise.all(jobs), wait(4000), skipped]); if (!again && !done) await wait(Math.max(0, 360 - (performance.now() - began))); }
  measure(); root.dataset.ready = '';
  if (root.dataset.wait !== undefined) { frame(performance.now()); const now = Math.max(0, nowAt); await Promise.race([Promise.all([document.fonts.load('700 40px Face').catch(() => {}), load(ids[now]), now + 1 < ids.length && vOf(ids[now + 1]) > -1 && load(ids[now + 1])]), wait(2500)]); frame(performance.now()); if (star) star.g.readPixels(0, 0, 1, 1, star.g.RGBA, star.g.UNSIGNED_BYTE, new Uint8Array(4)); for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r)); delete root.dataset.wait; root.style.background = ''; }
  if (root.dataset.calm !== undefined) { await Promise.race([Promise.all(jobs), wait(2500)]); measure(); grow = 1; frame(performance.now()); if (star) star.g.readPixels(0, 0, 1, 1, star.g.RGBA, star.g.UNSIGNED_BYTE, new Uint8Array(4)); for (let i = 0; i < 2; i++) await new Promise((r) => requestAnimationFrame(r)); delete root.dataset.calm; }
  if (done || !star) { finish = () => {}; grow = 1; root.dataset.opening = 'done'; isOpen(); try { sessionStorage.luna = 1; } catch {} kick(); return; }
  const total = again ? 380 : 1500, start = performance.now(); let rate = 1, spent = 0, prev = start;
  finish = () => { rate = 12; document.getAnimations().filter((a) => a.animationName?.startsWith('open-')).forEach((a) => a.updatePlaybackRate(12)); };
  if (again) document.getAnimations().filter((a) => a.animationName?.startsWith('open-')).forEach((a) => a.updatePlaybackRate(5));
  const run = (now) => {
    spent += (now - prev) * rate; prev = now; const t = clamp(spent / total);
    const back = (q) => 1 + 2.2 * (q - 1) ** 3 + 1.2 * (q - 1) ** 2;
    grow = Math.max(.001, back(part(t, .04, .42)));
    const swing = Math.sin(part(t, .3, 1) * Math.PI * 2) * .17 * (1 - part(t, .3, 1) * .35);
    heroEdge = .5 + swing; last.star = null; kick();
    if (t < 1) { requestAnimationFrame(run); return; }
    grow = 1; heroEdge = .5; root.dataset.opening = 'done'; isOpen(); finish = () => {}; try { sessionStorage.luna = 1; } catch {} kick();
  };
  requestAnimationFrame(run);
}
grow = done ? 1 : .001;
measure(); if (location.hash.length > 1 && !still && S(location.hash.slice(1))) scrollTo({ top: landing(location.hash.slice(1)), behavior: 'instant' }); open();
addEventListener('load', measure); document.fonts.ready.then(measure);
