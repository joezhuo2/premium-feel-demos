function slideMark(list, mark, { hover = false } = {}) {
  let over = null, shown = false;
  const items = () => [...list.children].filter((item) => item !== mark);
  const place = (instant) => {
    const on = over || list.querySelector('[aria-current], [aria-selected=true]');
    if (!on) { mark.style.opacity = 0; shown = false; return; }
    const jump = instant || !shown;
    if (jump) mark.style.transition = 'none';
    mark.style.width = on.offsetWidth + 'px';
    mark.style.height = on.offsetHeight + 'px';
    mark.style.transform = `translate(${on.offsetLeft}px, ${on.offsetTop}px)`;
    if (jump) { mark.offsetWidth; mark.style.transition = ''; }
    mark.style.opacity = 1;
    shown = true;
  };
  const sizes = new ResizeObserver(() => place(true));
  sizes.observe(list);
  items().forEach((item) => sizes.observe(item));
  new MutationObserver(() => place(false)).observe(list, { subtree: true, attributeFilter: ['aria-current', 'aria-selected'] });
  if (hover) {
    const go = (item) => { if (item !== over) { over = item; place(false); } };
    list.addEventListener('pointerover', (e) => { const item = items().find((i) => i.contains(e.target)); if (item && e.pointerType !== 'touch') go(item); });
    list.addEventListener('pointerleave', () => go(null));
  }
  place(true);
}

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

function coastScroll({ speed = 7 } = {}) {
  const root = document.documentElement;
  let goal = 0, at = 0, job = 0, last = 0;
  const stop = () => { cancelAnimationFrame(job); job = 0; };
  const free = (e) => {
    if (document.querySelector('dialog:modal') || /hidden|clip/.test(getComputedStyle(root).overflowY + getComputedStyle(document.body).overflowY)) return false;
    for (let el = e.target; el && el !== document.body && el !== root; el = el.parentElement) {
      if (el.scrollHeight <= el.clientHeight || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
      if (e.deltaY < 0 ? el.scrollTop > 0 : el.scrollTop < el.scrollHeight - el.clientHeight - 1) return false;
    }
    return true;
  };
  const step = (now) => {
    if (Math.abs(scrollY - at) > 2) { stop(); return; }
    at += (goal - at) * (1 - Math.exp(-Math.min(.05, Math.max(0, now - last) / 1000) * speed)); last = now;
    if (Math.abs(goal - at) < .5) at = goal;
    scrollTo({ top: at, behavior: 'instant' });
    job = at === goal ? 0 : requestAnimationFrame(step);
  };
  addEventListener('wheel', (e) => {
    if (calm.matches || e.defaultPrevented || !e.cancelable || e.ctrlKey || e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !free(e)) return;
    e.preventDefault();
    if (!job) { goal = at = scrollY; last = performance.now(); }
    const px = e.deltaY * (e.deltaMode === 1 ? 40 : e.deltaMode === 2 ? innerHeight : 1);
    goal = Math.max(0, Math.min(root.scrollHeight - innerHeight, goal + px));
    if (!job) job = requestAnimationFrame(step);
  }, { passive: false });
  for (const type of ['pointerdown', 'touchstart', 'keydown', 'popstate']) addEventListener(type, stop, { passive: true });
}

function travelLinks() {
  let job = 0;
  const stop = () => cancelAnimationFrame(job);
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown', 'popstate']) addEventListener(type, stop, { passive: true });
  const spot = (to) => {
    const inside = to.dataset.land ? to.dataset.land * (to.offsetHeight - innerHeight) : -(parseFloat(getComputedStyle(to).scrollMarginTop) || 0);
    return Math.max(0, Math.min(document.documentElement.scrollHeight - innerHeight, to.getBoundingClientRect().top + scrollY + inside));
  };
  addEventListener('click', (e) => {
    const link = e.target.closest?.('a[href^="#"]');
    if (!link || e.defaultPrevented || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const to = document.getElementById(decodeURIComponent(link.hash.slice(1))) || (link.hash === '#top' && document.body);
    if (!to) return;
    e.preventDefault(); stop();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    const from = scrollY, ms = calm.matches ? 0 : Math.min(1400, 450 + Math.abs(spot(to) - from) * .16), began = performance.now();
    const step = (now) => {
      const t = ms ? Math.min(1, Math.max(0, now - began) / ms) : 1, k = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      scrollTo({ top: from + (spot(to) - from) * k, behavior: 'instant' });
      if (t < 1) { job = requestAnimationFrame(step); return; }
      if (to.tabIndex < 0 && !to.hasAttribute('tabindex')) to.tabIndex = -1;
      to.focus({ preventScroll: true });
    };
    job = requestAnimationFrame(step);
  });
}

function foldDetails(selector = 'details') {
  const boxes = [...document.querySelectorAll(selector)], groups = new Map(boxes.map((box) => [box, box.getAttribute('name')])), turn = new Map();
  boxes.forEach((box) => {
    let open = box.open, run = null;
    box.removeAttribute('name'); box.toggleAttribute('data-open', open);
    const go = (to) => {
      if (to === open) return;
      const from = box.offsetHeight;
      run?.cancel(); open = to; box.toggleAttribute('data-open', to);
      box.open = to; const end = box.offsetHeight; box.open = true;
      if (calm.matches) { box.open = to; return; }
      Object.assign(box.style, { overflow: 'clip', boxSizing: 'border-box' });
      const mine = run = box.animate({ height: [from + 'px', end + 'px'] }, { duration: Math.min(500, 280 + Math.abs(end - from) * .5), easing: 'cubic-bezier(.32,.72,0,1)' });
      mine.onfinish = () => { run = null; box.open = to; Object.assign(box.style, { overflow: '', boxSizing: '' }); };
    };
    turn.set(box, go);
    box.querySelector('summary').addEventListener('click', (e) => {
      e.preventDefault(); const to = !open;
      if (to && groups.get(box)) boxes.forEach((other) => other !== box && groups.get(other) === groups.get(box) && turn.get(other)(false));
      go(to);
    });
    box.addEventListener('toggle', () => { if (!run && box.open !== open) box.toggleAttribute('data-open', open = box.open); });
  });
}

function follow(apply, { start = 0, speed = 12 } = {}) {
  let now = start, to = start, last = 0, job = 0;
  const step = (t) => {
    const dt = Math.min(.05, Math.max(0, t - last) / 1000); last = t;
    now += (to - now) * (1 - Math.exp(-dt * self.speed));
    if (Math.abs(to - now) < .0005) now = to;
    job = now === to ? 0 : requestAnimationFrame(step);
    apply(now);
  };
  const self = {
    speed,
    to(value, instant = calm.matches) {
      to = value;
      if (instant) { cancelAnimationFrame(job); job = 0; apply(now = to); } else if (!job && now !== to) { last = performance.now(); job = requestAnimationFrame(step); }
    },
  };
  apply(now);
  return self;
}

function glideSlider(input, { handle, result }) {
  const min = +(input.min || 0), at = () => (input.value - min) / ((input.max || 100) - min);
  const knob = follow(handle, { start: at(), speed: 14 }), picture = follow(result, { start: at(), speed: 9 });
  input.addEventListener('pointerdown', () => { knob.speed = 14; });
  input.addEventListener('pointermove', (e) => { if (e.buttons) knob.speed = 45; });
  input.addEventListener('keydown', () => { knob.speed = 14; });
  input.addEventListener('input', () => { knob.to(at()); picture.to(at()); });
  return (value, instant) => { input.value = value; knob.speed = 14; knob.to(at(), instant); picture.to(at(), instant); };
}

function morph(btn, state) {
  const from = btn.offsetWidth, css = getComputedStyle(btn), old = [css.marginLeft, css.marginRight];
  btn.getAnimations().filter((a) => a.id === 'morph').forEach((a) => a.cancel());
  if (!btn.__slot) { btn.ariaLive = 'polite'; btn.__slot = { width: from, left: parseFloat(old[0]), right: parseFloat(old[1]) }; }
  btn.dataset.state = state;
  const slot = btn.__slot, to = btn.offsetWidth, half = state === 'rest' ? 0 : (slot.width - to) / 2;
  btn.style.marginLeft = half ? slot.left + half + 'px' : ''; btn.style.marginRight = half ? slot.right + half + 'px' : '';
  if (state === 'rest') btn.__slot = null;
  if (calm.matches || from === to) return;
  const end = getComputedStyle(btn);
  btn.animate({ width: [from + 'px', to + 'px'], marginLeft: [old[0], end.marginLeft], marginRight: [old[1], end.marginRight] }, { id: 'morph', duration: 380, easing: 'cubic-bezier(.22,1,.36,1)' });
}

async function act(btn, work = () => {}, rest = 1800) {
  if (btn.__acting) return;
  btn.__acting = true;
  let ok = true;
  const job = Promise.resolve().then(work).catch(() => { ok = false; });
  if (await Promise.race([job.then(() => false), wait(140).then(() => true)])) { morph(btn, 'busy'); await Promise.all([job, wait(450)]); }
  morph(btn, ok ? 'done' : 'fail');
  await wait(rest);
  morph(btn, 'rest'); btn.__acting = false;
}
(() => {
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const ramp = (v, a, b) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const root = document.documentElement, mac = /Mac|iPhone|iPad/.test(navigator.platform), small = matchMedia('(max-width: 720px)'), narrow = matchMedia('(max-width: 1080px)');
  const lean = () => navigator.connection?.saveData || /2g|3g/.test(navigator.connection?.effectiveType ?? '') || small.matches;
  if (mac) $('#combo').textContent = '⌘⇧K';
  let sync = null, synced = -1; const jump = window.scrollTo.bind(window); window.scrollTo = (...a) => { jump(...a); sync?.(); };
  coastScroll(); travelLinks();
  slideMark($('.nav .links'), $('.nav .links > i'), { hover: true });
  slideMark($('.pick'), $('.pick .mark'));

  let moved = 0; const rests = new Map();
  const frames = (n, fn) => n ? requestAnimationFrame(() => frames(n - 1, fn)) : fn();
  const settle = () => { const left = 220 - (performance.now() - moved); if (left > 0) { setTimeout(settle, left); return; } const seen = moved; frames(4, () => { if (moved === seen) calmed(); else settle(); }); };
  const calmed = () => { const jobs = [...rests.values()]; rests.clear(); jobs.forEach((f) => f()); };
  const atRest = (key, fn) => { if (!rests.size) setTimeout(settle, 60); rests.set(key, fn); };
  addEventListener('scroll', () => { moved = performance.now(); }, { passive: true });
  const cam = $('#cam'), full = $('.full', cam), midl = $('.mid', cam), rim = $('#rim'), trace = $('#trace'), lens = $('#lens'), stage = $('#hero'), hold = $('.hold', stage), hero = $('.hero'), line = $('.line'), tray = $('.tray'), quote = $('.quote'), ticker = $('.ticker'), mb = $('#mb');
  const LAST = { x: 692.45, y: 123.15, w: 6.6, h: 15.3, up: 8.3, dn: 9.4 };
  const marks = $$('text', trace);
  addEventListener('error', (e) => { if (e.target.tagName === 'IMG') e.target.classList.add('lost'); }, true);
  let vw = 0, vh = 0, tops = [], S0, S1, P0, P1, shut = { hero: false, end: false };
  trace.removeAttribute('viewBox');

  const scenes = $$('[data-scene]').map((el) => ({ el, name: el.dataset.scene, cmd: $('.cmd', el), slot: $('.slot', el), ran: false }));
  const by = Object.fromEntries(scenes.map((s) => [s.name, s]));
  const place = () => { const y = scrollY, g = bridges.find((b) => b.p > 0 && b.p < 1); if (g) return () => g.y0 + g.p * (g.y1 - g.y0); const s = scenes.findLast((s) => (s.a ?? s.top) <= y + 1) ?? scenes[0], a = s.a ?? s.top, f = (y - a) / (s.L ?? s.h); return () => (s.a ?? s.top) + f * (s.L ?? s.h); };
  let words = .57;
  const folded = (f) => { const a = LAST.x - LAST.w / 2, b = LAST.y - 7.65; return { l: a * f, t: b * f, r: mix(1100, a + LAST.w, f), b: mix(688, b + LAST.h, f) }; };
  const measure = () => {
    navBox = null; const back = laidOut && vw && vw !== root.clientWidth && scrollY > 1 ? place() : null;
    vw = root.clientWidth; vh = calm.matches ? innerHeight : hold.offsetHeight;
    trace.setAttribute('viewBox', `0 0 ${vw} ${vh}`);
    const phone = small.matches;
    S0 = phone ? Math.max(2, vh / 420) : Math.max(vw / 300, vh / 200);
    P0 = phone ? [vw * .86, vh * .15] : [vw * .74, vh * .25];
    for (const t of marks) t.style.display = P0[0] + (+t.getAttribute('x') + t.textContent.length * 5.4 - LAST.x) * S0 > vw - 8 ? 'none' : '';
    S1 = Math.min(vw * (phone ? .94 : .8) / 1100, (vh - 200) / 688);
    P1 = [(vw - 1100 * S1) / 2 + LAST.x * S1, (vh - 688 * S1) / 2 + 8 + LAST.y * S1];
    { const l = tray.firstElementChild, o = l.getBoundingClientRect(), hit = (x0, y0, x1, y1) => [...l.children].some((e) => { const r = e.getBoundingClientRect(), x = r.left - o.left + l.offsetLeft, y = r.top - o.top + l.offsetTop; return x0 < x + r.width + 16 && x1 > x - 16 && y0 < y + r.height + 24 && y1 > y - 8; }), X = P1[0] - LAST.x * S1, Y = P1[1] - LAST.y * S1;
      for (words = .57; words < .7; words += .01) { const w = folded(ramp(words, .54, .7)); if (!hit(X + w.l * S1, Y + w.t * S1, X + w.r * S1, Y + w.b * S1)) break; }
      if (words >= .7) words = hit(P1[0] - 4, P1[1] - 8, P1[0] + 4, P1[1] + 8) ? .74 : .7; }
    arrange();
    for (const s of scenes) { const r = s.el.getBoundingClientRect(); s.top = r.top + scrollY; s.h = r.height; s.from = s.top - vh * .6; }
    chart(); for (const h of hosts) h.box.style.setProperty('--fit', h.box.clientWidth / 1100);
    if (back) jump({ top: back(), behavior: 'instant' });
  };

  const at = { hero: null };
  const caret = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return r.width ? { x: r.left, y: r.top + 3, w: r.width, h: r.height - 6, up: 3, dn: 3, wait: 1 } : null; };
  const camera = () => {
    const calmly = calm.matches, p = calmly ? 0 : clamp((scrollY - by.hero.top) / (by.hero.h - vh * 1.3));
    const z = ramp(p, 0, .42), S = S0 * (S1 / S0) ** z, k = S0 === S1 ? z : (S0 - S) / (S0 - S1);
    const px = mix(P0[0], P1[0], k), py = mix(P0[1], P1[1], k), fold = ramp(p, .54, .7), out = ramp(p, .7, .84);
    const X = px - LAST.x * S, Y = py - LAST.y * S;
    const seen = calmly ? 0 : ramp(z, .12, .5);
    const on = seen > 0 && fold < 1; cam.style.visibility = on ? 'visible' : 'hidden'; cam.style.opacity = seen;
    rim.style.visibility = on && fold === 0 && S < S1 * 2.2 ? 'visible' : 'hidden'; rim.style.opacity = 1 - ramp(S / S1, 1.2, 2.2);
    if (on) {
      full.style.transform = rim.style.transform = `translate(${X}px,${Y}px) scale(${S})`;
      midl.style.transform = `translate(${X + 275 * S}px,${Y + 30 * S}px) scale(${S})`; midl.style.visibility = S > S1 * 1.15 ? 'inherit' : 'hidden';
      const w = folded(fold), T = Y + w.t * S, L = X + w.l * S, B = vh - (Y + w.b * S), G = vw - (X + w.r * S);
      cam.style.clipPath = S < S1 * 1.2 ? `inset(${T}px ${G}px ${B}px ${L}px round ${14 * S * (1 - fold)}px)` : '';
    }
    lens.setAttribute('transform', `translate(${X} ${Y}) scale(${S})`);
    trace.style.opacity = 1 - ramp(z, .5, .8); trace.style.visibility = z >= .8 ? 'hidden' : '';
    for (const t of marks) t.style.opacity = 1 - ramp(z, .03, .12);
    const gone = ramp(p, .02, .12);
    hero.style.opacity = 1 - gone; hero.style.transform = `translateY(${-gone * 48}px)`; hero.style.visibility = gone === 1 ? 'hidden' : ''; 
    line.style.opacity = calmly ? 0 : ramp(p, .36, .44) * (1 - ramp(p, .5, .56));
    const t = calmly ? 1 : ramp(p, words, words + .11), mbs = mix(132, 7, calmly ? 1 : ramp(p, words + .01, Math.min(words + .21, .9)));
    tray.style.visibility = t > 0 || p > .6 ? 'visible' : ''; tray.firstElementChild.style.opacity = t; tray.firstElementChild.style.transform = `translateY(${(1 - t) * 16}px)`;
    mb.textContent = Math.round(mbs);
    const q = calmly ? 1 : ramp(p, .6, .76), tk = calmly ? 1 : ramp(p, .72, .86);
    quote.style.clipPath = q < 1 ? `inset(${(1 - q) * 46}% ${mix(0, 4, 1 - q)}% ${(1 - q) * 46}% ${mix(0, 90, 1 - q)}% round 14px)` : ''; quote.style.opacity = ramp(q, 0, .15);
    ticker.style.clipPath = tk < 1 ? `inset(0 0 0 ${(1 - tk) * 100}% round 8px)` : ''; ticker.style.opacity = ramp(tk, 0, .1);
    if (shut.hero && z < .3) return caret(hero.querySelector('.slot')) ?? { x: px - 5, y: py - 10, w: 10, h: 20, up: 3, dn: 3, wait: 1 };
    const inPic = { x: px - LAST.w / 2 * S, y: py - LAST.h / 2 * S, w: LAST.w * S, h: LAST.h * S, up: .6 * S, dn: 1.8 * S };
    if (calmly) return { ...inPic, y: inPic.y + by.hero.top - scrollY };
    if (fold < 1) return inPic;
    const m = mb.nextElementSibling.getBoundingClientRect(), more = mb.textContent.length - 1, glide = (mbs > 50 ? 1 + ramp(mbs, 80, 99.5) : ramp(mbs, 7, 9.5)) - more, j = { x: m.right + 20 + glide * mb.offsetWidth / (more + 1), y: m.top + 8, w: 14, h: m.height - 16, up: 6, dn: 6 };
    return blend(inPic, j, ramp(p, .7, .8));
  };
  const blend = (a, b, t) => { if (!a) return b; if (!b) return a; const o = {}; for (const k of ['x', 'y', 'w', 'h', 'up', 'dn']) o[k] = mix(a[k], b[k], t); return o; };

  const candle = $('#candle'), [body, wick] = candle.children;
  let now = null, from = null, k = 1, active = by.hero, owner = by.hero, waiting = false, green = '';
  const paint = (r) => {
    now = r;
    if (!r || r.w < .5 || r.y > vh + 200 || r.y + r.h < -200) { candle.style.visibility = 'hidden'; return; }
    candle.style.visibility = '';
    body.style.transform = `translate(${r.x}px,${r.y}px) scale(${r.w / 100},${r.h / 100})`;
    const w = Math.min(r.w, Math.max(2, r.w * .152));
    wick.style.transform = `translate(${r.x + r.w / 2 - w / 2}px,${r.y - r.up}px) scale(${w / 100},${(r.h + r.up + r.dn) / 100})`;
  };
  const target = (s) => s.name === 'hero' ? camSpot : s.goal && (s.landed || s.always) ? s.goal() ?? caret(s.slot) : caret(s.slot);
  let camSpot = null, frame = 0, clock = 0, flying = 0;
  const FLY = 700;
  const fly = () => { if (calm.matches) return; from = now; flying = performance.now(); k = 0; wake(); };
  const wake = () => { if (!frame) frame = requestAnimationFrame(tick); };
  const tick = (t) => {
    frame = 0; synced = scrollY;
    if (Math.abs(vw - root.clientWidth) > 0) measure();
    const y = scrollY;
    if (y < by.hero.top + by.hero.h + vh) camSpot = camera();
    for (const f of scrubs) f(y);
    const s = scenes.findLast((s) => y >= s.from) ?? scenes[0], ride = bridges.find((b) => b.p > .05 && b.p < (b.spot ? .92 : .86)), own = ride ?? s;
    if (own !== owner) { owner = own; fly(); }
    if (s !== active) { active = s; if (s.gated && !s.ran) { s.ran = true; run(s); } }
    let to = ride ? ride.spot?.() ?? null : target(active);
    if (k < 1) { k = clamp((t - flying) / FLY); const e = 1 - (1 - k) ** 4; const nil = (r) => r && { ...r, x: r.x + r.w / 2, y: r.y + r.h / 2, w: 0, h: 0, up: 0, dn: 0 }; to = from || to ? { ...blend(from ?? nil(to), to ?? nil(from), e), wait: 0 } : to; }
    if (intro) to = intro(t, to);
    const w = !!to?.wait && k === 1; if (w !== waiting) candle.classList.toggle('wait', waiting = w);
    paint(to);
    if (k < 1 || intro) wake();
  };
  addEventListener('scroll', () => { if (Math.abs(scrollY - synced) > .01) wake(); }, { passive: true });
  addEventListener('resize', () => { measure(); wake(); });
  const scrubs = [], bridges = []; let laidOut = false;

  let intro = null;
  const opening = root.classList.contains('opening');
  try { sessionStorage.setItem('tickr-seen', 1); } catch {}
  addEventListener('pagehide', () => { try { sessionStorage.setItem('tickr-kept', JSON.stringify({ day: root.dataset.theme === 'light', y: scrollY, w: vw, pics: inSight().map((i) => i.currentSrc) })); } catch {} });
  const typing = new WeakMap();
  const type = async (cmd, fast) => {
    const el = $('.typed', cmd), text = el.dataset.text ??= el.textContent, id = {}; typing.set(cmd, id);
    if (calm.matches) return true;
    const gap = fast ?? clamp(420 / text.length, 18, 60);
    for (let i = 0; i <= text.length; i++) { if (typing.get(cmd) !== id) return false; el.textContent = text.slice(0, i); wake(); await wait(gap); }
    cmd.classList.add('hit'); await wait(140); cmd.classList.remove('hit');
    return typing.get(cmd) === id;
  };
  const play = () => {
    const cmd = $('.cmd', hero), t0 = performance.now();
    type(cmd, 45);
    let start = null;
    intro = (t, land) => {
      const e = t - t0, big = caret($('.slot', cmd)) ?? { x: vw / 2, y: vh / 2, w: 10, h: 20, up: 3, dn: 3 };
      if (e < 560) return big;
      start ??= big; const j = clamp((e - 560) / 560), q = 1 - (1 - j) ** 4;
      if (j === 1) { intro = null; setTimeout(done, 1300); }
      return { ...blend(start, land, q), wait: 0 };
    };
    const done = () => { root.classList.remove('opening'); intro = null; typing.set(cmd, {}); $('.typed', cmd).textContent = 'nvda 1d'; for (const n of evs) removeEventListener(n, done); wake(); };
    const evs = ['wheel', 'keydown', 'pointerdown', 'touchstart']; for (const n of evs) addEventListener(n, done, { passive: true });
  };

  const run = async (s, fast) => {
    if (s.busy) return; s.busy = true; s.landed = false; if (s === active) fly();
    try { if (!s.cmd || await type(s.cmd, fast)) { s.landed = true; if (s === active) fly(); await s.go?.(); } } finally { s.busy = false; }
  };
  const enter = new IntersectionObserver((es) => { for (const e of es) if (e.isIntersecting) { const s = scenes.find((s) => (s.cmd && s.name !== 'hero' ? s.cmd : s.el) === e.target); enter.unobserve(e.target); if (s && !s.ran) { s.ran = true; if (s.name !== 'hero') run(s); } } }, { rootMargin: '0px 0px -12% 0px' });
  $$('[data-run]').forEach((b) => b.addEventListener('click', () => { const s = scenes.find((s) => s.el.contains(b)); if (s.name === 'hero') { setShut('hero', true); setTimeout(() => { type(b, 45).then(() => setShut('hero', false)); }, 420); } else run(s); }));

  const setShut = (where, on) => {
    shut[where] = on;
    const el = where === 'hero' ? stage : by.end.el, key = $('[data-key]', el);
    key.setAttribute('aria-pressed', on); $('span', key).textContent = on ? 'Open the chart' : 'Close the chart';
    key.classList.add('down'); setTimeout(() => key.classList.remove('down'), 140);
    if (where === 'hero') trace.classList.toggle('shut', on); else shutEnd(on);
    fly();
  };
  const toggle = (where) => setShut(where, !shut[where]);
  $$('[data-key]').forEach((b) => b.addEventListener('click', () => toggle(b.closest('#hero') ? 'hero' : 'end')));
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() !== 'k' || e.ctrlKey || e.metaKey || e.altKey || e.repeat || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (active.name === 'hero' && scrollY < vh * .3) toggle('hero'); else if (active.name === 'end') toggle('end'); });

  const win = $('.end .win'), shutBox = $('.end .shut');
  const endSpot = () => { const r = shutBox.getBoundingClientRect(), S = r.width / 1100; return { x: r.left + (LAST.x - LAST.w / 2) * S, y: r.top + (LAST.y - LAST.h / 2) * S, w: LAST.w * S, h: LAST.h * S, up: .6 * S, dn: 1.8 * S }; };
  const pct = (f) => { const a = (LAST.x - LAST.w / 2) / 11, b = (LAST.y - LAST.h / 2) / 6.88; return `inset(${b * f}% ${(100 - a - LAST.w / 11) * f}% ${(100 - b - LAST.h / 6.88) * f}% ${a * f}% round ${14 * (1 - f)}px)`; };
  let foldK = 0, foldY = calm.matches ? 0 : 1;
  const foldWin = () => { const f = 1 - (1 - foldK) * (1 - foldY); win.style.clipPath = f > 0 ? pct(f) : ''; win.style.visibility = f === 1 ? 'hidden' : ''; };
  const folding = follow((f) => { foldK = f; foldWin(); }, { speed: 7 });
  const shutEnd = (on) => folding.to(on ? 1 : 0);
  by.end.goal = () => shut.end ? null : endSpot();
  by.end.always = true;

  const picks = $$('.pick button'), pics = $$('#types img'), edge = $('.edge');
  let shown = 'candles', wipe = null, wiping = 0;
  const types = $('#types'), LEFT = { candles: [692, 104], heikin: [692, 104], renko: [826, 96], break: [928, 96], kagi: [842, 96], area: [692, 104] };
  const choose = (name) => {
    if (name === shown) return;
    picks.forEach((b) => { b.setAttribute('aria-selected', b.dataset.t === name); b.tabIndex = b.dataset.t === name ? 0 : -1; });
    const next = pics.find((i) => i.dataset.t === name), old = pics.find((i) => i.dataset.t === shown);
    wipe?.finish(); shown = name; next.loading = 'eager';
    const ready = next.decode().catch(() => {}), id = ++wiping;
    next.alt = 'NVDA for six months, drawn as ' + picks.find((b) => b.dataset.t === name).textContent; old.alt = '';
    ready.then(() => {
      if (id !== wiping) return;
      pics.forEach((i) => { if (i !== next && i !== old) i.style.visibility = 'hidden'; i.style.zIndex = i === next ? 1 : 0; }); next.style.visibility = '';
      if (calm.matches) { old.style.visibility = 'hidden'; return; }
      const o = { duration: 900, easing: 'cubic-bezier(.6,0,.2,1)' };
      wipe = next.animate({ clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] }, o); edge.style.zIndex = 2;
      edge.animate({ transform: ['translateX(0)', 'translateX(100%)'] }, o); edge.animate({ opacity: [0, 1, 1, 0], offset: [0, .06, .94, 1] }, 900);
      wipe.onfinish = () => { if (id === wiping) old.style.visibility = 'hidden'; };
    });
  };
  picks.forEach((b, i) => { b.tabIndex = i ? -1 : 0; b.addEventListener('click', () => choose(b.dataset.t)); b.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = picks[(i + d + picks.length) % picks.length]; n.focus(); choose(n.dataset.t); }); });
  by.charts.go = () => { choose(shown === 'renko' ? 'candles' : 'renko'); };

  const count = $('#count');

  const PLAY = 'M7 4L10 5.75L10 14.25L7 16ZM10 5.75L17 10L17 10L10 14.25Z', PAUSE = 'M5 4L8.500 4L8.500 16L5 16ZM11.500 4L15 4L15 16L11.500 16Z';
  const films = new Map();
  $$('.film').forEach((f) => {
    const v = $('video', f), b = $('.round', f), path = $('path', b), n = f.dataset.film; let held = false, near = false, begun = false, seen = false;
    const show = (on) => { const d = on ? PAUSE : PLAY, t = on ? 'Pause' : v.ended ? 'Play again' : 'Play'; path.setAttribute('d', d); path.style.setProperty('d', `path("${d}")`); b.setAttribute('aria-label', t); $('.tip', b).textContent = t; };
    const load = () => { if (near) return; near = true; v.src = `film/${n}${lean() ? '-s' : ''}.mp4`; v.preload = 'auto'; v.load(); };
    const start = () => { if (f.dataset.hold) return Promise.resolve(); load(); begun = true; return v.play().catch(() => {}); };
    const calmly = () => atRest(f, () => { if (seen && !held && !v.ended) start(); });
    const lit = () => f.classList.add('ready'); v.addEventListener('playing', () => { v.requestVideoFrameCallback ? v.requestVideoFrameCallback(lit) : lit(); show(true); });
    v.addEventListener('pause', () => show(false)); v.addEventListener('ended', () => show(false));
    v.addEventListener('error', () => { f.classList.remove('ready'); $('img', f).srcset = `film/${n}-end-s.webp 1400w, film/${n}-end-m.webp 2640w, film/${n}-end.webp 3850w`; b.hidden = true; });
    b.addEventListener('click', () => { if (v.paused) { held = false; start(); } else { held = true; v.pause(); } });
    let close = false; new IntersectionObserver(([e]) => { close = e.isIntersecting; if (close && !calm.matches && !near) atRest(v, () => close && load()); }, { rootMargin: '900px' }).observe(f);
    new IntersectionObserver(([e]) => { seen = e.intersectionRatio >= .55; if (calm.matches || held) return; if (seen) { if (!v.ended && !f.hasAttribute('data-wait')) calmly(); } else if (e.intersectionRatio < .2 && !v.paused) v.pause(); }, { threshold: [0, .2, .55] }).observe(f);
    f.free = () => { const r = f.getBoundingClientRect(); if (!calm.matches && !held && !v.ended && r.top < vh * .6 && r.bottom > vh * .4) atRest(f, () => { if (!held && !v.ended) start(); }); };
    if (calm.matches) { const i = $('img', f); i.srcset = `film/${n}-end-s.webp 1400w, film/${n}-end-m.webp 2640w, film/${n}-end.webp 3850w`; i.src = `film/${n}-end.webp`; }
    films.set(n, { play: () => { if (begun && v.ended) { v.currentTime = 0; } return calm.matches ? 0 : atRest(f, start); }, again: () => { v.currentTime = 0; held = false; start(); } });
  });
  for (const [s, n] of [['draw', 'draw'], ['test', 'test'], ['screen', 'screen']]) $('[data-run]', by[s].el).addEventListener('click', () => films.get(n).again());

  const board = $('#board'), svg = $('svg', board), hand = $('.hand', board), tag = $('.hand .num'), rang = $('#rang');
  const PX = [[1,3203,17,483,63,468,91],[2,3227,17,483,34,478,74],[1,3255,17,511,6,493,41],[1,3280,17,447,63,441,75],[2,3308,17,447,8,406,58],[1,3332,17,445,10,391,71],[2,3360,17,445,16,411,53],[1,3385,17,450,11,432,41],[1,3413,17,388,62,380,96],[2,3437,17,388,6,361,50],[1,3465,17,349,45,331,90],[1,3493,17,242,106,223,190]];
  const B = PX.slice(0, -1).map(([c, , , y, h, wy, wh]) => { const v = (p) => 170 - (p - 349) * .0203; return c === 1 ? [c, v(y + h), v(y), v(wy + wh), v(wy)] : [c, v(y), v(y + h), v(wy + wh), v(wy)]; });
  let price = 170, top = 170.2, level = 172, W = 0, H = 0, race = 0, fired = false, rise = 0;
  const Y = (v) => 40 + (175 - v) / 10 * (H - 80), V = (y) => 175 - (y - 40) / (H - 80) * 10;
  const draw = () => {
    const n = narrow.matches ? 6 : B.length, use = B.slice(-n), pad = parseFloat(getComputedStyle(root).getPropertyValue('--px')) || Math.max(24, (W - 1312) / 2), step = (W - 2 * pad) / (n + .62), w = step * .62;
    const one = ([c, o, cl, lo, hi], i) => { const x = pad + step * i, a = Y(Math.max(o, cl)), h = Math.max(2, Math.abs(Y(o) - Y(cl))); return `<g style="--i:${i}" class="k"><rect x="${x + w / 2 - w * .076}" y="${Y(hi)}" width="${w * .152}" height="${Y(lo) - Y(hi)}" fill="var(--${c === 1 ? 'up' : 'down'})"/><rect x="${x}" y="${a}" width="${w}" height="${h}" fill="var(--${c === 1 ? 'up' : 'down'})"/></g>`; };
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.innerHTML = use.map(one).join('') + '<g fill="var(--up)"><rect/><rect/></g>';
    board._x = pad + step * n; board._w = w; board._own = use.map(([, o, cl], i) => ({ x: pad + step * i, y: Y(Math.max(o, cl)), w, h: Math.max(2, Math.abs(Y(o) - Y(cl))) })); board._px = PX.slice(-n - 1); grown(); wake();
  };
  const grown = () => {
    const [b, w] = svg.lastChild.children, a = Y(Math.max(price, 170)), h = Math.max(4, Y(170) - Y(price)), hi = Math.min(a, Y(top + .15)), t = board._w * .152;
    for (const [k, v] of Object.entries({ x: board._x, y: a, width: board._w, height: h })) b.setAttribute(k, v);
    for (const [k, v] of Object.entries({ x: board._x + board._w / 2 - t / 2, y: hi, width: t, height: Y(169.6) - hi })) w.setAttribute(k, v);
  };
  const put = follow((v) => { hand.style.transform = `translateY(${v}px)`; }, { speed: 16 });
  const setLevel = (v, quick) => { level = clamp(Math.round(v * 20) / 20, 165, 175); tag.textContent = `NVDA ≥ ${level.toFixed(2)}`; hand.setAttribute('aria-valuenow', level); hand.setAttribute('aria-valuetext', level.toFixed(2)); put.speed = quick ? 45 : 16; put.to(Y(level)); };
  const state = (hit) => { fired = hit; board.classList.toggle('rang', hit); rang.textContent = hit ? 'Triggered' : 'Armed'; };
  const climb = () => {
    cancelAnimationFrame(race); state(false);
    if (calm.matches) { price = top = 173.4; grown(); wake(); if (level <= 173.4) state(true); return; }
    const a = performance.now(), go = (t) => { const e = clamp((t - a) / 2200); price = 170 + 3.4 * (e < 1 ? e * e * (3 - 2 * e) + Math.sin(e * 19) * .07 * (1 - e) : 1); top = Math.max(price, e < .02 ? price : top) ; if (!fired && price >= level) state(true); grown(); wake(); if (e < 1) race = requestAnimationFrame(go); }; top = 170; race = requestAnimationFrame(go);
  };
  by.alert.goal = () => { const r = svg.getBoundingClientRect(), a = Y(Math.max(price, 170)), h = Math.max(4, Y(170) - Y(price)); return { x: r.left + board._x, y: r.top + a, w: board._w, h, up: Math.max(0, a - Y(top + .15)), dn: Math.max(0, Y(169.6) - Y(170)) }; };
  by.alert.go = async () => { rise = 1; await wait(500); climb(); };
  let grab = null;
  hand.addEventListener('pointerdown', (e) => { grab = e.clientY - (Y(level) + board.getBoundingClientRect().top); hand.setPointerCapture(e.pointerId); cancelAnimationFrame(race); state(false); price = 170; top = 170.2; grown(); wake(); });
  hand.addEventListener('pointermove', (e) => { if (grab != null) setLevel(V(e.clientY - grab - board.getBoundingClientRect().top), true); });
  const drop = () => { if (grab == null) return; grab = null; climb(); };
  hand.addEventListener('pointerup', drop); hand.addEventListener('pointercancel', drop);
  hand.addEventListener('keydown', (e) => { const d = { ArrowUp: .25, ArrowDown: -.25, PageUp: 1, PageDown: -1 }[e.key]; if (!d) return; e.preventDefault(); setLevel(level + d); clearTimeout(hand._t); hand._t = setTimeout(climb, 500); });
  new ResizeObserver(() => { W = board.offsetWidth; H = board.offsetHeight; draw(); put.to(Y(level), true); }).observe(board);

  const CL = '143.43 144.07 145.01 146.47 146.13 146.19 148.33 148.52 152.05 152.61 154.20 153.60 152.75 151.83 150.59 150.83 153.15 155.49 153.13 151.99 154.54 154.79 156.90 157.20 158.21 156.58 157.47 157.78 158.19 159.55 156.99 156.39 159.17 159.18 160.60 160.40 162.69 161.42 161.68 163.98 163.68 164.04 163.44 163.86 166.11 165.87 167.54 171.40'.split(' ').map(Number);
  const bars = $('#bars'), canvas = $('canvas', bars), still = $('img', bars), pl = $('#pl'), deal = $('#deal'); let ctx = null, files = null, drawn = -1, want = 0, bits = new Map();
  const load = () => { if (files || calm.matches) return; const s = lean() ? '-s' : '-m'; canvas.width = s === '-s' ? 1400 : 2640; canvas.height = s === '-s' ? 876 : 1652; files = CL.map((_, i) => { const im = new Image(); im.src = `bars/${String(i).padStart(2, '0')}${s}.webp`; return im; }); files[0].decode().then(() => { ctx = canvas.getContext('2d', { alpha: false }); bar(want); }).catch(() => {}); };
  let busy = 0;
  const pump = () => {
    if (!ctx || busy > 1) return;
    const i = [want, want + 1, want - 1, want + 2, want - 2, want + 3].find((j) => j >= 0 && j < 48 && !bits.has(j)); if (i == null) return;
    busy++; bits.set(i, null);
    files[i].decode().then(() => createImageBitmap(files[i])).then((b) => { bits.set(i, b); for (const j of [...bits.keys()]) if (bits.get(j) && Math.abs(j - want) > 4) { bits.get(j).close(); bits.delete(j); } }).catch(() => bits.delete(i)).finally(() => { busy--; bar(want); pump(); });
  };
  const bar = (i) => {
    want = i; pump(); if (!ctx) return;
    let best = -1; for (const [j, b] of bits) if (b && (best < 0 || Math.abs(j - want) < Math.abs(best - want))) best = j;
    if (best >= 0 && best !== drawn && (drawn < 0 || Math.abs(best - want) < Math.abs(drawn - want))) { ctx.drawImage(bits.get(best), 0, 0, canvas.width, canvas.height); drawn = best; canvas.hidden = false; still.style.visibility = 'hidden'; }
  };
  const money = (v) => (v < 0 ? '−' : '+') + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const replay = (y) => {
    const s = by.replay; if (y < s.top - vh * 2 || y > s.top + s.h + vh) return; load();
    if (calm.matches) return;
    const q = clamp((y - s.a) / s.L), back = q < .2, n = Math.round(clamp(back ? 1 - q / .16 : (q - .24) / .68) * 47); bar(n);
    const v = back || n < 5 ? 0 : n < 41 ? (CL[n] - 146.13) * 100 : 1987, t = back || n < 5 ? '0.00' : money(v); if (pl.textContent !== t) { pl.textContent = t; pl.className = 'pl num ' + (back || n < 5 ? '' : v < 0 ? 'down' : 'up'); }
    const d = back || n < 5 ? 'Simulated: no trade yet.' : n < 41 ? 'Simulated: 100 shares bought at 146.13.' : 'Simulated: 100 shares bought at 146.13, sold at 166.00.'; if (deal.textContent !== d) deal.textContent = d;
  };
  scrubs.push(replay);

  const hint = $('#said').textContent, said = $('#said'), hosts = $$('.live').map((el) => ({ el, name: el.dataset.live, box: $('.in', el), img: $('img', el), state: 'off' }));
  const can = () => !narrow.matches && !calm.matches && !navigator.connection?.saveData && matchMedia('(pointer: fine)').matches;
  const tell = (h, m) => h.frame?.contentWindow?.postMessage(m, '*');
  const mount = (h) => {
    if (h.state !== 'off' || !can()) return;
    h.state = 'loading'; const f = h.frame = document.createElement('iframe'); f.src = 'app/index.html'; f.title = 'tickr running with made-up prices'; f.tabIndex = -1; f.inert = true; f.setAttribute('scrolling', 'no'); if (location.protocol !== 'file:') f.setAttribute('sandbox', 'allow-scripts allow-forms');
    const c = h.cover = document.createElement('button'); c.className = 'cover'; c.type = 'button'; c.setAttribute('aria-label', 'Use tickr with mouse and keyboard, Escape leaves it'); c.innerHTML = '<span>Click to use it, Esc to leave</span>';
    c.addEventListener('click', () => { if (h.state !== 'on' || !h.el.classList.contains('on')) return; h.el.classList.add('in-use'); h.frame.inert = false; h.frame.focus({ preventScroll: true }); });
    h.el.addEventListener('pointerleave', h.leave = () => release(h));
    h.timer = setTimeout(() => { if (h.state === 'loading') fallback(h); }, 15000);
    h.box.append(f, c);
  };
  const release = (h, back) => { if (!h.el.classList.contains('in-use')) return; h.el.classList.remove('in-use'); if (h.frame) { h.frame.blur(); h.frame.inert = true; } if (back) h.cover?.focus({ preventScroll: true }); else if (document.activeElement === h.frame) document.activeElement.blur(); };
  const unmount = (h) => { if (h.state === 'off' || h.state === 'failed') return; clearTimeout(h.timer); h.el.removeEventListener('pointerleave', h.leave); h.el.classList.remove('on', 'in-use'); if (h.name === 'practice') { h.open = h.set = h.want = h.started = false; clearTimeout(h.calm); clearTimeout(h.gone); again.disabled = false; if (told) offer(); else { $('.answer', h.box)?.remove(); fresh(); } } h.frame.remove(); h.cover.remove(); h.frame = h.cover = null; h.state = 'off'; };
  const fallback = (h) => { h.state = h.state === 'off' ? 'off' : h.state; unmount(h); h.state = 'failed'; film(h); if (h.name === 'practice' && told) offer(); };
  const PARTS = [['aapl 1y', 0, 2.25], ['type renko', 2.25, 4.85], ['nvda 1d; type candles; alert >= 172', 4.85, 9.6]];
  const film = (h) => {
    if (h.film) return; h.film = 1; if (h.name === 'practice') return;
    const all = $$('#chips .chip'), light = (i) => all.forEach((c, n) => c.classList.toggle('on', n === i)); $('#ask').hidden = true; said.hidden = true; $('.demo', by.type.el).textContent = 'Prices are made up.';
    all.forEach((c, i) => { c.classList.remove('on'); if (i < 3) c.textContent = PARTS[i][0]; else c.hidden = true; });
    h.img.srcset = `film/cmds${calm.matches ? '-end' : ''}-s.webp 1400w, film/cmds${calm.matches ? '-end' : ''}.webp 3850w`;
    const v = document.createElement('video'); Object.assign(v, { muted: true, playsInline: true, preload: 'none' }); v.setAttribute('playsinline', ''); v.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;opacity:0'; h.box.append(v);
    let until = Infinity, picked = false; const load = () => { if (!v.src) v.src = `film/cmds${lean() ? '-s' : ''}.mp4`; }, show = () => { v.style.opacity = 1; };
    const watch = () => { const t = v.currentTime; light(PARTS.findIndex((q) => t >= q[1] - .01 && t < q[2] - .01)); if (t >= until - .04) { v.pause(); light(PARTS.findIndex((q) => q[2] === until)); } else if (!v.paused) next(); }, next = () => v.requestVideoFrameCallback ? v.requestVideoFrameCallback(watch) : setTimeout(watch, 60);
    v.addEventListener('playing', () => { show(); next(); });
    v.addEventListener('error', () => { v.removeAttribute('src'); v.style.opacity = 0; light(-1); said.hidden = false; said.textContent = 'The film did not load. Check your connection and pick a command again.'; });
    h.play = (i) => {
      const [, a, z] = PARTS[i]; picked = true; until = z; said.hidden = true; light(i); load();
      const go = () => { if (calm.matches) { v.addEventListener('seeked', show, { once: true }); v.currentTime = z - .1; } else { v.currentTime = a; v.play().catch(() => {}); } };
      if (v.readyState) go(); else { v.addEventListener('loadedmetadata', go, { once: true }); v.preload = 'auto'; v.load(); }
    };
    if (calm.matches) return;
    new IntersectionObserver(([e]) => { if (!e.isIntersecting) v.pause(); else if (!picked && !v.ended) { load(); v.play().catch(() => {}); } }, { threshold: .4 }).observe(h.box);
  };
  const verdict = $('#verdict'), tradeBtns = $$('#trade button');
  for (const h of hosts) {
    if (!can()) film(h);
    else new IntersectionObserver(([e]) => { h.near = e.isIntersecting; if (h.state === 'failed') return; atRest(h, () => { if (h.near) { for (const o of hosts) if (o !== h && !o.near) unmount(o); mount(h); } else if (h.state !== 'off') unmount(h); }); }, { rootMargin: '700px 0px' }).observe(h.el);
  }
  const set = (on) => tradeBtns.forEach((b) => { b.disabled = !on; });
  let side = null, told = false, held = false;
  const fresh = () => { verdict.textContent = ''; verdict.className = 'verdict num'; again.hidden = true; side = null; set(true); };
  const offer = () => { again.textContent = can() && hosts[1].state !== 'failed' ? 'Next chart' : 'Try again'; again.hidden = false; if (held) again.focus({ preventScroll: true }); held = false; };
  const KNOWN = { Long: ['prac-end', '+5.31%', 'up'], Short: ['prac-short', '−5.31%', 'down'], Skip: ['prac-skip', 'Market +13.34%', 'up'] };
  const answer = async (which) => {
    const [n, t, tone] = KNOWN[which], h = hosts[1], im = new Image(); told = true; set(false); verdict.textContent = which === 'Skip' ? 'Skipped' : which; verdict.className = 'verdict num';
    im.className = 'answer'; im.sizes = h.img.sizes; im.alt = `The same chart half a year later, simulated result for ${which}`; im.srcset = `film/${n}-s.webp 1400w, film/${n}-m.webp 2640w, film/${n}.webp 3850w`; im.src = `film/${n}.webp`;
    try { await im.decode(); } catch { told = false; fresh(); verdict.className = 'verdict say'; verdict.textContent = 'The answer did not load. Check your connection and choose again.'; return; }
    h.img.after(im); if (!calm.matches) { const o = { duration: 1200, easing: 'cubic-bezier(.6,0,.2,1)' }; await im.animate({ clipPath: ['inset(0 100% 0 0)', 'inset(0 0% 0 0)'] }, o).finished; }
    verdict.textContent = t; verdict.className = 'verdict num ' + tone; offer();
  };
  addEventListener('message', (e) => {
    const h = hosts.find((h) => h.frame && h.frame.contentWindow === e.source), d = e.data; if (!h || d?.from !== 'tickr') return;
    if (d.ready) { clearTimeout(h.timer); h.state = 'on'; if (h.name !== 'practice') h.el.classList.add('on'); if (h.name === 'practice') { tell(h, { run: 'practice' }); tell(h, { press: 'Start' }); } if (h.queue) { tell(h, { run: h.queue }); h.queue = null; } }
    if (h.name === 'practice' && d.pressed === 'Start' && !d.ok) { h.tries = (h.tries ?? 0) + 1; if (h.tries < 3) { tell(h, { run: 'practice' }); tell(h, { press: 'Start' }); } else fallback(h); }
    if (d.escape) { h.left = performance.now(); release(h, true); }
    if (d.ran && h.name === 'type') { const ok = d.ok || /^(Action|Symbol) /.test(d.why ?? ''); h.done?.(ok); h.done = null; said.textContent = ok ? hint : `tickr has no command "${d.ran}". Try a symbol with a range, like aapl 1y.`; }
    if (d.practice != null && h.name === 'practice') {
      const t = d.practice, open = h.open = !!d.buttons?.includes('Long'); clearTimeout(h.gone); if (!t && h.started) h.gone = setTimeout(() => restart(h), performance.now() - (h.left ?? -1e6) < 1500 ? 0 : 900); if (open) h.started = true; if (h.el.classList.contains('on')) { set(open); if (open && h.keyed) { h.keyed = false; tradeBtns[0].focus({ preventScroll: true }); } } clearTimeout(h.calm); h.set = false; if (open) h.calm = setTimeout(() => { h.set = true; enter2(h); }, 1200); if (!h.el.classList.contains('on')) return;
      if (open) { verdict.textContent = ''; verdict.className = 'verdict num'; side = null; }
      if (/SIMULATED RESULT/i.test(t)) { const m = t.match(/Return\s*([+\-−–][\d.]+%)/) ?? t.match(/Market\s*([+\-−–][\d.]+%)/); const r = m?.[1] ?? ''; verdict.textContent = side === 'Skip' ? `Market ${r}` : r; verdict.className = 'verdict num ' + (/^\+/.test(r) ? 'up' : 'down'); offer(); }
    }
  });
  const restart = (h) => {
    if (h.state !== 'on') return; h.started = h.set = false; clearTimeout(h.calm); tell(h, { run: 'practice' }); tell(h, { press: 'Start' });
    if (!h.el.classList.contains('on')) return; const back = h.el.contains(document.activeElement); release(h); h.el.classList.remove('on'); $('.answer', h.box)?.remove(); told = false; fresh(); if (back) tradeBtns[0].focus({ preventScroll: true });
  };
  const enter2 = (h) => { if (!h.want || !h.set || h.state !== 'on') return; h.want = false; again.classList.remove('busy'); again.disabled = false; again.hidden = true; told = false; fresh(); h.el.classList.add('on'); { const im = $('.answer', h.box); setTimeout(() => im?.remove(), 900); } if (h.keyed) tradeBtns[0].focus({ preventScroll: true }); h.keyed = false; };
  const again = document.createElement('button'); again.className = 'btn btn-quiet'; again.type = 'button'; again.textContent = 'Next chart'; again.hidden = true; $('#trade').append(again);
  tradeBtns.forEach((b) => b.addEventListener('click', () => { const h = hosts[1]; held = b.matches(':focus-visible'); if (!h.el.classList.contains('on')) { answer(b.dataset.side); return; } side = b.dataset.side; set(false); verdict.textContent = side === 'Skip' ? 'Skipped' : side; verdict.className = 'verdict num'; tell(h, { press: side }); if (side !== 'Skip') { tell(h, { step: 24 }); tell(h, { press: 'Close at this close' }); } }));
  again.addEventListener('click', () => { const h = hosts[1], keyed = again.matches(':focus-visible'); again.hidden = true; verdict.textContent = ''; if (told) { h.keyed = keyed; if (can() && h.state !== 'failed') { h.want = true; again.hidden = false; again.disabled = true; again.textContent = 'Opening'; enter2(h); if (h.want) setTimeout(() => { if (!h.want) return; h.want = false; again.disabled = false; told = false; fresh(); $('.answer', h.box)?.remove(); }, 6000); return; } told = false; fresh(); $('.answer', h.box)?.remove(); if (keyed) tradeBtns[0].focus({ preventScroll: true }); return; } h.keyed = keyed; tell(h, { press: 'Next setup' }); });
  const runBtn = $('#ask .btn');
  const send = (t, from = runBtn) => {
    const h = hosts[0]; t = t.trim();
    if (!t) { act(runBtn, () => Promise.reject()); said.textContent = 'Type a command first, like aapl 1y.'; $('#say').focus(); return; }
    said.textContent = `Running ${t}`;
    if (h.state === 'on') tell(h, { run: t }); else { h.queue = t; mount(h); }
    const over = new Promise((yes, no) => { h.done?.(true); h.done = (ok) => ok ? yes() : no(); setTimeout(yes, 12000); });
    act(runBtn, () => over); if (from !== runBtn) { from.classList.add('on'); over.catch(() => {}).finally(() => from.classList.remove('on')); }
  };
  $('#ask').addEventListener('submit', (e) => { e.preventDefault(); send($('#say').value); });
  let chipJob = 0;
  $$('#chips .chip').forEach((c) => c.addEventListener('click', async () => { if (hosts[0].film) { hosts[0].play($$('#chips .chip').indexOf(c)); return; } const id = ++chipJob, i = $('#say'), t = c.textContent; $$('#chips .on').forEach((o) => o.classList.remove('on')); c.classList.add('on'); for (let n = 1; n <= t.length; n++) { if (id !== chipJob) return; i.value = t.slice(0, n); await wait(calm.matches ? 0 : 22); } send(t, c); }));

  const strip = $('#strip'), prev = $('#prev'), next = $('#next');
  let slide = 0, goal = 0;
  const ends = () => { prev.disabled = strip.scrollLeft < 4; next.disabled = strip.scrollLeft > strip.scrollWidth - strip.clientWidth - 4; };
  const glide = (x) => { goal = clamp(x, 0, strip.scrollWidth - strip.clientWidth); if (calm.matches) { strip.scrollLeft = goal; return; } cancelAnimationFrame(slide); let pos = strip.scrollLeft, last = performance.now(); const go = (t) => { const dt = Math.min(.05, (t - last) / 1000); last = t; pos += (goal - pos) * (1 - Math.exp(-dt * 7)); strip.scrollLeft = pos; if (Math.abs(goal - pos) > .5) slide = requestAnimationFrame(go); else { strip.scrollLeft = goal; slide = 0; } }; slide = requestAnimationFrame(go); };
  const stepBy = (d) => glide((slide ? goal : strip.scrollLeft) + d * (strip.firstElementChild.offsetWidth + 24) * (narrow.matches ? 1 : 2));
  prev.addEventListener('click', () => stepBy(-1)); next.addEventListener('click', () => stepBy(1)); strip.addEventListener('scroll', ends, { passive: true });
  strip.addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); stepBy(d); } });
  let hold2 = null;
  strip.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || e.button) return; cancelAnimationFrame(slide); slide = 0; hold2 = { x: e.clientX, s: strip.scrollLeft, v: 0, l: e.clientX, t: e.timeStamp }; strip.setPointerCapture(e.pointerId); strip.classList.add('drag'); });
  strip.addEventListener('pointermove', (e) => { if (!hold2) return; strip.scrollLeft = hold2.s - (e.clientX - hold2.x); const dt = e.timeStamp - hold2.t; if (dt > 0) hold2.v = mix(hold2.v, (e.clientX - hold2.l) / dt, .4); hold2.l = e.clientX; hold2.t = e.timeStamp; });
  const let2 = () => { if (!hold2) return; const v = hold2.v; hold2 = null; strip.classList.remove('drag'); if (Math.abs(v) > .05) glide(strip.scrollLeft - v * 260); };
  strip.addEventListener('pointerup', let2); strip.addEventListener('pointercancel', let2); strip.addEventListener('dragstart', (e) => e.preventDefault());

  const kbd = $('.end .key kbd'), cap = document.createElement('div'); cap.className = 'cap-key'; cap.setAttribute('aria-hidden', 'true'); cap.innerHTML = '<span>K</span>'; document.body.append(cap);
  const flood = $('#flood'), dayPic = $('#flip .day'), themeCmd = $('#theme-cmd'), flip = $('#flip'); let day = true, sun = 1, flipAt = null, slotAt = null, navBox = null;
  const tint = (on) => { const t = on ? 'light' : 'dark'; if (root.dataset.theme === t || (!on && !root.dataset.theme)) return; root.dataset.theme = t; $('meta[name=theme-color]').content = on ? '#f2f2f7' : '#111113'; };
  const view = () => ({ x: 0, y: 0, w: vw, h: vh }), DAY = [242, 242, 247], NIGHT = [17, 17, 19], CAP = [28, 28, 30], tone = (a, b, t) => a.map((v, i) => Math.round(mix(v, b[i], t))), rgb = (c) => `rgb(${c.join()})`;
  const swing = document.createElement('div'); swing.className = 'swing'; swing.setAttribute('aria-hidden', 'true'); swing.innerHTML = '<i></i><i></i><i></i>'; document.body.append(swing);
  const faces = [...swing.children], frontal = () => { const h = Math.min(vh * .6, vw * .9), w = h * .46; return { x: (vw - w) / 2, y: (vh - h) / 2 + 24, w, h }; };
  const hang = (W, deg, on) => {
    pop(swing, on); if (!on) return; const a = deg * Math.PI / 180, thick = W.w * .07, cx = W.x + W.w / 2, cy = W.y + W.h / 2, M = `translate(${cx}px,${cy}px) perspective(${W.w * 3.2}px) translate(${-W.w / 2}px,${-W.h / 2}px) rotateY(${-deg}deg)`, near = 3.2 * Math.cos(a) > .5 * Math.sin(a);
    faces.forEach((e, n) => { e.style.width = `${n === 2 ? thick : W.w}px`; e.style.height = `${W.h}px`; e.style.transform = M + (n === 1 ? ` translateZ(${-thick}px)` : n === 2 ? ` translateX(${W.w}px) rotateY(90deg)` : ''); });
    [near, !near, deg > 1].forEach((v, n) => set1(faces[n], 'visibility', v ? 'inherit' : 'hidden')); faces[0].style.setProperty('--dark', Math.sin(a) * .42);
  };
  const hole = (W) => `inset(${W.y}px ${vw - W.x - W.w}px ${vh - W.y - W.h}px ${W.x}px)`;
  const within = (R, W, k = 1) => `inset(${Math.max(0, W.y - R.y) / k}px ${Math.max(0, R.x + R.w - W.x - W.w) / k}px ${Math.max(0, R.y + R.h - W.y - W.h) / k}px ${Math.max(0, W.x - R.x) / k}px)`;
  const pop = (el, on) => set1(el, 'visibility', on ? 'visible' : ''), set1 = (el, k, v) => { if (el.style[k] !== v) el.style[k] = v; };
  const nav = $('.top .nav'), COLORS = { '--raised': [[28, 28, 30], [255, 255, 255]], '--lift': [[42, 42, 45], [228, 228, 234]], '--soft': [[163, 163, 169], [91, 91, 98]] };
  const under = (W) => { const n = navBox; return clamp((Math.min(W.x + W.w, n.right) - Math.max(W.x, n.left)) / n.width) * clamp((Math.min(W.y + W.h, n.bottom) - Math.max(W.y, n.top)) / n.height); };
  const light = (v) => { if (light.at === v) return; light.at = v; for (const k in COLORS) nav.style.setProperty(k, rgb(tone(...COLORS[k], v))); nav.style.setProperty('--ink', tone([242, 242, 247], [20, 20, 23], ramp(v, .4, .6)).join(' ')); };
  const door = (y) => {
    navBox ??= nav.getBoundingClientRect();
    if (calm.matches) { const f = (y > by.theme.top - vh * .5 && y < by.end.top - vh * .5 ? 1 : 0) * sun; tint(f > .5); light(f); if (door.at === f) return; door.at = f; flood.style.clipPath = f ? 'none' : ''; flood.style.visibility = f ? 'visible' : ''; dayPic.style.clipPath = f ? 'none' : 'inset(50%)'; return; }
    const T = by.theme.way, E = by.end.way; if (!laidOut) return;
    const keyed = E.p >= .22 && E.p < .85; pop(cap, keyed); see(kbd, !(E.p > 0 && E.p < .85));
    const f = foldY; foldY = 1 - ramp(E.p, .46, .8); if (f !== foldY) foldWin();
    if (E.p > 0) { light(E.p < .22 ? under(E.K) * sun : 0); tint(E.p < .14 && sun > .5); if (E.p >= .22) set1(flood, 'visibility', ''); pop(swing, false); root.classList.remove('turning'); return; }
    set1(flood, 'background', '');
    if (T.p < 1) { light(T.p > .27 ? under(T.W) * (sun > .5 ? 1 : 0) : 0); tint(T.p > .78 && sun > .5); set1(flood, 'visibility', ''); set1(dayPic, 'clipPath', sun > .5 ? 'none' : 'inset(50%)'); root.classList.remove('turning'); return; }
    if (sun === 0 || sun === 1) light(sun); tint(sun > .7); const still = sun === 0 || sun === 1; root.classList.toggle('turning', !still);
    if (still) { set1(flood, 'clipPath', 'none'); set1(flood, 'visibility', sun ? 'visible' : ''); set1(dayPic, 'clipPath', sun ? 'none' : 'inset(50%)'); pop(swing, false); return; }
    const W = box(box(rect(slotAt, y), frontal(), ramp(sun, 0, .3)), view(), ramp(sun, .5, 1)), open = sun > .3; light(open ? under(W) : 0);
    hang(W, 108 * ramp(sun, .3, .72), sun < .97); set1(flood, 'visibility', open ? 'visible' : ''); flood.style.clipPath = hole(W); dayPic.style.clipPath = open ? within(rect(flipAt, y), W) : 'inset(50%)';
  };
  const wanted = follow((v) => { sun = v; if (laidOut || calm.matches) { door.at = -1; door(scrollY); } }, { start: 1, speed: 4.5 });
  scrubs.push(door);
  themeCmd.addEventListener('click', async () => { const to = !day, t = $('.typed', themeCmd); t.dataset.text = to ? 'theme light' : 'theme dark'; if (!await type(themeCmd)) return; day = to; wanted.to(day ? 1 : 0); });
  by.theme.go = async () => {};

  const items = new Map();
  const item = (el) => { if (!items.has(el)) { el.classList.add('fly'); items.set(el, { el, pin: el.closest('.pin, .hold'), s: scenes.find((s) => s.el.contains(el)) }); } return items.get(el); };
  const rect = (it, y) => { const s = it.s, o = it.pin ? clamp(y - s.top, 0, s.travel) : 0, k = it.stuck; let top = it.y + o - y; if (k) top += clamp(y + k.T - k.y - o, 0, k.E); return { x: it.x, y: top, w: it.w, h: it.h }; };
  const box = (a, b, t) => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });
  const part = (R, [x, y, w, h]) => ({ x: R.x + R.w * x, y: R.y + R.h * y, w: R.w * w, h: R.h * h });
  const spotIn = (it, f, nat) => { const b = it.w / it.h, a = nat, at = it.at ?? .5; if (b >= a - .01) return f; const k = a / b, off = (k - 1) * at, x = clamp(f[0] * k - off), w = clamp(f[0] * k + f[2] * k - off) - x; return [x, f[1], w || .1, f[3]]; };
  const middle = (n) => { const k = n.w / n.h, w = Math.min(vw - (small.matches ? 32 : 96), (vh - 144) * k, 1312); return { x: (vw - w) / 2, y: 72 + (vh - 72 - w / k) / 2, w, h: w / k }; };
  let yy = 0; const base = (it, n) => it.s ? rect(it, yy) : n;
  const lay = (it, n, R) => { n = base(it, n); it.el.style.transform = `translate(${R.x - n.x}px,${R.y - n.y}px) scale(${R.w / n.w},${R.h / n.h})`; };
  const turn = (it, n, R, deg, flat) => { n = base(it, n); it.el.style.transform = `translate(${R.x + R.w / 2 - n.x}px,${R.y + R.h / 2 - n.y}px) ${flat ? `rotate(${deg}deg)` : `perspective(${vw * 1.4}px) rotateY(${deg}deg)`} scale(${R.w / n.w},${R.h / n.h}) translate(${-n.w / 2}px,${-n.h / 2}px)`; };
  const cover = (it, n, o, rad = 14) => { const s = Math.max(o.w / n.w, o.h / n.h), R = { x: o.x + (o.w - n.w * s) / 2, y: o.y + (o.h - n.h * s) / 2, w: n.w * s, h: n.h * s }; lay(it, n, R); const a = (o.x - R.x) / s, b = (o.y - R.y) / s; return { x: a, y: b, w: o.w / s, h: o.h / s, s, r: rad / s }; };
  const cut = (L, n) => `inset(${L.y}px ${n.w - L.x - L.w}px ${n.h - L.y - L.h}px ${L.x}px round ${L.r ?? 0}px)`;
  const see = (el, on) => { const v = on ? '' : 'hidden'; if (el.style.visibility !== v) el.style.visibility = v; };
  const make = (cls, into, tag = 'i') => { const e = document.createElement(tag); e.className = cls; e.setAttribute('aria-hidden', 'true'); into.append(e); return e; };
  const ride = (p, a, n, b = .4, c = .58) => box(box(a, middle(n), ramp(p, 0, b)), n, ramp(p, c, 1));

  const bridge = (name, a, b, o) => {
    const s = by[name], A = item(a), B = item(b), show = $(o.show, s.el), old = o.old && $$(o.old), g = { s, A, B, p: 0, was: -1, words: [.84, .98], inner: $('.in', b), ...o, show, old }; s.way = g;
    { const pin = B.pin, kids = [...pin.children], at = kids.findIndex((k) => k.contains(b)); g.with = [show, ...(pin.classList.contains('pin') ? kids.slice(at + 1).filter((k) => !/deck|run|slat/.test(k.className)) : [])]; for (const e of g.with) e.classList.add('show'); } s.el.classList.add('late'); if (B.pin.classList.contains('pin')) g.run = make('run', s.el); g.E ??= 0; if (g.E && !A.pin.classList.contains('hold')) { g.stick = a.closest(o.stick ?? '*'); g.stick.classList.add('stuck'); g.tail = make('run', A.pin); } s.gated = !!s.cmd && show.contains(s.cmd); bridges.push(g); return g;
  };
  const wash = (g) => { const { A, B } = g; for (const it of [A, B]) { it.el.style.transform = it.el.style.visibility = it.el.style.zIndex = ''; } if (g.inner) g.inner.style.clipPath = ''; B.el.classList.remove('bare'); g.off?.(g); };
  const dim = (g, o) => { if (g.dimmed === o) return; g.dimmed = o; for (const e of g.old ?? []) e.style.opacity = o === 1 ? '' : o; };
  const cross = (y) => {
    if (!laidOut) return; y = Math.round(y * devicePixelRatio) / devicePixelRatio;
    const moving = [];
    for (const g of bridges) {
      const p = clamp((y - g.y0) / (g.y1 - g.y0)), close = y > g.y0 - vh * 1.5 && y < g.y1 + vh * .5;
      if (close !== g.close) { g.close = close; g.A.el.classList.toggle('near', close); g.B.el.classList.toggle('near', close); if (close && !g.warm) { g.warm = true; g.ready?.(); g.deck?.querySelectorAll('[data-src]').forEach((i) => { i.src = i.dataset.src; i.removeAttribute('data-src'); }); for (const im of [...$$('img', g.A.el), ...$$('img', g.B.el), ...$$('img', g.deck ?? document.createElement('i'))]) { im.loading = 'eager'; im.decode().catch(() => {}); } } }
      const off = p === 0 ? '0' : ''; if (g.s.el.style.opacity !== off) g.s.el.style.opacity = off; const live = p > g.words[1] - .12 ? '' : 'none'; if (g.s.el.style.pointerEvents !== live) g.s.el.style.pointerEvents = live;
      const op = ramp(p, ...g.words); if (g.op !== op) { g.op = op; for (const e of g.with) e.style.opacity = op === 1 ? '' : op; }
      g.p = p; dim(g, 1 - ramp(p, .01, .13)); if (p === g.was && (p === 0 || p === 1)) continue;
      const film = g.B.el.dataset.film; g.was = p;
      if (p === 0 || p === 1) { wash(g); if (p === 1 && g.E) g.A.el.style.visibility = 'hidden'; if (p === 0) g.B.el.style.visibility = 'hidden'; if (film) { if (p === 0) g.B.el.dataset.hold = 1; else { delete g.B.el.dataset.hold; g.B.el.free(); } } continue; }
      moving.push([g, p, film]);
    }
    for (const [g, p, film] of moving) {
      if (film && !g.B.el.dataset.hold) g.B.el.dataset.hold = 1; see(g.A.el, true); see(g.B.el, true);
      yy = y; g.draw(p, rect(g.A, y), rect(g.B, g.y1), g, y);
    }
  };
  const arrange = () => {
    root.classList.add('flat'); if (calm.matches) return; const D = vh * 1.35, at = (el) => el.getBoundingClientRect();
    for (const s of [by.grids, by.replay]) { s.L = vh * (s === by.grids ? .6 : small.matches ? 2.6 : 3.6); s.el.style.height = `${vh + D + s.L + (bridges.find((g) => g.A.s === s)?.E ?? 0) * D}px`; }
    for (const g of bridges) { g.wide ??= g.words; g.words = narrow.matches && g.tight || g.wide; g.op = -1; g.D = D; if (g.run) g.run.style.height = `${D}px`; if (g.tail) g.tail.style.height = `${g.E * D}px`; }
    const gaps = bridges.map((g) => { const s = at(g.A.s.el), a = at(g.A.el), t = g.A.el.style.transform; if (g.A.pin?.classList.contains('hold')) return -(vh + g.E * D); g.A.el.style.transform = 'none'; const r = at(g.A.el); g.A.el.style.transform = t; return r.top + r.height * (g.grip ?? .5) - vh * (g.hang ?? .5) - s.bottom + (g.A.pin ? D : 0); });
    const first = bridges.map((g) => g.A.s.el.offsetHeight); bridges.forEach((g, i) => { const held = g.A.pin?.classList.contains('hold'), least = i && !held ? D + vh * .2 - first[i] : -1e9; g.s.el.style.marginTop = `${Math.round(Math.max(gaps[i], least))}px`; });
  };
  const chart = () => {
    const kept = []; for (const it of items.values()) { kept.push([it.el, it.el.style.transform]); it.el.style.transform = 'none'; }
    const loose = strip.classList.contains('loose'); if (loose) strip.classList.remove('loose');
    for (const it of items.values()) { const r = it.el.getBoundingClientRect(), im = $('img', it.el); it.x = r.left; it.w = r.width; it.h = r.height; it.y = r.top + scrollY; it.at = im ? parseFloat(getComputedStyle(im).objectPosition) / 100 : .5; if (strip.contains(it.el)) it.x += strip.scrollLeft; }
    for (const g of bridges) if (g.stick) { const y = g.stick.getBoundingClientRect().top + scrollY, T = vh * (g.hang ?? .5) - (g.A.y + g.A.h * (g.grip ?? .5) - y); g.stick.style.top = `${T}px`; const k = { y, T, E: g.E * g.D }; for (const it of items.values()) if (g.stick.contains(it.el)) it.stuck = k; }
    if (loose) strip.classList.add('loose');
    for (const [el, t] of kept) el.style.transform = t;
    root.classList.remove('flat'); for (const s of [by.grids, by.replay]) if (!s.L || calm.matches) { s.a = s.top; s.L = s.h; }
    if (calm.matches) return;
    for (const g of bridges) { const s = g.s; g.y0 = s.top; g.y1 = s.top + g.D; g.was = -1; s.a = g.y1; s.travel = g.B.pin.classList.contains('hold') ? s.h - vh : g.D; s.from = g.y1 - g.D * (.96 - g.words[0]); s.el.dataset.land = (g.D + 1 + (s === by.replay ? s.L * .25 : 0)) / (s.el.offsetHeight - innerHeight); }
    by.hero.travel = by.hero.h - vh; laidOut = true;
  };

  const NAME = [28, 28, 30]; const liveOf = (n) => $(`[data-live=${n}]`), F = (n) => $(`[data-film=${n}]`);
  const COL = [2, 0, 4, 1, 5, 3], CELL = Array.from({ length: 121 }, (_, i) => (i * 73 + (i % 11) * 19) % 121 / 121);
  if (!calm.matches) {
    flipAt = item(flip); slotAt = item($('.slot', themeCmd));

    { const b = liveOf('type'), sheet = make('sheet', $('.in', b)), label = make('bar-name', sheet); label.textContent = 'Open chart';
      bridge('type', quote, b, { E: .09, show: '.head', old: '.tray h2, #mb, #mb + small, .tray .ticker img', off: () => { sheet.style.opacity = 0; b.style.removeProperty('--drop'); }, draw(p, a, n, g) {
        const drop = 56 * (1 - ramp(p, .66, .8)), t = ramp(p, .04, .4);
        const src = part(a, [.73, .3775, .231, .114]); g.B.el.classList.add('bare');
        const L = cover(g.B, n, ride(p, src, n), 14); g.inner.style.clipPath = cut(L, n);
        sheet.style.opacity = 1; sheet.style.background = rgb(tone(NAME, CAP, ramp(p, .1, .4))); const size = mix(a.w * .0245 / L.s, 17, t), mid = mix(L.y + L.h / 2, drop - 28, t), edge = Math.max(mid + mix(size, 28, t), mix(L.y + L.h, drop, ramp(p, .05, .34)));
        b.style.setProperty('--drop', `${drop}px`); sheet.style.clipPath = `inset(0 0 ${n.h - edge}px 0)`; label.style.fontSize = `${size}px`; label.style.transform = `translate(${mix(L.x + L.w / 2, 24, t)}px,${mid}px) translate(${-50 * (1 - t)}%,-50%)`;
      } }); }

    { const all = $$('#types img'), rails = all.map(() => make('rail', $('#types').parentElement)), col = (i) => (i / 6) * 100;
      bridge('charts', liveOf('type'), $('#types').parentElement, { show: '.bar', grip: 1, hang: .82,
        off: () => { rails.forEach((e) => { e.style.visibility = ''; }); all.forEach((im) => { const on = im.dataset.t === shown; im.style.clipPath = ''; im.style.zIndex = on ? 1 : 0; im.style.visibility = on ? '' : 'hidden'; }); },
        draw(p, a, n, g) {
          wipe?.finish(); g.B.el.classList.add('bare'); const m = middle(n), t = ramp(p, .22, .5), low = { x: mix(a.x, m.x, t), y: Math.max(m.y, a.y + a.h), w: mix(a.w, m.w, t), h: mix(a.h, m.h, t) }; lay(g.B, n, box(low, n, ramp(p, .64, .96)));
          all.forEach((im, i) => { const on = im.dataset.t === shown, w = on ? ramp(p, .62, .9) : 0, down = ramp(p, .03 + COL[i] * .05, .34 + COL[i] * .05);
            rails[i].style.visibility = down > 0 && down < 1 ? 'visible' : ''; rails[i].style.transform = `translate(${n.w * i / 6}px,${n.h * down - 3}px)`;
            im.style.visibility = down > 0 || w > 0 ? '' : 'hidden'; im.style.zIndex = on ? 1 : 0; im.style.clipPath = `inset(0 ${mix(100 - col(i + 1), 0, w)}% ${(1 - down) * 100}% ${mix(col(i), 0, w)}%)`; });
        } }); }

    { const RULE = { candles: [.1553, .3754, .593, .3392, .4556, .573], renko: [.0872, .3447, .603, .2821, .4384, .5948], break: [.1429, .3696, .5963, .3829, .5174, .6509], kagi: [.1429, .3696, .5963, .3964, .5366, .6764] }; RULE.heikin = RULE.candles; RULE.area = [.1429, .3696, .5963, .3392, .4556, .573];
      const b = $('.wall .frame'), H = [0, 1, 2].map(() => make('hair', b)), V = [0, 1, 2].map(() => make('hair v', b));
      bridge('grids', $('#types').parentElement, b, { E: .9, words: [.28, .42], show: '.bar', old: '#charts .bar > *', off: (g) => { for (const e of [...H, ...V]) e.style.visibility = ''; count.textContent = g.p === 1 ? 16 : 1; }, draw(p, a, n, g) {
        const R = box(a, n, ramp(p, 0, .32)), r = RULE[shown], t = ramp(p, .16, .58), k = Math.max(1, (1100 / 688) / (g.A.w / g.A.h)), X = (x) => x * k - (k - 1) * g.A.at, glow = ramp(p, .01, .14) * (1 - ramp(p, .84, .97)), long = mix(.86, 1, t);
        lay(g.A, a, R); lay(g.B, n, R); g.B.el.classList.toggle('bare', p < .96); const h = [0, 1, 2].map((i) => mix(r[i], (i + 1) / 4, t)), v = [0, 1, 2].map((i) => mix(X(r[i + 3]), (i + 1) / 4, t));
        H.forEach((e, i) => { e.style.visibility = 'visible'; e.style.opacity = glow; e.style.transform = `translate(${n.w * (1 - long) / 2}px,${n.h * h[i]}px) scaleX(${long})`; });
        V.forEach((e, i) => { e.style.visibility = 'visible'; e.style.opacity = glow; e.style.transform = `translate(${n.w * v[i]}px,0) scaleY(${long})`; });
        const ys = [0, ...h, 1], xs = [0, ...v, 1]; let done = 0, d = '';
        for (let i = 0; i < 16; i++) { const c = i % 4, q = i >> 2, f = ramp(p, .34 + q * .05 + c * .035, .62 + q * .05 + c * .035); if (f > .5) done++; if (f) d += `M${xs[c] * n.w} ${ys[q] * n.h}h${(xs[c + 1] - xs[c]) * n.w * f + (f === 1 ? .6 : 0)}v${(ys[q + 1] - ys[q]) * n.h + .6}h${-(xs[c + 1] - xs[c]) * n.w * f - (f === 1 ? .6 : 0)}z`; }
        g.inner.style.clipPath = done === 16 && p > .9 ? '' : `path("M0 0${d}")`; count.textContent = Math.max(1, done); see(g.A.el, p < .9);
      } }); }

    { const b = F('cross'), H = [make('hair', b), make('hair', b)], V = [make('hair v', b), make('hair v', b)];
      const g = bridge('draw', $('.wall .frame'), b, { E: .8, show: '.between', old: '#grids .bar > *', off: () => { for (const e of [...H, ...V]) e.style.visibility = ''; }, draw(p, a, n, g) {
        const R = g.R = ride(p, a, n, .3, .62), w = 50 * ramp(p, .3, .74), L = ramp(p, .03, .3); lay(g.A, a, R); lay(g.B, n, R); g.B.el.classList.toggle('bare', w < 50); see(g.A.el, w < 50);
        const q = 50 - w, z = 50 + w; g.inner.style.clipPath = w >= 50 ? '' : `polygon(${q}% 0,${z}% 0,${z}% ${q}%,100% ${q}%,100% ${z}%,${z}% ${z}%,${z}% 100%,${q}% 100%,${q}% ${z}%,0 ${z}%,0 ${q}%,${q}% ${q}%)`;
        const fade = 1 - ramp(p, .6, .74); H.forEach((e, i) => { e.style.visibility = 'visible'; e.style.opacity = fade; e.style.transform = `translate(${n.w * (1 - L) / 2}px,${n.h * (i ? z : q) / 100}px) scaleX(${L})`; });
        V.forEach((e, i) => { e.style.visibility = 'visible'; e.style.opacity = fade; e.style.transform = `translate(${n.w * (i ? z : q) / 100}px,${n.h * (1 - L) / 2}px) scaleY(${L})`; });
      } });
      g.spot = () => { const R = g.R, k = 1 - ramp(g.p, .3, .7); return { x: R.x + R.w / 2 - 7 * k, y: R.y + R.h / 2 - 22 * k, w: 14 * k, h: 44 * k, up: 12 * k, dn: 12 * k }; }; }

    bridge('alert', $('#draw .still'), board, { show: '.head', old: '#draw .two:last-child .head', off: () => { [...svg.children].forEach((e) => { e.style.transform = ''; }); board.style.removeProperty('--line'); board.style.removeProperty('--tag'); }, draw(p, a, n, g) {
      if (!board._own) return; const own = [...board._own, { x: board._x, y: Y(Math.max(price, 170)), w: board._w, h: Math.max(4, Y(170) - Y(price)) }];
      own.forEach((o, i) => { const c = board._px[i], f = part(a, spotIn(g.A, [c[1] / 3850, c[3] / 2408, c[2] / 3850, c[4] / 2408], 3850 / 2408)), M = { x: vw * .08, y: 96, w: vw * .84, h: vh - 160 }, big = { x: M.x + o.x / n.w * M.w, y: M.y + o.y / n.h * M.h, w: o.w / n.w * M.w, h: o.h / n.h * M.h }, R = box(box(f, big, ramp(p, .02 + i * .012, .4 + i * .012)), { x: n.x + o.x, y: n.y + o.y, w: o.w, h: o.h }, ramp(p, .5 + i * .012, .8 + i * .012)), sx = R.w / o.w, sy = R.h / o.h;
        svg.children[i].style.transform = `translate(${R.x - n.x - o.x * sx}px,${R.y - n.y - o.y * sy}px) scale(${sx},${sy})`; });
      board.style.setProperty('--line', ramp(p, .7, .96)); board.style.setProperty('--tag', ramp(p, .66, .76));
    } });

    { const g = bridge('replay', $('#alert .two .frame'), $('.replay .frame'), { E: .55, stick: '.two', show: '.head', old: '#alert .two .head', draw(p, a, n, g) {
        const R = g.R = ride(p, a, n, .34, .66), e = ramp(p, .16, .7) * 180, deg = e < 90 ? Math.min(e, 86.5) : Math.max(e, 93.5); see(g.A.el, e < 90); see(g.B.el, e >= 90);
        if (e < 90) turn(g.A, a, R, -deg); else turn(g.B, n, R, 180 - deg);
      } });
      g.spot = () => { const R = g.R, h = R.h * .56 * ramp(g.p, .04, .3) * (1 - ramp(g.p, .62, .9)); return { x: R.x + R.w / 2 - 14, y: R.y + R.h / 2 - h / 2, w: 28, h, up: h * .34, dn: h * .34 }; }; }

    { const deck = make('deck', $('.pin', by.practice.el), 'div'), cards = [9, 21, 33].map((i) => { const c = make('frame card', deck, 'div'); c.innerHTML = `<div class="in"><img data-src="bars/${String(i).padStart(2, '0')}${lean() ? '-s' : '-m'}.webp" decoding="async" alt=""></div>`; return c; }), at = [-1, 1, 2];
      bridge('practice', $('.replay .frame'), liveOf('practice'), { E: 1, show: '.between', old: '#replay .head > *', deck, off: (g) => { cards.forEach((c) => { c.style.visibility = ''; }); g.A.pin.style.zIndex = ''; }, draw(p, a, n, g) {
        const w = Math.min(vw * .3, middle(n).w * .5), h = w * n.h / n.w, c = middle(n), cy = c.y + c.h / 2, pose = (k, x = k * .54) => ({ x: vw / 2 + x * w - w / 2, y: cy - h / 2 + k * k * w * .03, w, h });
        const e = ramp(p, .02, .46), f = ramp(p, .52, .98), end = box(pose(0), n, f), low = { x: a.x + a.w * .1, y: a.y + a.h * .1, w: a.w * .8, h: a.h * .8 }, tilt = e * (1 - f);
        const go = (it, m, k, x, from) => turn(it, m, box(box(from, pose(k, x), e), end, f), k * 5 * tilt, true);
        g.A.pin.style.zIndex = p < .5 ? 6 : ''; g.B.el.style.zIndex = 5; go(g.A, a, -2, -1.6, a); go(g.B, n, 0, 0, low); see(g.A.el, f < 1);
        cards.forEach((el, i) => { el.style.visibility = 'visible'; el.style.width = `${n.w}px`; el.style.zIndex = 4 - (at[i] === 2); go({ el }, { x: 0, y: 0, w: n.w, h: n.w * 2408 / 3850 }, at[i], undefined, low); });
      } }); }

    { const b = F('test'), pic = $('img', b), slats = [0, 1, 2, 3].map((i) => { const e = make('slat', b.closest('.pin'), 'div'), im = new Image(); im.alt = ''; im.style.top = `${-i * 100}%`; e.append(im); return e; }), ANS = [[23, 166], [195, 111], [312, 92], [411, 116]].map(([x, w]) => [x / 1000, .927, w / 1000, .046]); 
      bridge('test', $('#practice .two .frame'), b, { show: '.between', old: '#practice .two .head', ready: () => { for (const e of slats) { const im = e.firstChild; im.sizes = pic.sizes; im.srcset = pic.srcset; im.src = pic.src; im.decode().catch(() => {}); } }, off: (g) => { slats.forEach((e) => see(e, false)); slats.forEach((e) => { e.style.visibility = ''; }); g.A.el.style.opacity = ''; }, draw(p, a, n, g) {
        const R = ride(p, a, n, .4, .66), e = ramp(p, .16, .42), slit = 8 * e * (1 - ramp(p, .74, .84)), done = p >= .86; lay(g.B, n, R); see(g.B.el, done); g.A.el.style.opacity = 1 - ramp(p, .3, .45); see(g.A.el, p < .45);
        slats.forEach((el, i) => {
          el.style.visibility = done ? '' : 'visible'; if (done) return;
          const s = part(a, spotIn(g.A, ANS[i], 2650 / 2060)), o = box(s, part(R, [0, i / 4, 1, .2502]), e), w = o.w * ramp(p, .01 + i * .025, .1 + i * .025), h = n.h / 4, deg = 180 * ramp(p, .36 + i * .07, .58 + i * .07), back = deg > 90, d = back ? deg - 180 : deg, dark = Math.sin(deg * Math.PI / 180), q = 14 * e * (w / n.w), sx = w / n.w || .0001, sy = (o.h - slit) / h, c = `${q / sx}px`, v = `${q / sy}px`, u = i === 0, l = i === 3;
          el.style.width = `${n.w}px`; el.style.height = `${h}px`; el.style.transform = `translate(${o.x + w / 2}px,${o.y + o.h / 2}px) perspective(1600px) rotateX(${-d}deg) scale(${sx},${sy}) translate(-50%,-50%)`;
          el.style.borderRadius = `${u ? c : 0} ${u ? c : 0} ${l ? c : 0} ${l ? c : 0} / ${u ? v : 0} ${u ? v : 0} ${l ? v : 0} ${l ? v : 0}`; el.style.background = rgb(back ? CAP : tone([52, 199, 89], NIGHT, dark * .45)); el.firstChild.style.visibility = back ? 'inherit' : 'hidden'; el.firstChild.style.opacity = 1 - dark * .6;
        });
      } }); }

    { const b = F('screen'), runs = document.createElement('i'), G = [.0322, .5665, .1405, .2805]; runs.className = 'runs'; b.prepend(runs);
      runs.style.backgroundImage = 'none'; runs.style.backgroundSize = `${100 / G[2]}% ${100 / G[3]}%`; runs.style.backgroundPosition = `${G[0] / (1 - G[2]) * 100}% ${G[1] / (1 - G[3]) * 100}%`;
      bridge('screen', $('#test .pair .frame'), b, { show: '.head', ready: () => { runs.style.backgroundImage = ''; }, old: '#test .pair figcaption', off: () => { runs.style.visibility = ''; }, draw(p, a, n, g) {
        const R = ride(p, part(a, G), n, .4, .66); lay(g.B, n, R); g.B.el.classList.toggle('bare', p < .72); const cw = n.w / 11, ch = n.h / 11; runs.style.visibility = p < .72 ? 'visible' : '';
        g.inner.style.clipPath = p >= .72 ? '' : `path("M0 0${CELL.map((o, i) => { const t = ramp(p, .22 + o * .32, .36 + o * .32); if (!t) return ''; const w = cw * t + .6, h = ch * t + .6; return `M${(i % 11 + .5) * cw - w / 2} ${(Math.floor(i / 11) + .5) * ch - h / 2}h${w}v${h}h${-w}z`; }).join('')}")`;
      } }); }

    { const figs = [...strip.children].map(item); let saved = 0;
      bridge('research', F('screen'), strip, { E: .35, stick: '.two', words: [.42, .56], show: '.between', old: '#screen .head > *', off: (g) => { g.A.el.style.opacity = ''; figs.forEach((f) => { f.el.style.transform = ''; }); if (strip.classList.contains('loose')) { strip.classList.remove('loose'); strip.scrollLeft = saved; } }, draw(p, a, n, g) {
        if (!strip.classList.contains('loose')) { saved = strip.scrollLeft; strip.classList.add('loose'); }
        g.A.el.style.opacity = 1 - ramp(p, .3, .43); const e = ramp(p, .02, .6); let x = mix(a.x + a.w - 2, figs[0].x - saved, e), lift = 0;
        figs.forEach((it, i) => { const c = rect(it, yy), m = rect(it, g.y1), open = ramp(p, .02 + i * .03, .5 + i * .05), k = Math.max(.0001, Math.sin(open * Math.PI / 2)), w = it.w * k, sy = mix(Math.min(1, a.h / it.h), 1, e), sk = (1 - open) * 16 * (i % 2 ? -1 : 1), top = mix(Math.max(80, a.y) + 8, m.y, e);
          it.el.style.transform = `translate(${x - it.x}px,${top + lift - c.y}px) skewY(${sk}deg) scale(${k},${sy})`; lift += Math.tan(sk * Math.PI / 180) * w; x += w + 24 * open; });
      } }); }

    { const UP = [52, 199, 89], RED = [255, 69, 58], GREY = [142, 142, 147], heat = $('#heat'), panels = [...strip.children].map((f) => item($('.frame', f)));
      const BARS = [[1, 290, 993, 888, 28, UP, 'NVDA'], [1, 290, 909, 591, 28, UP, 'TSLA'], [1, 49, 762, 133, 80, UP, 'WMT'], [1, 290, 1077, 377, 28, GREY, 'AMZN'], [1, 290, 1161, 37, 26, RED, 'MSFT'], [1, 290, 1245, 37, 26, RED, 'META'], [0, 830, 906, 437, 20, UP, 'AAPL'], [0, 830, 837, 304, 19, UP, 'MA'], [0, 830, 978, 171, 18, UP, 'COST'], [0, 66, 27, 325, 66, UP, 'ABBV']];
      const TILE = { NVDA: [.4132, .2038, .2345, .203, [35, 76, 47]], TSLA: [.8233, .4076, .0821, .1741, [31, 48, 37]], WMT: [.8079, .6007, .0573, .1477, [32, 55, 39]], AMZN: [.8233, .2038, .1317, .203, [28, 30, 31]], MSFT: [.4132, .5998, .1183, .3548, [69, 35, 35]], META: [.6493, .4249, .1121, .1568, [48, 32, 32]], AAPL: [.4132, .4092, .2345, .1881, [29, 37, 33]], MA: [.7392, .6007, .0671, .0759, [30, 43, 35]], COST: [.8667, .6007, .0475, .09, [29, 38, 34]], ABBV: [.7645, .7954, .0408, .076, [30, 40, 34]] };
      const bits = BARS.map(() => make('bit', by.market.el.firstElementChild)), pads = BARS.map(([k, x, y, w, h], i) => { const e = make('pad', $('.in', panels[k].el)); Object.assign(e.style, { left: (x - 6) / 13.4 + '%', top: (y - 4) / 20.5 + '%', width: (w + 12) / 13.4 + '%', height: (h + 8) / 20.5 + '%', background: h > 40 ? '#111113' : '#1c1c1e' }); return e; });
      bridge('market', strip, heat, { E: .5, words: [.42, .58], show: '.between', old: '#research .between > *', off: (g) => { for (const e of [...bits, ...pads]) e.style.visibility = ''; g.A.el.style.opacity = ''; }, draw(p, a, n, g, y) {
        const kx = Math.max(1, (3872 / 2422) / (n.w / n.h)), at = g.B.at, X = (x) => clamp(x * kx - (kx - 1) * at); let d = ''; lay(g.B, n, n); g.B.el.classList.toggle('bare', p < .93); g.A.el.style.opacity = 1 - ramp(p, .16, .42);
        BARS.forEach(([k, x, yy, w, h, c, name], i) => {
          const P = rect(panels[k], y), f = part({ ...P, x: P.x - strip.scrollLeft }, [x / 1340, yy / 2050, w / 1340, h / 2050]), T = TILE[name], l = X(T[0]), q = part(n, [l, T[1], X(T[0] + T[2]) - l, T[3]]), s = .03 + i * .022, e = ramp(p, s, s + .4), o = box(f, q, e), gone = ramp(p, s + .4, s + .5), b = bits[i];
          pads[i].style.visibility = p >= s ? 'visible' : ''; if (e === 1) d += `M${q.x - n.x} ${q.y - n.y}h${q.w}v${q.h}h${-q.w}z`;
          b.style.visibility = gone < 1 ? 'visible' : ''; b.style.opacity = ramp(p, s - .025, s) * (1 - gone); b.style.width = `${o.w}px`; b.style.height = `${o.h}px`; b.style.transform = `translate(${o.x}px,${o.y}px)`; b.style.borderRadius = `${Math.min(o.h / 2, mix(h > 40 ? 6 : 14, 0, e))}px`; b.style.background = rgb(tone(c, T[4], ramp(e, .45, 1)));
        });
        const z = ramp(p, .52, .9), m = [X(.6845), .577], L = mix(m[0], 0, z) * n.w, U = mix(m[1], 0, z) * n.h; if (z) d += `M${L} ${U}H${mix(m[0], 1, z) * n.w}V${mix(m[1], 1, z) * n.h}H${L}z`;
        g.inner.style.clipPath = z === 1 ? '' : `path("M0 0${d}")`;
      } }); }

    { const pin = by.theme.el.firstElementChild, sky = document.createElement('i'), spill = document.createElement('i'), jamb = document.createElement('i'), figure = flip.parentElement; sky.className = 'sky'; spill.className = 'spill'; jamb.className = 'jamb'; for (const e of [sky, spill, jamb]) e.setAttribute('aria-hidden', 'true'); pin.prepend(spill, sky); figure.before(jamb);
      const g = bridge('theme', $('#heat'), figure, { E: .9, words: [.8, .94], show: '.between', old: '#market .between > *', off: (g) => { for (const e of [sky, spill, jamb, swing]) pop(e, false); g.A.el.style.opacity = ''; }, draw(p, a, n, g) {
        const d = frontal(), go = ramp(p, .46, .8), W = box(d, view(), go), deg = 108 * ramp(p, .27, .66), open = deg > 0, w = d.w * 1.7, h = w * n.h / n.w, R = box({ x: vw / 2 - w / 2, y: d.y + d.h / 2 - h / 2, w, h }, n, ramp(p, .42, .9)), t = W.w * .06 * (1 - go); g.W = W;
        lay(g.A, a, a); g.A.el.style.opacity = 1 - .62 * ramp(p, 0, .24); see(g.A.el, go < 1); hang(W, deg, open && go < 1);
        for (const e of [sky, spill, jamb]) pop(e, open); sky.style.background = rgb(sun > .5 ? DAY : NIGHT); sky.style.clipPath = hole(W);
        see(g.B.el, open); lay(g.B, n, R); g.B.el.classList.toggle('bare', p < .92); g.inner.style.clipPath = go === 1 ? '' : within(R, W, R.w / n.w);
        jamb.style.width = `${W.w}px`; jamb.style.height = `${W.h}px`; jamb.style.transform = `translate(${W.x}px,${W.y}px)`; jamb.style.borderWidth = `${t}px ${t}px 0 0`;
        const low = W.y + W.h, out = W.w * .55 * ramp(p, .27, .66); spill.style.opacity = ramp(p, .27, .5) * (1 - go) * (sun > .5 ? 1 : 0); spill.style.clipPath = `polygon(${W.x}px ${low}px,${W.x + W.w}px ${low}px,${W.x + W.w + out}px ${vh}px,${W.x - out * .3}px ${vh}px)`; spill.style.background = `linear-gradient(rgb(242 242 247/.34) ${low}px,rgb(242 242 247/0) ${vh}px)`;
      } });
      g.spot = () => { const d = frontal(), k = ramp(g.p, .06, .25), c = { x: vw / 2 - 7, y: d.y + d.h / 2 - 22, w: 14, h: 44 }, o = box(c, d, k), u = mix(14, d.h * .16, k) * (1 - ramp(g.p, .2, .27)); return g.p < .275 ? { ...o, up: u, dn: u } : { x: vw / 2, y: d.y + d.h / 2, w: 0, h: 0, up: 0, dn: 0 }; }; }

    { const keyAt = item($('.end .key')), kbdAt = item(kbd);
      const g = bridge('end', $('#theme .two .frame'), shutBox, { E: .3, stick: '.two', words: [.34, .48], tight: [.6, .74], show: '.head', old: '#theme .two .head, #theme > .pin > .frame', draw(p, a, n, g) {
        let to = rect(kbdAt, g.y1); const bare = !to.w; if (bare) { const q = rect(keyAt, g.y1); to = { x: q.x + q.w / 2 - 16, y: q.y + q.h / 2 - 16, w: 32, h: 32 }; }
        const z = small.matches ? 112 : 144, mid = { x: (vw - z) / 2, y: clamp(narrow.matches ? to.y + to.h + 32 : to.y + to.h / 2 - z / 2, 96, vh - z - 48), w: z, h: z }, e = ramp(p, 0, .36), K = box(view(), mid, e), base = sun > .5 ? DAY : tone(NIGHT, CAP, ramp(p, 0, .08)), rad = mix(40 * ramp(p, 0, .06), z * .18, e); g.K = K;
        const s = Math.min(K.w / vw, K.h / vh) * mix(1, Math.min(1, vh * .84 / a.h), ramp(p, 0, .08)), R = { x: K.x + (a.x + a.w / 2) / vw * K.w - a.w * s / 2, y: K.y + (a.y + a.h / 2) / vh * K.h - a.h * s / 2, w: a.w * s, h: a.h * s }; lay(g.A, a, R); see(g.A.el, p < .22); g.A.el.style.opacity = 1 - ramp(p, .1, .215);
        if (p < .22) { flood.style.visibility = 'visible'; flood.style.background = rgb(base); flood.style.clipPath = hole(K).replace(')', ` round ${rad}px)`); return; }
        const t = narrow.matches ? ramp(p, .52, .68) : ramp(p, .58, .84), c = narrow.matches ? { ...box(K, to, ramp(p, .48, .58)), y: mix(K.y, to.y, ramp(p, .55, .64)) } : box(K, to, t), press = ramp(p, .4, .46) - ramp(p, .5, .56), deep = c.h * .094 * ramp(p, .2, .36), body = tone(base, CAP, t), ink = sun > .5 ? tone(NIGHT, DAY, ramp(t, .47, .53)) : DAY;
        Object.assign(cap.style, { width: `${c.w}px`, height: `${c.h}px`, transform: `translate(${c.x}px,${c.y + deep * press}px)`, borderRadius: `${mix(rad, 4, t)}px`, background: rgb(body), color: rgb(ink), fontSize: `${c.h * .4375}px`, opacity: bare ? 1 - ramp(t, .6, 1) : 1, boxShadow: `0 ${deep * (1 - press)}px 0 ${rgb(tone(body, t > .5 ? DAY : [0, 0, 0], t > .5 ? .12 : .28))}, 0 24px 48px -16px rgb(0 0 0/.6)` });
        cap.firstChild.style.opacity = ramp(p, .22, .34);
      }, off: (g) => { g.A.el.style.opacity = ''; } });
      g.spot = () => { const o = endSpot(), k = ramp(g.p, .38, .46); return { x: o.x + o.w / 2 * (1 - k), y: o.y + o.h / 2 * (1 - k), w: o.w * k, h: o.h * k, up: o.up * k, dn: o.dn * k }; }; }
    scrubs.unshift(cross); if (location.search === '?peek') window.__rides = () => [...bridges.map((g) => [g.s.name, g.y0, g.y1])];
  } else { flipAt = item(flip); slotAt = item($('.slot', themeCmd)); }
  for (const s of scenes) if (s.name !== 'theme' && !s.gated) enter.observe(s.cmd && s.name !== 'hero' ? s.cmd : s.el);

  const links = $$('.nav .links a'), where = { charts: 0, grids: 0, draw: 0, alert: 0, replay: 1, practice: 1, test: 2, screen: 2, research: 3, market: 3 };
  scrubs.push(() => { const i = where[active.name]; links.forEach((a, n) => { if ((n === i) !== a.hasAttribute('aria-current')) a.toggleAttribute('aria-current', n === i); }); });

  $$('a[href*="/releases/latest"]').forEach((a) => { a.rel = 'noopener'; a.addEventListener('click', () => { act(a); }); });
  measure(); new ResizeObserver(() => requestAnimationFrame(() => { measure(); wake(); })).observe(document.body);
  if (opening && scrollY < 10) play(); else root.classList.remove('opening');
  const big = () => { for (const i of $$('#cam img')) if (!i.hasAttribute('src')) { if (i.dataset.srcset) { i.sizes = i.dataset.sizes; i.srcset = i.dataset.srcset; } i.src = i.dataset.src; i.decode().catch(() => {}); } };
  const rest = async () => { removeEventListener('scroll', rest); removeEventListener('pointermove', rest); big(); if (navigator.connection?.saveData) return; for (const i of $$('main img')) { if (i.complete || !i.hasAttribute('src')) continue; await new Promise((ok) => { i.addEventListener('load', ok, { once: true }); i.addEventListener('error', ok, { once: true }); i.loading = 'eager'; if (i.complete) ok(); }); } };
  if (!calm.matches) { addEventListener('scroll', rest, { passive: true }); addEventListener('pointermove', rest, { passive: true }); setTimeout(big, opening ? 700 : 0); }
  const inSight = () => $$('main img').filter((i) => { const r = i.getBoundingClientRect(); return i.currentSrc && r.width && r.top < vh + 40 && r.bottom > -40; });
  const up = () => requestAnimationFrame(() => requestAnimationFrame(() => root.classList.add('run')));
  if (root.classList.contains('back')) {
    const kept = window.tickrKept ?? {}, visible = () => { const l = $$('main img').filter((i) => { const r = i.getBoundingClientRect(); return i.hasAttribute('src') && r.width && r.top < vh && r.bottom > 0; }); for (const i of l) { i.decoding = 'sync'; i.loading = 'eager'; } return l; };
    (async () => {
      if (kept.y && kept.w === vw) {
        jump({ top: kept.y, behavior: 'instant' }); tick(performance.now()); flying = -1e6; tick(performance.now()); const pics = visible(); for (let i = 0; i < 24 && !pics.every((q) => q.complete); i++) await null;
        root.classList.add('run', 'swift'); frames(3, () => root.classList.remove('swift')); return;
      }
      const late = setTimeout(up, 900); await document.fonts.ready; await wait(60); measure(); wake(); await Promise.all(visible().map((i) => i.decode().catch(() => {}))); clearTimeout(late); up();
    })();
  } else up();
  wake();
  sync = () => { cancelAnimationFrame(frame); tick(performance.now()); };
  if (location.hash.length > 1 && !root.classList.contains('back')) { const g = bridges.find((g) => g.s.el.id === location.hash.slice(1)); if (g) setTimeout(() => scrollTo({ top: g.s.top + g.s.el.dataset.land * (g.s.el.offsetHeight - innerHeight), behavior: 'instant' }), 60); }
  let tabbed = false; addEventListener('keydown', (e) => { tabbed = e.key === 'Tab'; }, true); addEventListener('pointerdown', () => { tabbed = false; }, true);
  document.addEventListener('focusin', (e) => { if (!tabbed) return; const g = bridges.find((g) => g.s.el.contains(e.target) && g.s.el !== e.target); if (g && laidOut && scrollY < g.y1 - 4) scrollTo({ top: g.y1 + 1, behavior: 'instant' }); else return; const r = e.target.getBoundingClientRect(); if (r.bottom > vh - 24) scrollTo({ top: scrollY + r.top + r.height / 2 - vh / 2, behavior: 'instant' }); });
  document.fonts?.ready.then(() => { measure(); wake(); });
})();
