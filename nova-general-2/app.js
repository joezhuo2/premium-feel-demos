const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
const seg = (p, a, b) => { const t = Math.min(1, Math.max(0, (p - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const NIGHT = { fable: rgb('#ffd36b'), opus: rgb('#ff8a3c'), sonnet: rgb('#9cc4ff'), haiku: rgb('#eaf4ff'), gpt: rgb('#7fd8b4'), gemini: rgb('#b9a2ff') };
const DAY = { fable: rgb('#b67f00'), opus: rgb('#cf5a10'), sonnet: rgb('#3b74c9'), haiku: rgb('#7c8794'), gpt: rgb('#1d8a63'), gemini: rgb('#7655d6') };
const still = root.classList.contains('still');
const saveData = navigator.connection?.saveData || /2g|3g/.test(navigator.connection?.effectiveType || '');
const small = () => innerWidth <= 720 || saveData;

$$('[data-pic]').forEach((img) => {
  const n = img.dataset.pic, m = MEDIA.pics[n];
  img.width = m[0]; img.height = m[1]; img.decoding = 'async';
  img.loading = 'lazy';
  img.sizes = m[2] || '(max-width: 720px) 200vw, (max-width: 1600px) 90vw, 1920px';
  img.srcset = `media/${n}-s.webp ${m[3]}w, media/${n}.webp ${m[0]}w`;
  img.src = `media/${n}-s.webp`;
  img.addEventListener('error', () => img.closest('.win, .card')?.classList.add('nopic'), { once: true });
});

const icon = '<svg class="play" viewBox="0 0 16 16"><path d="M4 2.5v11l9-5.5z"/></svg><svg class="stop" viewBox="0 0 16 16"><path d="M4 3h3v10H4zM9 3h3v10H9z"/></svg>';
const films = $$('video[data-film]').map((video) => {
  const name = video.dataset.film, film = { name, video, box: video.closest('.win, .card, .prompt, .sky'), loaded: false, stopped: false, played: false };
  video.poster = still && video.hasAttribute('data-end') ? `media/${name}-end.webp` : `media/${name}${small() ? '-s' : ''}.webp`;
  film.load = () => { if (film.loaded) return; film.loaded = true; video.src = `media/${name}${small() ? '-s' : ''}.mp4`; video.preload = 'auto'; };
  film.play = () => { film.load(); film.stopped = false; video.play().catch(() => {}); };
  if (name !== 'hero' && name !== 'prompt') {
    const button = document.createElement('button');
    button.className = 'replay'; button.innerHTML = icon;
    const label = () => { const on = !video.paused && !video.ended; button.toggleAttribute('data-on', on); button.toggleAttribute('data-ended', video.ended); button.title = on ? 'Pause' : 'Play'; button.setAttribute('aria-label', on ? 'Pause the film' : 'Play the film'); };
    button.onclick = () => { if (video.paused || video.ended) film.play(); else { film.stopped = true; video.pause(); } };
    ['play', 'pause', 'ended'].forEach((e) => video.addEventListener(e, label)); label();
    film.box.append(button);
  }
  video.addEventListener('error', () => film.box.querySelector('.replay')?.remove());
  return film;
});
const film = (name) => films.find((f) => f.name === name);
new IntersectionObserver((list) => list.forEach((e) => e.isIntersecting && films.find((f) => f.video === e.target).load()), { rootMargin: '120% 0px' }).observe(films[0].video);
const loader = new IntersectionObserver((list) => list.forEach((e) => { if (e.isIntersecting) films.find((f) => f.video === e.target).load(); }), { rootMargin: '90% 0px' });
const early = new IntersectionObserver((list) => list.forEach((e) => { if (!e.isIntersecting) return; early.unobserve(e.target); e.target.loading = 'eager'; e.target.decode?.().catch(() => {}); }), { rootMargin: '260% 0px' });
$$('[data-pic]').forEach((img) => early.observe(img));
const player = new IntersectionObserver((list) => list.forEach((e) => {
  const f = films.find((x) => x.video === e.target);
  if (e.isIntersecting && !still) { if (!f.stopped && !f.video.ended && root.dataset.opening) f.play(); } else if (!f.video.paused) f.video.pause();
}), { threshold: .45 });
films.forEach((f) => { if (!still) loader.observe(f.video); player.observe(f.video); });

const spots = $('.spots');
MEDIA.spots.forEach((s, i) => {
  const b = document.createElement('button'), img = new Image();
  b.style.left = s.x * 100 + '%'; b.style.top = s.y * 100 + '%'; b.setAttribute('aria-label', s.title);
  img.alt = ''; img.width = s.w / 2; img.height = s.h / 2; img.loading = 'lazy'; img.src = `media/tip-${s.key}.webp`;
  const right = s.x > .8;
  img.style.cssText = `left:${s.x * 100}%;top:${s.y * 100}%;transform-origin:${right ? '100%' : '0'} ${s.y > .5 ? '100%' : '0'};margin-left:${right ? -s.w / 2 - 12 : 12}px;margin-top:${s.y > .5 ? -s.h / 2 - 12 : 12}px;`;
  const show = (on) => { $$('.spots img').forEach((o) => o.classList.toggle('on', on && o === img)); };
  b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && show(true));
  b.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && show(false));
  b.addEventListener('focus', () => b.matches(':focus-visible') && show(true)); b.addEventListener('blur', () => show(false));
  b.addEventListener('click', () => show(!img.classList.contains('on') || matchMedia('(hover: hover)').matches));
  spots.append(b); spots.append(img);
  s.show = show; s.img = img;
});
const spotFit = () => MEDIA.spots.forEach((s) => { const o = $('#orbit'), x = (innerWidth - o.offsetWidth) / 2 + s.x * o.offsetWidth; if (s.x <= .8) s.img.style.marginLeft = Math.min(12, innerWidth - 16 - s.w / 2 - x) + 'px'; });

let shift = 0, mouse = null;
const pins = $$('.pin').map((el) => ({ el, hold: $('.hold', el), p: 0, top: 0, h: 0 }));
const pin = Object.fromEntries(pins.map((p) => [p.el.id, p]));
let vw = 0, vh = 0, y = scrollY, boxes = new Map();
const measure = () => {
  vw = document.documentElement.clientWidth; vh = $('.hold').clientHeight || innerHeight;
  boxes.clear();
  for (const p of pins) { const r = p.el.getBoundingClientRect(); p.top = r.top + scrollY; p.h = r.height; }
};
const holdTop = (p, at = scrollY) => still ? p.top - at : clamp(at, p.top, p.top + p.h - vh) - at;
const box = (el) => {
  if (!boxes.has(el)) {
    const p = pins.find((x) => x.el.contains(el));
    let x = 0, t = 0, n = el; const stop = p ? p.hold : null;
    while (n && n !== stop) { x += n.offsetLeft; t += n.offsetTop; n = n.offsetParent; }
    const css = getComputedStyle(el).translate.split(' ').map((v, i) => v.endsWith('%') ? parseFloat(v) / 100 * (i ? el.offsetHeight : el.offsetWidth) : parseFloat(v) || 0);
    boxes.set(el, { p, x: x + (css[0] || 0), t: t + (css[1] || 0), w: el.offsetWidth, h: el.offsetHeight });
  }
  const b = boxes.get(el), top = b.p ? holdTop(b.p) + b.t : b.t - scrollY;
  return { x: b.x, y: top, w: b.w, h: b.h, r: b.x + b.w, b: top + b.h, cx: b.x + b.w / 2 };
};
const cubic = (a, b, c, d) => (t) => { const u = 1 - t, k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; return [0, 1].map((i) => k[0] * a[i] + k[1] * b[i] + k[2] * c[i] + k[3] * d[i]); };
const hang = (x0, y0, x1, y1, soft = .5) => cubic([x0, y0], [x0, y0 + (y1 - y0) * soft], [x1, y1 - (y1 - y0) * soft], [x1, y1]);
const words = (h2) => {
  if (!boxes.has('w' + h2.textContent)) { const range = document.createRange(); range.selectNodeContents(h2); const all = [...range.getClientRects()], w = Math.max(...all.map((q) => q.right)) - Math.min(...all.map((q) => q.left)), left = Math.min(...all.map((q) => q.left)); boxes.set('w' + h2.textContent, { l: left, w }); }
  const b = box(h2), m = boxes.get('w' + h2.textContent); return { l: m.l, r: m.l + m.w, y: b.y, b: b.b };
};
const past = (x0, y0, X, top, foot, x1, y1, cx = x1, cy = null, late = 0) => {
  const t0 = Math.max(top, y0 + 40), t1 = Math.max(foot, t0 + 1), up = cubic([x0, y0], [x0, mix(y0, t0, late ? .85 : .6)], [X, mix(y0, t0, late ? .55 : .3)], [X, t0]), end = cubic([X, t1], [X, mix(t1, y1, .75)], [cx, cy ?? mix(t1, y1, .3)], [x1, y1]);
  const l0 = Math.hypot(X - x0, t0 - y0), l1 = t1 - t0, l2 = Math.hypot(x1 - X, y1 - t1), all = l0 + l1 + l2, a = l0 / all, b = (l0 + l1) / all;
  return (t) => t < a ? up(t / a) : t < b ? [X, mix(t0, t1, (t - a) / (b - a))] : end((t - b) / (1 - b));
};
const beside = (head, side, card) => side < 0 ? Math.max(small() ? 7 : 16, Math.min(head.l - 56, card ? card.x - 40 : 1e5)) : Math.min(vw - (small() ? 7 : 16), Math.max(head.r + 56, card ? card.r + 40 : 0));
const around = (x0, y0, card, head, side = -1, late = 0) => {
  const X = beside(head, side, card), x1 = side < 0 ? card.x + 13 : card.r - 40;
  return past(x0, y0, X, head.y - 12, head.b + 4, x1, card.y + (side < 0 ? 8 : 0), mix(X, x1, .5), mix(head.b, card.y, side < 0 ? .7 : .3), late);
};
const away = (bl, rm) => {
  const head = words($('#away h2')), X = beside(head, -1, rm), y0 = bl.y + bl.h * .5, t0 = head.y - 12, t1 = head.b + 4, x1 = rm.x + 13, y1 = rm.y + 8;
  const up = cubic([bl.x, y0], [mix(bl.x, X, small() ? 1 : .8), y0], [X, mix(y0, t0, .3)], [X, t0]), end = cubic([X, t1], [X, mix(t1, y1, .55)], [mix(X, x1, .5), y1 - 24], [x1, y1]);
  const l0 = Math.hypot(X - bl.x, t0 - y0), l1 = t1 - t0, l2 = Math.hypot(x1 - X, y1 - t1), all = l0 + l1 + l2, a = l0 / all, b = (l0 + l1) / all;
  return (t) => t < a ? up(t / a) : t < b ? [X, mix(t0, t1, (t - a) / (b - a))] : end((t - b) / (1 - b));
};
const reach = (from, to, line = .74) => still ? 1 : clamp((vh * line + shift - from) / (to - from));

const roll = (el, value) => { const s = String(value); if (el.textContent !== s) el.textContent = s; };
const place = (el, x, yy, o, more = '') => { el.style.transform = `translate3d(${x.toFixed(1)}px,${yy.toFixed(1)}px,0) ${more}`; el.style.opacity = o.toFixed(3); };

const pulses = [];
const sendPulse = (key, ms = 1100) => pulses.push({ key, at: performance.now(), ms });
const running = (key, now) => pulses.filter((p) => p.key === key).map((p) => { const t = (now - p.at) / p.ms; return t < 1 ? t : 2; });

const heroSize = () => {
  const w = $('#orbit').offsetWidth, h = $('#orbit').offsetHeight, intro = $('.intro').offsetHeight;
  const gap = small() ? 32 : 40, top = intro + gap, big = clamp((vh * (small() ? .86 : .955) - top) / MEDIA.root[1] * (3840 / 3840), w, Math.max(w, small() ? vh * 1.5 : 1920));
  return { w, h, s: big / w, top, big };
};
let hs, orbit = $('#orbit'), introEl = $('.intro'), shown = false;
const story = [
  { name: 'Fable 5.2', c: 'fable' }, { name: 'Opus 5.5', c: 'opus' }, { name: 'Sonnet 5.5', c: 'sonnet' }, { name: 'Haiku 5.5', c: 'haiku' }, { name: 'GPT-6.2 Astra', c: 'gpt' }, { name: 'Gemini 3.8 Flash', c: 'gemini' },
];
$('.tips').innerHTML = story.map((s) => `<li>${s.name}</li>`).join('');
const calls = ['Grep retry_after', 'Read src/limits.rs', 'Edit limits.rs', 'Bash cargo test limits', 'Edit middleware.rs'];
let call = 0, nextPulse = 0, said = null, hopeAt = 0;
const tips = $$('.tips li'), steps = $$('[data-step]'), branchEls = $$('.branches li'), readout = $('.reading'), callEl = $('.call');
const cards = { chat: $('#chatcard'), threads: $('#threadcard'), ask: $('#askcard'), vault: $('.sky'), console: $('#console'), preview: $('#previewwin'), merge: $('#mergewin'), hand: $('#handcard'), bill: $('#bill'), remote: $('#remote'), phone: $('.phone'), shots: $('#shots'), last: $('#last'), prompt: $('#prompt') };
const touch = $('.touch'); touch.onclick = () => { callEl.dataset.n = calls[call++ % calls.length]; callEl.textContent = callEl.dataset.n; callAt = performance.now(); sendPulse('main'); wake(); };
let callAt = -1e9, agent = 'gpt', agentAt = -1e9;

const scenes = (now, dt) => {
  const night = [], day = [], add = (s) => (s.day ? day : night).push(s);
  const gold = (o) => add({ color: NIGHT.fable, key: 'main', seed: 1.3, pulses: running('main', now), ...o });
  const vis = (el, room = 200) => { const b = box(el); return b.b > -room && b.y < vh + room; };

  const h = pin.top;
  if (y < h.top + h.h + 100) {
    const t = still ? 1 : seg(h.p, .1, .86), s = mix(hs.s, 1, t), yy = mix(hs.top + hs.h * hs.s / 2 - vh / 2, still ? 0 : 20, t);
    orbit.style.transform = `translate3d(0,${yy.toFixed(1)}px,0) scale(${s.toFixed(4)})`;
    const o = still ? 1 : 1 - seg(h.p, .06, .3);
    introEl.style.opacity = o; introEl.style.transform = `translate3d(0,${(-90 * (1 - o)).toFixed(1)}px,0)`; introEl.style.visibility = o < .01 ? 'hidden' : '';
    orbit.style.setProperty('--edge', seg(t, .45, .95).toFixed(3)); spots.toggleAttribute('inert', t < .7);
    if (t > .97 && !shown && !still && root.dataset.opening === 'done') { shown = true; MEDIA.spots[0].show(true); setTimeout(() => MEDIA.spots[0].show(false), 2600); }
    if (opened.on) {
      const e = opened, X = vw / 2 + (MEDIA.root[0] - .5) * hs.w * s, Y = vh / 2 + yy + (MEDIA.root[1] * 3840 / 2398 - .5) * hs.h * s, TX = vw / 2 + (MEDIA.tip[0] - .5) * hs.w * s, TY = vh / 2 + yy + (MEDIA.tip[1] * 3840 / 2398 - .5) * hs.h * s;
      const g = mix(.16, 1, 1 - (1 - clamp((e.t - .22) / .62)) ** 3), fade = 1 - seg(e.t, 1.35, 1.75);
      gold({ key: 'open', path: cubic([X, Y], [X + (TX - X) * .1, mix(Y, TY, .4)], [TX - (TX - X) * .25, mix(Y, TY, .7)], [TX, TY]), grow: g, spread: 9 * s, width: 1.3 * s, light: fade * 1.2, bend: 0, pulses: [clamp((e.t - .5) / .8) || 2] });
    }
  }

  const pr = box(cards.prompt), an = pin.agents, anTop = holdTop(an);
  if (vis(cards.prompt, vh) || (anTop < vh && anTop > -vh * 1.6)) {
    const p = still ? 1 : an.p, X = small() ? vw * mix(.5, .85, still ? 1 : seg(an.p, .28, .42)) : vw * .7, inside = anTop <= 0 || still;
    const from = pr.b + 8, foot = anTop + vh * (small() ? .74 : .8);
    const s2 = seg(p, .36, .5), full = mix(anTop + vh * (small() ? .4 : .44), foot, still ? 1 : seg(p, .4, .7));
    if (!still && p < .001 && !inside) {
      const end = anTop + vh * (small() ? .4 : .44), g = reach(from, end, .8);
      gold({ path: hang(pr.cx, from, X, end, .5), grow: g, spread: 16, width: 1.7, light: seg(g, 0, .1) });
    } else if (anTop > -vh - 20) {
      const rootY = Math.min(from, anTop - vh * .3), leave = still ? 1 : 1;
      const res = { key: 'main', path: hang(mix(pr.cx, X, .6), anTop - vh * .32, X, full, .55), grow: 1, spread: small() ? 24 : 46, width: small() ? 2 : 2.8, light: 1.25 };
      gold(res);
      const fan = still ? 0 : (p > 0 ? .5 : 0) * seg(p, 0, .03) + .5 * seg(p, .02, .12) - seg(p, .28, .38);
      story.forEach((m, i) => {
        const side = [0, -2, -1, 1, 2, 3][i], gap = small() ? vw * .15 : Math.min(vw * .075, 128), tx = X + side * gap - (small() ? gap * .5 : gap * .5), ty = anTop + vh * ((small() ? .4 : .44) + [0, .06, .2, .24, .12, .02][i] * (small() ? .8 : 1.1));
        if (i && fan > .01) add({ key: 'm' + i, color: NIGHT[m.c], seed: i * 1.7, path: hang(mix(pr.cx, X, .6), anTop - vh * .32, tx, ty, .55), grow: mix(.4, 1, seg(p, 0, .12)), spread: small() ? 14 : 26, width: 2, light: fan * 1.15 });
        place(tips[i], i ? Math.min(tx + 12, vw - 128) : X - 14, i ? ty + (small() ? 8 : -4) : full - 8, seg(p, .08, .13) * (1 - seg(p, .28, .34)), i ? '' : 'translateX(-100%)');
      });
      const o2 = still ? 1 : seg(p, .44, .52) * (1 - seg(p, .68, .74)), o3 = still ? 0 : clamp(1 - (now - callAt - 900) / 300) * (now - callAt < 1200 ? 1 : 0) * seg(p, .66, .72);
      roll($('.roll', readout), Math.round(422 * (still ? 1 : seg(p, .4, .7))));
      place(readout, small() ? X - 26 : X + 24, full - 38, o2, small() ? 'translateX(-100%)' : '');
      place(callEl, small() ? X - 26 : X + 24, full - (small() ? 60 : 12), o3, small() ? 'translateX(-100%)' : '');
      touch.style.pointerEvents = p > .66 && p < .99 ? '' : 'none'; touch.tabIndex = p > .66 && p < .99 ? 0 : -1;
      if (!still && p > .7 && p < .99 && anTop > -vh * .4 && now > nextPulse) { nextPulse = now + 1700; callEl.textContent = calls[call++ % calls.length]; callAt = now; sendPulse('main'); }
    }
    steps.forEach((el, i) => { const a = [0, .37, .67][i], b = [.33, .63, 2][i], o = still ? 1 : (i ? seg(p, a, a + .05) : 1) * (1 - seg(p, b, b + .04)); el.style.opacity = o; el.style.transform = `translate3d(0,${((1 - o) * (p < a + .06 ? 24 : -24)).toFixed(1)}px,0)`; });
  }

  const chat = box(cards.chat);
  if (anTop < 0 && chat.b > -200 || still) {
    const from = anTop + vh * (small() ? .74 : .8), X = small() ? vw * .85 : vw * .7;
    if (anTop < 0) gold({ key: 'main2', path: around(X, from, chat, words($('#work h2')), -1, small()), grow: reach(from, chat.y, .8), spread: 24, width: 1.9, docked: 1 });
  }
  const fk = pin.threads, fkTop = holdTop(fk);
  if (chat.b < vh + 300 && fkTop > -vh) {
    const p = still ? 1 : fk.p, from = chat.b, FX = small() ? vw * .5 : box(cards.threads).x + box(cards.threads).w * .42, FY = fkTop + vh * (small() ? .36 : .15);
    gold({ key: 'main3', path: small() ? past(chat.cx, from, beside(words($('#threads h2')), 1), box($('#threads h2')).y, box($('#threads h2')).b, FX, FY) : hang(chat.cx, from, FX, FY, .5), grow: reach(from, FY, .8), spread: 18, width: 1.8, docked: 1 });
    const tc = box(cards.threads), rise = still ? 1 : seg(p, .42, .8);
    cards.threads.style.transform = `translate3d(0,${((1 - rise) * vh * .62).toFixed(1)}px,0)`;
    const subs = ['haiku', 'sonnet', 'haiku', 'haiku', 'sonnet'];
    subs.forEach((c, i) => {
      const g = still ? 1 : seg(p, .04 + i * .05, .26 + i * .05), n = i / 4, tx = small() ? vw * (.12 + .76 * n) : mix(tc.x + 30, tc.r - 40, n), ty = mix(FY + vh * ((small() ? .18 : .24) + .05 * (i % 2)), tc.y, rise);
      add({ key: 'b' + i, color: NIGHT[c], seed: i * 2.1 + .4, path: hang(FX, FY - 4, tx, ty, .5), grow: g, spread: 9, width: 1.4, light: g, alert: i === 2 ? .5 * g * (1 - rise) : 0, docked: rise > .98 ? 1 : 0, pulses: running('b' + i, now) });
      const lo = still || small() ? 0 : seg(g, .8, 1) * (1 - seg(p, .36, .46));
      place(branchEls[i], tx + 10, ty - 10 + (i % 2) * 6, lo);
    });
  }
  const ask = box(cards.ask);
  if (fkTop < 0 && ask.b > -300) {
    const tc = box(cards.threads), X = tc.x + tc.w * .3, from = tc.b, wait = said ? 0 : 1;
    if (from < vh + 50) add({ key: 'perm', color: NIGHT.opus, seed: 4, path: around(X, from, ask, words($('#allow h2'))), grow: reach(from, ask.y, .8), spread: 14, width: 1.7, docked: 1, still: wait, alert: wait * (still ? .6 : .62 + .18 * Math.sin(now / 420)) * (reach(from, ask.y, .8) > .98 ? 1 : 0), pulses: running('perm', now) });
  }
  const va = box(cards.vault);
  if (ask.b < vh + 100 && va.y > -vh) {
    const vaHead = words($('#vault h2')), g = reach(ask.b, va.y + va.h * .47, .62), go = said === 'allow' ? clamp((now - hopeAt - 500) / 900) : said ? 0 : 1;
    add({ key: 'after', color: NIGHT.opus, seed: 4, path: past(ask.r - 48, ask.b, beside(vaHead, 1), vaHead.y - 12, vaHead.b + 4, va.cx, va.y + va.h * .47), grow: g * (still ? 1 : go), spread: 14, width: 1.7, light: 1 - seg(vh * .5 - va.y - va.h * .3, 0, vh * .35), pulses: running('after', now) });
  }

  const d = pin.layouts, dTop = holdTop(d);
  let dawn = y >= d.top + d.h - vh ? 1 : 0;
  if (dTop < vh && dTop > -vh) {
    const p = still ? 1 : d.p, c = box(cards.console), fall = still ? 1 : clamp(p / .2), cross = seg(p, .17, .42), up = seg(p, .4, .84);
    const line = mix(vh * .72, -4, up), X0 = vw * .5;
    dawn = still ? 1 : up > 0 || cross > .98 ? 1 : 0;
    horizon = still ? (scrollY + vh * .4 > d.top ? 0 : vh) : p > .4 ? line : vh + 2;
    const rest = c.y - dTop, cy = still ? 0 : p > .4 ? Math.max(0, line - rest) : vh;
    cards.console.style.transform = `translate3d(0,${cy.toFixed(1)}px,0)`;
    const h2 = $('h2', d.el); h2.style.opacity = still ? 1 : seg(p, .8, .92); h2.style.transform = `translate3d(0,${((1 - seg(p, .8, .92)) * 24 * !still).toFixed(1)}px,0)`;
    if (!still) {
      const sy = dTop + mix(vh * .46, vh * .72, fall ** 1.6);
      if (cross < .5) add({ key: 'star', color: NIGHT.fable, seed: 2, path: (t) => [X0 + Math.sin(t * 5 + 1) * 10 * (1 - t) * (1 - fall), sy - vh * mix(.55, .4, fall) * (1 - cross) * (1 - t)], grow: 1, spread: mix(11, 4, fall), width: 1.8, light: 1 - cross * 2, alert: .8, docked: 1, bend: 0 });
      if (cross > 0) {
        const half = vw * .56 * cross, Y = dTop + line;
        const near = seg(up, .3, .8), L = mix(X0 - half, c.x + 16, near), R = mix(X0 + half, c.r - 2, near), Y2 = Math.max(Y, c.y);
        for (const side of [0, 1]) add({ key: 'hz' + side, color: up > .1 ? DAY.fable : NIGHT.fable, day: up > .1 ? 1 : 0, seed: 1.3 + side, path: (t) => [mix(X0, side ? R : L, t), Y2], grow: 1, spread: mix(5, 2, up), width: 2, light: 1.2 - seg(up, .3, .9) * .2, bend: 0, docked: 1 });
      }
    }
  } else horizon = y > d.top ? -4 : vh + 2;

  const daily = (o) => add({ color: DAY.fable, day: 1, key: 'day', seed: 1.3, spread: 14, width: 1.7, docked: 1, ...o });
  const con = box(cards.console), pv = box(cards.preview), mg = box(cards.merge), hd = box(cards.hand), bl = box(cards.bill), rm = box(cards.remote), ph = box(cards.phone), sh = box(cards.shots), ls = box(cards.last);
  const lit = still ? 1 : seg(d.p, .82, .96);
  if (pv.y > -80 && con.b < vh + 80 && lit) daily({ key: 'd1', light: lit, path: around(con.r - 90, con.b, pv, words($('#preview h2')), 1), grow: reach(con.b, pv.y, .82) });
  if (mg.y > -80 && pv.b < vh + 80) daily({ key: 'd2', path: past(pv.x + 90, pv.b, beside(words($('#merge h2')), -1, mg), box($('#merge h2')).y - 12, box($('#merge .tabs')).b, mg.x + 13, mg.y + 8), grow: reach(pv.b, mg.y, .82) });
  if (hd.b > -100 && mg.b < vh + 100) {
    daily({ key: 'd3', path: vw <= 900 ? past(mg.cx, mg.b, vw - 12, box($('#hand h2')).y, box($('#hand .picks')).b, hd.r - 90, hd.y) : hang(mg.r - 140, mg.b, hd.cx, hd.y, .5), grow: reach(mg.b, hd.y, .82) });
  }
  if (bl.y > -100 && hd.b < vh + 100) {
    const bh = words($('#cost h2')), t = still ? 1 : clamp((now - agentAt) / 900), e = 1 - (1 - t) ** 3;
    add({ key: 'new' + agent, day: 1, color: DAY[agent], seed: 3, spread: 14, width: 1.7, docked: 1, path: past(hd.cx, hd.b, beside(bh, 1), bh.y - 12, bh.b + 4, bl.r - 2, bl.y + bl.h * .42, bl.r + 60, bl.y + bl.h * .42), grow: reach(hd.b, bl.y + bl.h * .5, .82) * e });
  }
  if (rm.y > -200 && bl.b < vh + 100) daily({ key: 'd5', path: away(bl, rm), grow: reach(bl.y + bl.h * .5, rm.y, .82) });
  if (vis($('.pair'))) {
    const a = small() ? [rm.cx, rm.b] : [rm.r, rm.y + rm.h * .5], b = small() ? [ph.cx, ph.y] : [ph.x, ph.y + ph.h * .5];
    const g = still ? 1 : clamp((now - (awayAt || now)) / 900), e = 1 - (1 - g) ** 3;
    daily({ key: 'd6', path: small() ? hang(a[0], a[1], b[0], b[1]) : cubic(a, [mix(a[0], b[0], .5), a[1] + 40], [mix(a[0], b[0], .5), b[1] - 40], b), grow: e, pulses: running('away', now) });
  }
  if (ph.b < vh + 100 && sh.y > -200) daily({ key: 'd7', path: vw <= 900 ? past(ph.cx, ph.b, vw - 8, box($('#more h2')).y, box($('.list')).b, sh.r - 72, sh.y) : hang(ph.cx, ph.b, sh.r - 72, sh.y, .5), grow: reach(ph.b, sh.y, .82) });
  const en = pin.end;
  if (sh.b < vh + 100 && ls.y > -vh) {
    const g = reach(sh.b, ls.y, .82);
    daily({ key: 'd8', path: cubic([sh.x + sh.w * .4, sh.b], [sh.x + sh.w * .4, sh.b + 120], [ls.x - Math.min(90, vw * .06), ls.y - 90], [ls.x + 13, ls.y + 8]), grow: g });
    const m = still ? 1 : seg(en.p, .02, .7), L = ls.x + 26, X = mix(L, ls.r - 2, m);
    if (m > .001) daily({ key: 'measure', path: (t) => [mix(L, X, t), ls.y - 1], spread: 3, width: 2.4, light: 1.1, bend: 0, docked: 1, pulses: running('measure', now) });
  }
  return { night, day, dawn };
};

let horizon = 1e5, wasDay = null, awayAt = 0;
const paper = $('.paper'), bar = $('#bar'), sheet = $('#sheet');
const opened = { on: false, t: 0 };
let job = 0, last = 0, active = 0, odd = 0;
const wake = () => { active = performance.now(); if (!job && !document.hidden) { last = performance.now(); job = requestAnimationFrame(tick); } };
const tick = (now) => {
  job = document.hidden ? 0 : requestAnimationFrame(tick);
  const idle = now - active > 1200 && !opened.on && !pulses.length;
  if (idle && (odd ^= 1)) return;
  const dt = Math.min(.05, Math.max(0, now - last) / 1000); last = now;
  const before = y; y += (scrollY - y) * (1 - Math.exp(-dt * 12)); if (Math.abs(scrollY - y) < .3) y = scrollY; if (y !== before) active = now;
  for (const p of pins) p.p = clamp((y - p.top) / Math.max(1, p.h - vh));
  while (pulses.length && now - pulses[0].at > pulses[0].ms + 60) pulses.shift();
  if (opened.on) { opened.t += dt * opened.rate; if (opened.t > 2) opened.on = false; }
  const s = scenes(now, dt);
  paper.style.transform = `translate3d(0,${horizon.toFixed(1)}px,0)`;
  Strands.begin();
  for (const list of [s.night, s.day]) { list.forEach((one) => Strands.draw(one, now / 1000, dt, mouse)); if (Strands.flush) Strands.flush(list === s.day); }
  const day = horizon < 46;
  if (day !== wasDay) { wasDay = day; bar.classList.toggle('day', day); sheet.classList.toggle('day', day); root.toggleAttribute('data-day', day); $('meta[name=theme-color]').content = day ? '#f0eee6' : '#000000'; }
  if (!s.night.length && !s.day.length && idle) { cancelAnimationFrame(job); job = 0; }
};

const stars = () => {
  const c = $('#stars'), r = Math.min(2, devicePixelRatio), w = innerWidth, h = innerHeight, g = c.getContext('2d');
  c.width = w * r; c.height = h * r; g.scale(r, r);
  let n = 7; const rnd = () => (n = n * 16807 % 2147483647) / 2147483647;
  for (let i = 0; i < w * h / 11000; i++) { const a = rnd() ** 3; g.fillStyle = `rgb(255 255 255/${.16 + a * .6})`; g.beginPath(); g.arc(rnd() * w, rnd() * h, .5 + a * .7, 0, 7); g.fill(); }
};
const fit = () => { askSize(); measure(); spotFit(); hs = heroSize(); Strands.resize(); stars(); const X = hs.w * MEDIA.root[0] / hs.w * 100; orbit.style.setProperty('--ll', X + '%'); orbit.style.setProperty('--rr', 100 - X + '%'); wake(); };

const sections = [['agents', 'agents'], ['work', 'work'], ['threads', 'work'], ['allow', 'work'], ['vault', 'work'], ['layouts', 'layouts'], ['preview', 'layouts'], ['merge', 'layouts'], ['hand', 'layouts'], ['cost', 'cost'], ['away', 'cost'], ['more', 'more'], ['end', '']];
let lastY = scrollY;
const menuState = () => {
  const mid = scrollY + innerHeight * .4; let on = '';
  for (const [id, link] of sections) if (document.getElementById(id).getBoundingClientRect().top + scrollY <= mid) on = link;
  $$('.links a').forEach((a) => { const is = a.hash === '#' + on; if (is !== a.hasAttribute('aria-current')) a.toggleAttribute('aria-current', is); });
  const top = pin.top, end = pin.end;
  bar.classList.toggle('get', scrollY > innerHeight * .5 && scrollY < end.top + end.h - innerHeight * 1.2);
  const down = scrollY > lastY + 2, up = scrollY < lastY - 2;
  if ((down && scrollY > top.top + innerHeight * .5) && !sheet.classList.contains('on')) bar.classList.add('away'); else if (up || scrollY < 40) bar.classList.remove('away');
  lastY = scrollY;
};
addEventListener('scroll', () => { wake(); menuState(); }, { passive: true });
addEventListener('pointermove', (e) => { mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : mouse; wake(); }, { passive: true });
document.addEventListener('pointerleave', () => { mouse = null; wake(); });
document.addEventListener('visibilitychange', wake);
addEventListener('focusin', (e) => { if (bar.contains(e.target)) bar.classList.remove('away'); });
let resizing; addEventListener('resize', () => { cancelAnimationFrame(resizing); resizing = requestAnimationFrame(fit); });

const menu = $('.menu');
const setMenu = (on) => { menu.setAttribute('aria-expanded', on); sheet.classList.toggle('on', on); sheet.inert = !on; };
menu.onclick = () => setMenu(menu.getAttribute('aria-expanded') !== 'true');
sheet.addEventListener('click', (e) => e.target.closest('a') && setMenu(false));
addEventListener('keydown', (e) => { if (e.key === 'Escape') { setMenu(false); if (promptOn) setPrompt(false); } });
document.addEventListener('pointerdown', (e) => { if (sheet.classList.contains('on') && !sheet.contains(e.target) && !bar.contains(e.target)) setMenu(false); });

$$('[data-get]').forEach((a) => a.addEventListener('click', () => { if (a.classList.contains('bar-get')) { a.dataset.state = 'done'; setTimeout(() => { a.dataset.state = 'rest'; }, 1800); } else act(a); }));

const keys = $('#keys'), prompt = $('#prompt');
let promptOn = true;
const setPrompt = (on) => {
  promptOn = on; prompt.classList.toggle('on', on); keys.setAttribute('aria-pressed', on);
  const v = film('prompt').video;
  if (on) { try { v.currentTime = 0; } catch {} film('prompt').play(); } else v.pause();
};
keys.onclick = () => { keys.classList.add('down'); setTimeout(() => { keys.classList.remove('down'); setPrompt(!promptOn); }, 190); };

const swapTo = (wrap, name, go = 1) => {
  const now = $('img.on', wrap), next = $(`img[data-pic="${name}"]`, wrap);
  if (!next || now === next) return;
  wrap.style.setProperty('--go', go); next.loading = 'eager';
  $$('img', wrap).forEach((i) => i.classList.remove('was'));
  next.offsetWidth; now?.classList.remove('on'); now?.classList.add('was'); next.classList.add('on');
};
const arrows = (list, choose) => list.addEventListener('keydown', (e) => {
  const all = $$('button', list), i = all.indexOf(document.activeElement), step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (i < 0 || !step) return; e.preventDefault();
  const to = all[(i + step + all.length) % all.length]; to.focus(); choose(to);
});
const choice = (list, attr, change) => {
  const all = $$('button', list); let at = Math.max(0, all.findIndex((b) => b.getAttribute(attr) === 'true'));
  const roving = () => all.forEach((b, i) => { b.tabIndex = i === at ? 0 : -1; });
  const choose = (b) => { const to = all.indexOf(b); if (to === at) return; const go = Math.sign(to - at); all[at].setAttribute(attr, false); b.setAttribute(attr, true); at = to; roving(); change(b, go); };
  list.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) choose(b); });
  arrows(list, choose); roving(); slideMark(list, $('i', list));
};
choice($('#merge .tabs'), 'aria-selected', (b, go) => swapTo(cards.merge, b.dataset.to, go));

const count = (el, to, digits = 0) => { const from = parseFloat(el.textContent) || 0; if (calm.matches) { el.textContent = to.toFixed(digits); return; } const f = follow((v) => { el.textContent = mix(from, to, v).toFixed(digits); }, { start: 0, speed: 9 }); f.to(1); };
const bill = $('#bill'), keep = $('.keep', bill), off = $('.off', bill), COST = { none: [0, 97.3], eco: [33, 98.1], feather: [57, 96.3] };
let cutNow = 0;
const cutBill = (cut, away) => {
  const c = 1.3 * (1 - cut) - .2885, l = c / 1.3 * 100, r = (c + .577) / 1.3 * 100;
  keep.style.setProperty('--shape', cut < .001 ? 'none' : `polygon(0 0,100% 0,100% ${r}%,0 ${l}%)`);
  off.style.setProperty('--shape', `polygon(0 ${l}%,100% ${r}%,100% 100%,0 100%)`);
  off.style.transform = `translate(${(-14 * away).toFixed(2)}%,${(9 * away).toFixed(2)}%) rotate(${(-3 * away).toFixed(2)}deg)`; off.style.opacity = cut < .001 ? 0 : 1 - .3 * away;
};
let slide = null;
const setMode = (mode, instant) => {
  const to = COST[mode][0] / 100, from = cutNow;
  cutNow = to; slide?.to(0, true);
  const f = follow((v) => { const shut = from ? seg(v, 0, .35) : 1, open = seg(v, .45, 1); if (v < .4) cutBill(from, from ? 1 - shut : 0); else cutBill(to, to ? open : 0); }, { start: 0, speed: 4.2 });
  f.to(1, instant || calm.matches);
  if (instant) { $('.amount .roll').textContent = 100 - COST[mode][0]; $('.quality .roll').textContent = COST[mode][1]; } else { count($('.amount .roll'), 100 - COST[mode][0]); count($('.quality .roll'), COST[mode][1], 1); }
};
choice($('#cost .tabs'), 'aria-checked', (b) => setMode(b.dataset.mode));
setMode(still ? 'eco' : 'none', true);

const picks = $('.picks');
picks.insertAdjacentHTML('beforeend', [['gpt', 'GPT-6.2 Astra'], ['gemini', 'Gemini 3.8 Flash'], ['opus', 'Opus 5.5'], ['haiku', 'Haiku 5.5']].map(([k, n], i) => `<button role="radio" aria-checked="${!i}" data-agent="${k}" style="--c:rgb(${DAY[k].map((v) => v * 255 | 0).join(' ')})"><b></b>${n}</button>`).join(''));
choice(picks, 'aria-checked', (b) => { agent = b.dataset.agent; agentAt = performance.now(); wake(); });

const list = $('.list'), shots = $('#shots');
MEDIA.more.forEach(([key, name, alt, win], i) => {
  list.insertAdjacentHTML('beforeend', `<button role="tab" aria-selected="${!i}" data-to="${key}">${name}${win ? "<small>Windows</small>" : ""}</button>`);
  const img = new Image(), m = MEDIA.pics[key]; img.dataset.pic = key; img.alt = alt; img.width = m[0]; img.height = m[1]; img.loading = 'lazy'; img.decoding = 'async'; img.sizes = '(max-width: 720px) 160vw, (max-width: 1600px) 75vw, 1920px'; img.srcset = `media/${key}-s.webp ${m[3]}w, media/${key}.webp ${m[0]}w`; img.src = `media/${key}-s.webp`; if (!i) img.className = 'on'; shots.append(img);
});
choice(list, 'aria-selected', (b, go) => swapTo(shots, b.dataset.to, go));

const askcard = cards.ask, again = $('#again');
const askSize = () => { const img = $('img.on', askcard); askcard.style.height = askcard.offsetWidth * img.height / img.width + 'px'; };
$$('.hot').forEach((b) => {
  const r = MEDIA.hot[b.dataset.say]; b.style.cssText = `left:${r[0] * 100}%;top:${r[1] * 100}%;width:${r[2] * 100}%;height:${r[3] * 100}%`;
  b.onclick = () => { said = b.dataset.say; askcard.dataset.said = said; hopeAt = performance.now(); swapTo(askcard, said); askSize(); again.disabled = false; again.focus({ preventScroll: true }); if (said === 'allow') { sendPulse('perm', 700); setTimeout(() => sendPulse('after'), 1100); } wake(); };
});
again.onclick = () => { said = null; delete askcard.dataset.said; swapTo(askcard, 'ask', -1); askSize(); again.disabled = true; $('.hot').focus({ preventScroll: true }); wake(); };

const once = new IntersectionObserver((all) => all.forEach((e) => {
  if (!e.isIntersecting) return; once.unobserve(e.target);
  if (e.target.id === 'bill') { if (!still) setMode('eco'); }
  else { awayAt = performance.now(); setTimeout(() => sendPulse('away'), 700); setTimeout(() => $('#away').classList.add('seen'), still ? 0 : 1100); wake(); }
}), { threshold: .6 });
once.observe(bill); once.observe(cards.phone);

Strands.start($('#strands'));
fit(); menuState(); slideMark($('.links'), $('.links i'), { hover: true });
coastScroll(); travelLinks();
new ResizeObserver(() => { measure(); hs = heroSize(); wake(); }).observe($('main'));
document.fonts.ready.then(fit);

const opening = () => document.getAnimations().filter((a) => a.animationName?.startsWith('open-'));
opened.rate = 1;
const ready = Promise.race([Promise.all([document.fonts.ready, new Promise((ok) => { const i = new Image(); i.onload = i.onerror = ok; i.src = film('hero').video.poster; })]), wait(4000)]);
const begin = async () => {
  if (root.dataset.opening === 'none') return;
  await ready;
  const first = root.dataset.opening === 'first';
  if (first) await wait(Math.max(0, 260 - performance.now()));
  fit(); root.classList.add('go');
  if (scrollY < 40) opened.on = true;
  const faster = (n) => { opening().forEach((a) => a.updatePlaybackRate(n)); opened.rate = n; };
  if (!first) faster(5);
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(type, () => faster(10), { once: true, passive: true });
  wake();
  Promise.allSettled(opening().map((a) => a.finished)).then(() => { root.dataset.opening = 'done'; try { sessionStorage.opened = 1; } catch {} film('hero').play(); });
};
begin();
