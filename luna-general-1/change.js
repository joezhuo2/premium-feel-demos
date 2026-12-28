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
const show = (el, o) => { el.style.opacity = o >= 1 ? '' : o; };
const place3 = (id, to, more = '') => { const el = winOf(id), b = boxOf(id); el.style.transform = `translate3d(${cx(to) - cx(b)}px,${cy(to) - cy(b)}px,0) ${more} scale(${to.width / b.width},${to.height / b.height})`; };
const rest = (id) => { const s = winOf(id).style; s.transform = s.opacity = s.clipPath = s.transformOrigin = ''; };
const talk = (id, o) => S(id).stage.style.setProperty('--say', o);
const shown = (win) => { const f = films[win.id.slice(2)], v = f?.made[f.name]; return v?.classList.contains('on') && v.readyState > 1 ? v : $('.pic img', win); };

function paintWin(c, win, b) {
  const r = parseFloat(getComputedStyle(win).borderTopLeftRadius) || 8, bar = $('.bar', win), hb = bar ? bar.offsetHeight : 0;
  c.save(); c.beginPath(); c.roundRect(b.left, b.top, b.width, b.height, r); c.clip(); c.fillStyle = '#0b0b0e'; c.fillRect(b.left, b.top, b.width, b.height);
  if (bar) {
    const pad = phone.matches ? 12 : 16, my = b.top + hb / 2, x = b.left + b.width - pad;
    c.fillStyle = '#0e0e12'; c.fillRect(b.left, b.top, b.width, hb); const icon = $('img', bar); if (icon.complete) c.drawImage(icon, b.left + pad, my - 9, 18, 18);
    c.fillStyle = 'rgb(240 241 246/.78)'; c.font = '500 13px Face, system-ui'; c.textBaseline = 'middle'; c.fillText('Luna', b.left + pad + 26, my + .5);
    c.strokeStyle = 'rgb(240 241 246/.78)'; c.beginPath(); c.moveTo(x - 78, my); c.lineTo(x - 68, my); c.rect(x - 43.500, my - 4.500, 9, 9); c.moveTo(x - 10, my - 5); c.lineTo(x, my + 5); c.moveTo(x, my - 5); c.lineTo(x - 10, my + 5); c.stroke();
  }
  try { c.drawImage(shown(win), b.left, b.top + hb, b.width, b.height - hb); } catch {}
  if (win.id === 'w-looks') { const e = clamp(S('looks').edge * vw, b.left, b.left + b.width); c.beginPath(); c.rect(e, b.top, b.width, b.height); c.clip(); c.drawImage($('.orbitpic img', win), b.left, b.top + hb, b.width, b.height - hb); }
  c.restore();
}
function paintPage(c, id, k) {
  c.fillStyle = '#e2ddd8'; c.fillRect(0, 0, vw, vh);
  for (const win of $$('.win', S(id).stage)) {
    if (win.id === 'w-files') continue;
    const b = boxOf(win.id.slice(2)); c.save(); c.shadowColor = 'rgb(40 34 20/.55)'; c.shadowBlur = 64 * k; c.shadowOffsetY = 32 * k; c.fillStyle = '#000'; c.beginPath(); c.roundRect(b.left + 24, b.top + 24, b.width - 48, b.height - 48, 12); c.fill(); c.restore();
    c.strokeStyle = 'rgb(20 20 30/.16)'; c.lineWidth = 1; c.beginPath(); c.roundRect(b.left - .5, b.top - .5, b.width + 1, b.height + 1, 14); c.stroke(); paintWin(c, win, b);
  }
}

class Cut {
  constructor(cols, rows, front, back, { flip = 'Y', ring = 0 } = {}) {
    Object.assign(this, { cols, rows, faces: [front, back].filter(Boolean), flip, ring, n: cols * rows, on: false, fresh: false });
    this.group = document.createElement('div'); this.group.className = 'group'; layer.append(this.group);
    this.cells = Array.from({ length: this.n }, () => { const el = document.createElement('i'); this.group.append(el); return { el, sheets: this.faces.map((f, i) => { const c = document.createElement('canvas'); c.className = this.faces.length > 1 ? 'two' : ''; el.append(c); return c; }) }; });
  }
  box(f) { return f.page ? full() : boxOf(f.win); }
  draw() {
    const k = Math.min(2, Math.max(1, devicePixelRatio));
    this.faces.forEach((f, side) => {
      const b = this.box(f), w = b.width / this.cols, h = b.height / this.rows;
      this.cells.forEach(({ sheets }, i) => {
        const el = sheets[side], q = this.ring ? 1 - i / this.n : 1, W = this.ring ? b.width * q : w, H = this.ring ? b.height * q : h;
        const x = this.ring ? cx(b) - W / 2 : b.left + (i % this.cols) * w, yy = this.ring ? cy(b) - H / 2 : b.top + Math.floor(i / this.cols) * h;
        el.width = Math.ceil(W * k); el.height = Math.ceil(H * k); el.style.cssText = `width:${W}px;height:${H}px;left:${-W / 2}px;top:${-H / 2}px`; el.w = W; el.h = H; el.now = '';
        const c = el.getContext('2d'); c.setTransform(k, 0, 0, k, -x * k, -yy * k);
        if (this.ring) { c.beginPath(); c.ellipse(cx(b), cy(b), W / 2 * (i ? 1 : 1.45), H / 2 * (i ? 1 : 1.45), 0, 0, 7); if (i < this.n - 1) { const p = 1 - (i + 1) / this.n; c.ellipse(cx(b), cy(b), b.width * p / 2, b.height * p / 2, 0, 0, 7); } c.clip('evenodd'); }
        if (f.page) paintPage(c, f.page, k); else paintWin(c, winOf(f.win), b);
      });
    });
    this.fresh = true;
  }
  use(on) {
    if (on === this.on) return; this.on = on;
    if (on) { const moved = this.faces.some((f) => { const f2 = f.win ? films[f.win] : films.log; return f2?.started; }); if (!this.fresh || moved) this.draw(); }
    this.group.style.display = on ? 'block' : '';
  }
  drop() { if (this.on || !this.fresh) return; this.fresh = false; for (const { sheets } of this.cells) for (const c of sheets) c.width = c.height = 0; }
  set(i, b, turn = '', o = 1, tint = '') {
    const { el, sheets } = this.cells[i]; el.style.transform = `translate3d(${cx(b)}px,${cy(b)}px,0) ${turn}`; el.style.opacity = o;
    sheets.forEach((c, side) => { const t = `${side ? `rotate${this.flip}(180deg) ` : ''}scale(${(b.width / c.w).toFixed(5)},${(b.height / c.h).toFixed(5)})`; if (t !== c.now) c.style.transform = c.now = t; });
    if (tint !== el.tint) { el.tint = tint; el.style.setProperty('--tint', tint || 'transparent'); }
  }
  part(b, i) { const w = b.width / this.cols, h = b.height / this.rows; return { left: b.left + (i % this.cols) * w, top: b.top + Math.floor(i / this.cols) * h, width: w, height: h }; }
}
const cuts = {}, wide = () => !phone.matches;
const SETS = {
  files2: () => ({ rows: new Cut(1, 12, { win: 'files' }, { win: 'terminal' }, { flip: 'X' }) }),
  looks: () => ({ doors: new Cut(2, 1, { page: 'files' }) }),
  courier: () => ({ fold: new Cut(1, 3, { win: 'looks' }) }),
  vault: () => ({ deal: new Cut(2, 2, { win: 'courier' }, { win: 'vault' }) }),
  study: () => ({ book: new Cut(2, 1, { page: 'ask' }), leaf: new Cut(2, 1, { win: 'observatory' }) }),
  hunt: () => ({ a: new Cut(wide() ? 6 : 4, 1, { win: 'archive' }), b: new Cut(wide() ? 6 : 4, 1, { win: 'hunt' }) }),
  nebula: () => ({ old: new Cut(1, 12, { win: 'hunt' }), now: new Cut(1, 12, { win: 'nebula' }) }),
  play: () => ({ rings: new Cut(5, 1, { win: 'nebula' }, null, { ring: 1 }) }),
  packages: () => ({ tiles: new Cut(wide() ? 6 : 3, 4, { win: 'play' }) }),
};
const cut = (id) => (cuts[id] ??= SETS[id]());
const ready = (id) => { if (!SETS[id] || still) return; for (const c of Object.values(cut(id))) if (!c.fresh && !c.on) c.draw(); };
const shade = (n, b, o) => { const s = shades[n]; s.style.opacity = o; if (o > .01) s.style.cssText = `opacity:${o};left:${b.left}px;top:${b.top}px;width:${b.width}px;height:${b.height}px`; };
const swap = (c, a, b, from, to, t) => { const on = t > from && t < to; c.forEach((x) => x.use(on)); show(a, t > from ? 0 : 1); show(b, t < to ? 0 : 1); return on; };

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
    const k = ease(t, .1, .92), size = lerp(key, full(), k ** 1.35), turn = ease(t, .16, .84) * 180, lift = Math.sin(k * Math.PI) * -vh * .06, front = turn < 90;
    const from = k > 0 && k < 1; card.style.display = from && front ? 'grid' : ''; winOf('keys').style.transform = t > 0 && t < 1 ? `translate3d(0,0,0) scale(${1 - ease(t, .1, .6) * .12})` : ''; show(winOf('keys'), 1 - ease(t, .2, .56));
    if (from && front) { card.textContent = $$('.keys kbd')[Math.max(0, i)].textContent; card.style.width = key.width + 'px'; card.style.height = key.height + 'px'; card.style.transform = `translate3d(${cx(size)}px,${cy(size) + lift}px,0) perspective(1600px) rotateX(${turn}deg) scale(${size.width / key.width},${size.height / key.height}) translate(-50%,-50%)`; }
    st.style.opacity = t <= 0 || (from && front) || !k ? 0 : ''; if (t >= 1 || k >= 1) { st.style.transform = st.style.clipPath = ''; return; }
    if (!front) { const s = Math.max(size.width / vw, .02), h = size.height / vh; st.style.transform = `translate3d(${cx(size) - vw / 2}px,${cy(size) + lift - vh / 2}px,0) perspective(1600px) rotateX(${turn - 180}deg) scale(${s},${h})`; st.style.clipPath = `inset(0 round ${(1 - k) * 48}px)`; }
  },
  files2(t) {
    const { rows } = cut('files2'), a = winOf('files'), b = winOf('terminal'), box = boxOf('files'), on = swap([rows], a, b, .1, .9, t);
    shade(0, box, on ? 1 : 0); if (!on) return;
    rows.cells.forEach((_, i) => { const q = ease(t, .1 + i * .04, .42 + i * .04); rows.set(i, rows.part(box, i), `translateZ(${Math.sin(q * Math.PI) * 40}px) rotateX(${q * 180}deg)`); });
  },
  looks(t) {
    const { doors } = cut('looks'), a = S('files').stage; talk('files', 1 - ease(t, 0, .1)); talk('looks', ease(t, .84, 1));
    const on = t > .1 && t < .94; doors.use(on); a.style.opacity = t > .1 ? 0 : '';
    const k = ease(t, .1, .94), z = mix(.8, 1, ease(t, .1, .9)); winOf('looks').style.transform = t >= 1 ? '' : `scale(${z})`; show(winOf('looks'), t > .1 ? 1 : 0); if (!on) return;
    doors.set(0, doors.part(full(), 0), `translateX(${-vw / 4}px) rotateY(${k * -112}deg) translateX(${vw / 4}px)`); doors.set(1, doors.part(full(), 1), `translateX(${vw / 4}px) rotateY(${k * 112}deg) translateX(${-vw / 4}px)`);
  },
  courier(t) {
    const { fold } = cut('courier'), a = boxOf('looks'), b = boxOf('courier'), m = mail(); talk('looks', 1 - ease(t, 0, .1)); talk('courier', ease(t, .84, 1));
    const on = t > .1 && t < .56; fold.use(on); show(winOf('looks'), t > .1 ? 0 : 1); shade(0, a, on ? 1 - ease(t, .1, .2) : 0);
    if (on) {
      const k = ease(t, .1, .5), whole = lerp(a, { ...m, top: m.top - m.height * .96, height: m.height * 2.92 }, k), up = ease(t, .16, .4) * 178, down = ease(t, .26, .5) * 178, h = whole.height / 3;
      fold.set(1, fold.part(whole, 1)); fold.set(2, fold.part(whole, 2), `translateY(${-h / 2}px) rotateX(${up}deg) translateY(${h / 2}px)`, 1, `rgb(230 232 252/${ease(t, .2, .34)})`); fold.set(0, fold.part(whole, 0), `translateY(${h / 2}px) rotateX(${-down}deg) translateY(${-h / 2}px) translateZ(1px)`, 1, `rgb(230 232 252/${ease(t, .3, .44)})`);
    }
    const w = winOf('courier'), k = ease(t, .58, .96); if (t >= 1) { rest('courier'); return; }
    show(w, ease(t, .57, .66)); lerpBox(w, { x: cx(m), y: cy(m), w: m.width, h: m.height }, k, b);
  },
  vault(t) {
    const { deal } = cut('vault'), a = boxOf('courier'), b = boxOf('vault'); talk('courier', 1 - ease(t, 0, .1)); talk('vault', ease(t, .84, 1));
    const on = swap([deal], winOf('courier'), winOf('vault'), .1, .92, t); shade(0, a, on ? 1 - ease(t, .1, .2) : 0); shade(1, b, on ? ease(t, .82, .92) : 0); if (!on) return;
    [0, 2, 1, 3].forEach((i, n) => { const q = ease(t, .1 + n * .08, .66 + n * .08), p = lerp(deal.part(a, i), deal.part(b, i ^ 1), q), g = Math.sin(q * Math.PI); p.left += g * (i % 2 ? 40 : -40); p.top += g * (i > 1 ? 32 : -32); deal.set(i, p, `translateZ(${g * 160}px) rotateY(${-180 * q}deg) rotateZ(${g * (n - 1.5) * 4}deg)`); });
  },
  time(t) {
    const a = S('vault').stage, b = S('time').stage, d = spot('.donut'), x = cx(d), yy = cy(d), hole = d.width * .33; talk('vault', 1 - ease(t, 0, .14)); talk('time', ease(t, .84, 1));
    const far = Math.hypot(Math.max(x, vw - x), Math.max(yy, vh - yy)) * 1.15, k = ease(t, .1, .9), s = (far / hole) ** k, r = hole * s * ease(t, .06, .2), w = winOf('engine');
    a.style.transform = t > 0 && t < 1 ? `scale(${s})` : ''; a.style.transformOrigin = `${x}px ${yy}px`; a.style.opacity = t >= 1 ? 0 : '';
    b.style.clipPath = t >= 1 ? '' : `circle(${r}px at ${x}px ${yy}px)`; b.style.backgroundColor = t > 0 && t < 1 ? `rgb(${GROUNDS.time})` : ''; w.style.transformOrigin = t < 1 ? `${x - boxOf('engine').left}px ${yy - boxOf('engine').top}px` : ''; w.style.transform = t < 1 ? `scale(${mix(.24, 1, ease(t, .1, .96))})` : '';
  },
  time2(t) {
    const w = winOf('engine'), h = winOf('horizon'), k = ease(t, .06, .9); w.style.transformOrigin = '50% 0'; w.style.transform = t > 0 ? `perspective(2600px) rotateX(${k * 104}deg)` : ''; show(w, 1 - ease(t, .74, .84)); show(h, t > .04 ? 1 : 0); h.style.transform = t < 1 ? `scale(${mix(.94, 1, k)})` : ''; h.style.filter = t < 1 && t > 0 ? `brightness(${mix(.5, 1, k)})` : '';
  },
  ask(t) {
    const st = S('time').stage, log = boxOf('log'), askB = boxOf('ask'), row = { left: log.left + log.width * .043, top: log.top + log.height * .125, width: log.width * .914, height: log.height * .1 }; talk('time', 1 - ease(t, 0, .12)); talk('ask', ease(t, .86, 1));
    const k = ease(t, .06, .56), s = mix(1, row.width / vw, k), high = mix(vh, row.height / s, k), mx = mix(vw / 2, cx(row), k), my = mix(vh / 2, cy(row), k);
    const out = t > 0 && t < 1; st.style.backgroundColor = out ? `rgb(${HORIZON})` : ''; st.style.transformOrigin = '50% 50%'; st.style.transform = out ? `translate3d(${mx - vw / 2}px,${my - vh / 2}px,0) scale(${s})` : ''; st.style.clipPath = out && k > 0 ? `inset(${(vh - high) / 2}px 0 round ${mix(0, 14 / s, k)}px)` : ''; st.style.opacity = t >= 1 ? 0 : t > .54 ? 1 - ease(t, .54, .62) : '';
    const u = ease(t, .56, .9), n = ease(t, .64, .96), a = winOf('log'), b = winOf('ask');
    show(a, t > .5 ? 1 : 0); show(b, t > .64 ? 1 : 0); if (t >= 1) { rest('log'); rest('ask'); return; }
    a.style.clipPath = `inset(${mix(12.500, 0, u)}% ${mix(4.300, 0, u)}% ${mix(77.500, 0, u)}% ${mix(4.300, 0, u)}% round 14px)`; b.style.clipPath = `inset(${mix(12.500, 0, n)}% 0 ${mix(77.500, 0, n)}% 0 round 14px)`; b.style.transform = `translate3d(${(cx(log) - cx(askB)) * (1 - n)}px,${(cy(log) - cy(askB)) * (1 - n)}px,0)`;
  },
  study(t) {
    const { book, leaf } = cut('study'), b = boxOf('observatory'), st = S('ask').stage; talk('ask', 1 - ease(t, 0, .1)); talk('study', ease(t, .84, 1));
    const one = t > .1 && t < .5, two = t >= .5 && t < .92; book.use(one); leaf.use(two); st.style.opacity = t > .1 ? 0 : ''; show(winOf('observatory'), t < .92 ? 0 : 1); shade(1, b, two ? ease(t, .82, .92) : 0);
    if (one) { const k = ease(t, .1, .5), z = mix(1, .62, k), p = around(vw / 2, vh / 2, vw * z, vh * z), q = p.width / 4; for (const i of [0, 1]) { const d = i ? 1 : -1; book.set(i, book.part(p, i), `translateX(${-d * q}px) rotateY(${d * -88 * k}deg) translateX(${d * q}px)`); } }
    if (two) { const k = ease(t, .5, .92), p = lerp(around(vw / 2, vh / 2, b.width * .62, b.height * .62), b, k), q = p.width / 4; for (const i of [0, 1]) { const d = i ? 1 : -1; leaf.set(i, leaf.part(p, i), `translateX(${-d * q}px) rotateY(${d * -88 * (1 - k)}deg) translateX(${d * q}px)`); } }
  },
  weather(t) {
    const a = boxOf('observatory'), b = boxOf('atmosphere'), line = vh * .62; talk('study', 1 - ease(t, 0, .12)); talk('weather', ease(t, .84, 1));
    const k = ease(t, .06, .42), n = ease(t, .54, .94), one = t < .48;
    show(winOf('observatory'), t >= .48 ? 0 : 1); show(winOf('atmosphere'), one ? 0 : 1);
    if (t > 0 && one) place3('observatory', around(mix(cx(a), vw / 2, k), mix(cy(a), line, k), mix(a.width, vw * 1.02, k), a.height), `perspective(1800px) rotateX(${k * 89.500}deg)`); else rest1('observatory', t <= 0);
    if (!one && t < 1) place3('atmosphere', around(cx(b), mix(line, cy(b), n), mix(vw * 1.02, b.width, n), b.height), `perspective(1800px) rotateX(${(1 - n) * -89.500}deg)`); else if (t >= 1) rest('atmosphere');
  },
  week(t) {
    const a = boxOf('atmosphere'), b = boxOf('orbit'), R = Math.min(vw, vh) * .15; talk('weather', 1 - ease(t, 0, .12)); talk('week', ease(t, .86, 1));
    const go = ease(t, .22, .82), turn = -Math.PI * .85 + go * Math.PI * 1.7 + Math.PI / 2, rx = Math.min(vw * .3, vh * .52), deep = Math.sin(turn), p = { x: vw / 2 + Math.cos(turn) * rx * -1, y: vh / 2 + deep * vh * .14 }, near = 1 + deep * .28;
    const lay = (id, box, k) => { const el = winOf(id), big = Math.hypot(box.width, box.height) / 2, r = mix(big, R * near, k), s = mix(1, r * 2.3 / box.width, k), x = mix(cx(box), p.x, k), yy = mix(cy(box), p.y, k); el.style.transform = `translate3d(${x - cx(box)}px,${yy - cy(box)}px,0) scale(${s})`; el.style.clipPath = k > 0 ? `circle(${r / s}px)` : ''; };
    const f = ease(t, .06, .34), g = 1 - ease(t, .68, .95), m = ease(t, .46, .54);
    if (t <= 0) rest('atmosphere'); else { lay('atmosphere', a, f); show(winOf('atmosphere'), t > .54 ? 0 : 1); }
    if (t >= 1) rest('orbit'); else { lay('orbit', b, g); show(winOf('orbit'), m); }
  },
  week2(t) {
    const a = winOf('orbit'), b = winOf('archive'), q = boxOf('archive'), k = ease(t, .04, .92), s = mix(0, 1.5, k ** 1.6), turn = (1 - k) * .9, P = [[0, -.62], [.4, -.3], [.46, .16], [.1, .62], [-.3, .5], [-.46, .02], [-.34, -.36]];
    show(b, t > .03 ? 1 : 0); a.style.filter = t > 0 ? `brightness(${1 - k * .4})` : '';
    b.style.clipPath = t < 1 ? `polygon(${P.map(([x, yy]) => { const c = Math.cos(turn), d = Math.sin(turn), m = Math.max(q.width, q.height) * s; return `${(q.width / 2 + (x * c - yy * d) * m).toFixed(1)}px ${(q.height / 2 + (x * d + yy * c) * m).toFixed(1)}px`; })})` : ''; b.style.transform = t < 1 ? `scale(${mix(.86, 1, k)})` : '';
  },
  hunt(t) {
    const { a, b } = cut('hunt'), A = boxOf('archive'), B = boxOf('hunt'), one = t > .1 && t < .5, two = t >= .5 && t < .92; talk('week', 1 - ease(t, 0, .1)); talk('hunt', ease(t, .84, 1));
    a.use(one); b.use(two); show(winOf('archive'), t > .1 ? 0 : 1); show(winOf('hunt'), t < .92 ? 0 : 1); show(winOf('orbit'), 1 - ease(t, .04, .3)); shade(0, A, one ? 1 - ease(t, .1, .2) : 0); shade(1, B, two ? ease(t, .82, .92) : 0);
    const c = one ? a : two ? b : null; if (!c) return; const f = one ? ease(t, .1, .5) : 1 - ease(t, .5, .92), p = one ? lerp(A, lerp(A, B, .5), f) : lerp(B, lerp(A, B, .5), f), th = f * 84, w = p.width / c.n, step = w * Math.cos(th * Math.PI / 180);
    c.cells.forEach((_, i) => c.set(i, around(cx(p) + (i - (c.n - 1) / 2) * step, cy(p), w, p.height), `rotateY(${i % 2 ? th : -th}deg)`, 1, `rgb(0 0 0/${(i % 2 ? .5 : .12) * f})`));
  },
  nebula(t) {
    const { old, now } = cut('nebula'), A = boxOf('hunt'), B = boxOf('nebula'); talk('hunt', 1 - ease(t, 0, .1)); talk('nebula', ease(t, .86, 1));
    const on = swap([old, now], winOf('hunt'), winOf('nebula'), .1, .94, t); shade(0, A, on ? 1 - ease(t, .1, .2) : 0); shade(1, B, on ? ease(t, .86, .94) : 0); if (!on) return;
    old.cells.forEach((_, i) => { const s = .1 + i * .035, q = ease(t, s, s + .3), g = ease(t, s, s + .1), p = old.part(A, i); p.left -= q * vw * .3; old.set(i, p, '', 1 - ease(q, .45, 1), `rgb(214 56 74/${g * .5})`); });
    now.cells.forEach((_, i) => { const s = .16 + i * .035, q = ease(t, s, s + .32), p = now.part(B, i); p.left += (1 - q) * vw * .3; now.set(i, p, '', ease(q, .1, .6), `rgb(46 170 104/${(1 - ease(t, s + .22, s + .4)) * .5})`); });
  },
  play(t) {
    const { rings } = cut('play'), A = boxOf('nebula'), B = boxOf('play'), w = winOf('play'); talk('nebula', 1 - ease(t, 0, .1)); talk('play', ease(t, .86, 1));
    const on = t > .1 && t < .92; rings.use(on); show(winOf('nebula'), t > .1 ? 0 : 1); shade(0, A, on ? 1 - ease(t, .1, .18) : 0); const k = ease(t, .1, .94);
    if (t >= 1) rest('play'); else { show(w, ease(t, .1, .24)); const z = mix(.16, 1, k ** 1.3), p = around(mix(cx(A), cx(B), k), mix(cy(A), cy(B), k), B.width * z, B.height * z); place3('play', p, `rotate(${(1 - k) * -50}deg)`); w.style.clipPath = k < 1 ? `ellipse(${mix(46, 74, k)}% ${mix(46, 74, k)}%)` : ''; }
    if (on) rings.cells.forEach(({ sheets: [c] }, i) => { const j = 4 - i, q = ease(t, .1 + j * .05, .62 + j * .07), z = 1 + q * 2.6; rings.set(i, around(mix(cx(A), vw / 2, k), mix(cy(A), vh / 2, k), c.w * z, c.h * z), `rotate(${(i % 2 ? -1 : 1) * q * (50 + j * 22)}deg)`, 1 - ease(q, .5, .95)); });
  },
  packages(t) {
    const { tiles } = cut('packages'), A = boxOf('play'), w = winOf('packages'); talk('play', 1 - ease(t, 0, .1)); talk('packages', ease(t, .84, 1));
    const on = t > .1 && t < .94; tiles.use(on); show(winOf('play'), t > .1 ? 0 : 1); shade(0, A, on ? 1 - ease(t, .1, .2) : 0); if (t >= 1) rest('packages'); else { show(w, ease(t, .14, .34)); w.style.transform = `scale(${mix(.9, 1, ease(t, .14, .9))})`; } if (!on) return;
    tiles.cells.forEach((_, i) => { const n = (i * 7 + 3) % tiles.n, s = .1 + n / tiles.n * .42, q = part(t, s, s + .4), p = tiles.part(A, i); p.top += q * q * vh * 1.5 - Math.sin(Math.min(1, q * 3) * Math.PI) * 10; tiles.set(i, p, `translateZ(${q * 60}px) rotateX(${q * q * -120}deg) rotateZ(${q * q * (n % 2 ? 40 : -40)}deg)`); });
  },
  device(t) {
    const A = boxOf('packages'), f = folder(), st = S('device').stage, w = winOf('packages'); talk('packages', 1 - ease(t, 0, .12)); talk('device', ease(t, .86, 1));
    const up = ease(t, .06, .34), down = part(t, .34, .5) ** 1.6, s = f.width * .86, h = s * A.height / A.width, hold = around(cx(f), f.top - h * .16, s, h);
    if (t <= 0) rest('packages'); else { const p = lerp(A, hold, up); p.top += down * h * .62; place3('packages', p, `rotate(${Math.sin(up * Math.PI) * -5}deg)`); show(w, t > .52 ? 0 : 1); w.style.clipPath = down ? `inset(0 0 ${clamp((p.top + p.height - f.top - f.height * .8) / p.height) * 100}% 0 round 8px)` : ''; }
    const k = ease(t, .52, .96); st.style.opacity = t < .5 ? 0 : t < .58 ? ease(t, .5, .58) : ''; st.style.clipPath = t < 1 ? `inset(${f.top * (1 - k)}px ${(vw - f.left - f.width) * (1 - k)}px ${(vh - f.top - f.height) * (1 - k)}px ${f.left * (1 - k)}px round ${16 * (1 - k)}px)` : '';
    const d = boxOf('data'); if (t < 1) { const z = mix(f.width * .9 / d.width, 1, k); place3('data', around(mix(cx(f), cx(d), k), mix(cy(f), cy(d), k), d.width * z, d.height * z)); } else rest('data');
  },
  end(t) {
    const st = S('device').stage, r = spot('.rest'), k = ease(t, .06, .8), R = coverR(cx(r), cy(r)) * ((r.width * .5) / coverR(cx(r), cy(r))) ** k; talk('device', 1 - ease(t, 0, .1)); const o = ease(t, .84, 1);
    st.style.clipPath = t > 0 && t < 1 ? `path('${starPath(cx(r), cy(r), R, (1 - k) * -.9)}')` : ''; st.style.opacity = t >= 1 ? 0 : t > .8 ? 1 - ease(t, .8, .92) : ''; winOf('evening').style.transform = t < 1 ? `scale(${mix(1.14, 1, k)})` : '';
    for (const el of [$('.acts'), $('.close h2'), $('footer')]) show(el, o);
  },
};
const rest1 = (id, on) => { if (on) rest(id); };
const mail = () => { const s = Math.min(vw, vh); return around(vw / 2, vh / 2, s * .544, s * .34); };
const folder = () => { const s = Math.min(vw, vh); return around(vw / 2, vh * .62, s * .56, s * .36); };
