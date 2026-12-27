(() => {
  const root = document.documentElement, $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const current = (el, on) => { if (on) el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); };
  const live = root.classList.contains('live');
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => location.reload());
  $$('[data-act]').forEach((b) => b.addEventListener('click', () => act(b)));
  if (!live) {
    $$('video').forEach((v) => { v.poster = `media/${v.dataset.src}.webp`; v.src = `media/${v.dataset.src}${innerWidth < 760 ? '-s' : ''}.mp4`; v.controls = !v.closest('.dnova'); });
    root.classList.add('still');
    const pick = (list, i) => list.forEach((x, n) => current(x, n === i));
    const tabs = $$('[data-tab]'), pics = $$('.strip img'), modes = $$('[data-mode]');
    const tab = (i) => { pick(tabs, i); pics.forEach((x, n) => x.classList.toggle('now', n === i)); };
    const mode = (i) => { pick(modes, i); $('[data-cost]').textContent = [100, 67, 43][i]; $('[data-qual]').textContent = ['97.3', '98.1', '96.3'][i]; };
    tabs.forEach((b, i) => b.addEventListener('click', () => tab(i)));
    modes.forEach((b, i) => b.addEventListener('click', () => mode(i)));
    tab(0); mode(1);
    $$('.seg').forEach((seg) => slideMark(seg, $('i', seg)));
    $$('.swap h2').forEach((h) => h.classList.add('now'));
    $$('.dword').forEach((w) => w.classList.add('bold'));
    slideMark($('.nav .links'), $('.nav .links i'), { hover: true });
    travelLinks();
    return;
  }

  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
  const soft = (k) => k * k * (3 - 2 * k), out = (k) => 1 - (1 - k) ** 4, span = (v, a, b) => clamp((v - a) / (b - a));
  const mixRect = (a, b, k) => ({ x: mix(a.x, b.x, k), y: mix(a.y, b.y, k), w: mix(a.w, b.w, k), h: mix(a.h, b.h, k) });
  const PW = 1920, PH = 1199, stage = $('.stage');
  const slow = navigator.connection?.saveData || /2g|3g/.test(navigator.connection?.effectiveType || '');

  const DARK = '#010102', WARM = '#100f0e', PAPER = '#e4e1d6';
  const cams = (list) => (p) => {
    if (list.length === 1) return list[0];
    const at = p * (list.length - 1), i = Math.min(list.length - 2, Math.floor(at)), k = soft(span(at - i, .36, .64));
    return list[i].map((v, n) => mix(v, list[i + 1][n], k));
  };
  const SET = {
    hero: { kind: 'hero', cam: cams([[.5, .5, 1]]), from: [820, 330, 80, 50], ground: DARK },
    peek: { kind: 'right', cam: cams([[.585, .59, .5]]), phone: cams([[.62, .5, .38]]), from: [600, 1160, 560, 30], ground: DARK },
    providers: { kind: 'left', panel: 1.477, cam: cams([[.5, .359, .568], [.8, .3, .48]]), phone: cams([[.575, .36, .42], [.88, .28, .36]]), from: [640, 1140, 420, 40], ground: WARM },
    launch: { kind: 'under', cam: cams([[.495, .56, .7]]), phone: cams([[.495, .56, .38]]), from: [1215, 692, 40, 36], ground: DARK },
    voice: { kind: 'voice', cam: cams([[.654, .6, .68]]), phone: cams([[.565, .62, .48]]), from: [1752, 1106, 52, 50], ground: WARM },
    computer: { kind: 'under', cam: cams([[.5, .5, 1]]), frac: [.03, .05, .4, .83], ground: WARM },
    chat: { kind: 'under', cam: cams([[.609, .3, .775]]), phone: cams([[.55, .3, .45], [.69, .3, .45], [.6, .3, .45]]), from: [460, 1010, 300, 40], ground: WARM },
    allow: { kind: 'right', cam: cams([[.5, .5, .46]]), phone: cams([[.5, .5, .37]]), from: [900, 540, 120, 120], ground: DARK },
    threads: { kind: 'left', panel: 1.477, cam: cams([[.5, .359, .568]]), phone: cams([[.567, .36, .42]]), from: [711, 480, 762, 45], ground: WARM },
    pulls: { kind: 'under', cam: cams([[.36, .3, .72], [.5, .42, 1]]), phone: cams([[.573, .32, .43], [.475, .3, .4]]), from: [560, 420, 500, 60], ground: WARM },
    modes: { kind: 'modes', cam: cams([[.633, .9, .64]]), phone: cams([[.74, .86, .4]]), from: [1410, 1058, 250, 52], ground: WARM },
    layouts: { kind: 'under', cam: cams([[.5, .3, 1]]), phone: cams([[.5, .3, .55]]), from: [900, 560, 120, 80], ground: WARM },
    vault: { kind: 'full', cam: cams([[.5, .5, 1]]), phone: cams([[.55, .45, .4]]), from: [650, 1150, 640, 30], ground: DARK },
    search: { kind: 'right', panel: 1.477, cam: () => find.cam, from: [1840, 0, 60, 40], ground: WARM },
    end: { kind: 'end', cam: cams([[.5, .5, 1]]), ground: DARK },
  };
  const L = $$('.scene').map((sec, i) => {
    const lay = $('.lay', sec), s = { i, id: sec.id, sec, lay, hold: $('.hold', sec), pic: $('.pic', lay), video: $('video', lay), say: $('.say', sec), p: 0, ...SET[sec.id] };
    lay.dataset.id = sec.id; stage.append(lay);
    if (s.video) { s.still = new Image(PW, PH); s.still.alt = ''; s.still.decoding = 'async'; s.video.before(s.still); }
    return s;
  });
  const by = Object.fromEntries(L.map((s) => [s.id, s])), last = L.length - 1;

  let W = 0, H = 0, X0 = 0, phone = false, lite = innerWidth <= 760, trans = 0, pos = scrollY, cur = 0, active = -1, jump = null, job = 0, before = 0, still = false;
  const h1 = $('h1'), chars = [];
  $$('.half', h1).forEach((half, line) => {
    const words = half.textContent; half.textContent = ''; half.ariaHidden = 'true';
    for (const c of words) { const el = document.createElement('span'); el.className = 'ch'; el.textContent = c; half.append(el); chars.push({ el, line }); }
  });

  const size = () => {
    W = root.clientWidth; H = innerHeight; phone = matchMedia('(max-width: 900px) and (max-aspect-ratio: 1/1)').matches; lite = W <= 760; trans = H * .7;
    const m = clamp(W * .034, 16, 48), cont = Math.min(W - 2 * m, 1960), T = phone ? 80 : 84, B = phone ? 16 : 32;
    X0 = (W - cont) / 2;
    root.style.setProperty('--m', X0 + 'px');
    let top = 0;
    for (const s of L) {
      const len = s.sec.dataset.len / 100 * H; s.sec.style.height = len + 'px';
      s.top = top; s.len = len; s.rest = s.i === last ? len - H : len - trans; top += len;
      const wide = Math.min(cont, 1760), wx = (W - wide) / 2;
      if (s.say) { s.hold.style.setProperty('--x', wx + 'px'); s.hold.style.setProperty('--w', wide + 'px'); }
      const col = Math.min(400, W * .27), gap = Math.min(48, W * .034), side = Math.min(cont - col - gap, s.panel ? 1090 : 1760), px = s.panel && !phone ? (W - side - gap - col) / 2 : X0;
      if (s.panel) s.hold.style.setProperty('--m', px + 'px');
      const tall = Math.min(H - T - B, 1160, side / (s.panel || .91)), mid = T + (H - T - B - tall) / 2;
      if (s.kind === 'hero') s.rect = hero(T, B);
      else if (s.kind === 'full') s.rect = { x: (W - Math.min(W, PW)) / 2, y: Math.max(0, (H - PH) / 2), w: Math.min(W, PW), h: Math.min(H, PH) };
      else if (phone) {
        let y = 84 + s.say.offsetHeight + 16;
        if (s.kind === 'voice') y += 120;
        if (s.kind === 'modes') { $('.cost').style.top = y + 'px'; y += 96; }
        const foot = s.kind === 'end' ? 104 : s.kind === 'modes' ? 56 : 16;
        s.rect = { x: 16, y, w: W - 32, h: Math.min(H - y - foot, s.kind === 'end' ? (W - 32) * .9 : s.phone ? PH * (W - 32) / PW / s.phone(0)[2] : 9e9) };
      } else if (s.kind === 'right') s.rect = { x: W - px - side, y: mid, w: side, h: tall };
      else if (s.kind === 'left') s.rect = { x: px, y: mid, w: side, h: tall };
      else if (s.kind === 'end') { const w = Math.min(cont * .62, (H - T - B) * 1.6, 1760), h = w / 1.6013; s.rect = { x: X0 + cont - w, y: T + (H - T - B - h) / 2, w, h }; }
      else {
        const y = (H <= 560 ? 76 : 92) + s.say.offsetHeight + 24, h = Math.min(H - y - B, 1160);
        s.rect = { x: wx, y, w: wide, h };
        if (s.kind === 'modes') { s.rect.w = Math.min(wide * .72, wide - 200); s.hold.style.setProperty('--cx', wx + s.rect.w + 32 + 'px'); }
        if (s.kind === 'voice') { const w = Math.min(wide * .56, h * 1.348); s.rect = { x: wx + wide - w, y, w, h: Math.min(h, w * .742) }; s.rect.y = y + (h - s.rect.h) / 2; }
      }
    }
    side2(); voice.size(); desk.size();
  };
  const hero = (T, B) => {
    $$('.half', h1).forEach((half) => { half.style.display = phone ? 'block' : 'inline'; half.style.width = 'max-content'; }); h1.style.fontSize = '100px'; chars.forEach((c) => { c.el.style.transform = 'none'; });
    const halves = $$('.half', h1), ws = halves.map((h) => h.getBoundingClientRect().width);
    const ink = phone ? Math.max(...ws) : h1.getBoundingClientRect().width, per = (phone ? 1.98 : .98) / ink * 100, gap = 12;
    const w = phone ? W - 32 : Math.min((H - T - B - gap) / (per + PH / PW), W - 2 * X0, 1760), font = 100 * w / ink, headH = font * (phone ? 1.98 : .98);
    const h = phone ? Math.min(H - T - headH - gap - 16, w * 1.5) : w * PH / PW, x = (W - w) / 2, y = T + (H - T - B - headH - gap - h) / 2;
    Object.assign(h1.style, { fontSize: font + 'px', left: x + 'px', top: y + 'px' });
    const wide = phone ? Math.max(...halves.map((n) => n.lastChild.getBoundingClientRect().right - n.firstChild.getBoundingClientRect().left)) : h1.getBoundingClientRect().width;
    h1.style.fontSize = font * w / wide + 'px';
    const lines = [0, 1].map((n) => { const r = chars.filter((c) => c.line === n).map((c) => c.el.getBoundingClientRect()); return { l: r[0].left, r: r.at(-1).right, t: r[0].top }; });
    const K = Math.min(W * .92 / Math.max(...lines.map((l) => l.r - l.l)), H * .46 / font);
    chars.forEach((c, n) => {
      const r = c.el.getBoundingClientRect(), l = lines[c.line], big = (l.r - l.l) * K;
      c.dx = (W - big) / 2 + (r.left - l.l) * K - r.left; c.dy = (c.line ? H / 2 + font * K * .06 : H / 2 - font * K * 1.04) - r.top; c.k = K; c.late = Math.abs(n - (chars.length - 1) / 2) * 14;
    });
    chars.forEach((c) => { c.el.style.transformOrigin = '0 0'; });
    return { x, y: y + headH + gap, w, h };
  };

  const view = (s, r, p) => {
    const [x, y, w] = (phone && s.phone || s.cam)(p), k = Math.min(Math.max(r.w / (w * PW), r.w / PW, r.h / PH), 1);
    return { k, x: clamp(r.w / 2 - x * PW * k, r.w - PW * k, 0), y: clamp(r.h / 2 - y * PH * k, r.h - PH * k, 0) };
  };
  const put = (s, r, alpha, z, p, rest) => {
    const st = s.lay.style, sig = `${r.x}|${r.y}|${r.w}|${r.h}|${alpha}|${z}|${p}|${s.id === 'search' ? find.cam : ''}`;
    if (s.sig === sig) return;
    s.sig = sig;
    if (rest) r = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) };
    st.visibility = 'visible'; st.zIndex = z; st.opacity = alpha;
    st.transform = `translate(${r.x}px, ${r.y}px)`; st.width = r.w + 'px'; st.height = r.h + 'px';
    if (s.pic) { const v = view(s, r, p); s.pic.style.transform = `translate(${rest ? Math.round(v.x) : v.x}px, ${rest ? Math.round(v.y) : v.y}px) scale(${v.k})`; }
    s.shown = r;
  };
  const hide = (s) => { if (s.sig !== null) { s.lay.style.visibility = 'hidden'; s.sig = null; } };
  const rectOf = (s) => (s.mod ? s.mod(s.rect) : s.rect);
  const spot = (s, r) => {
    if (s.frac) return { x: r.x + s.frac[0] * r.w, y: r.y + s.frac[1] * r.h, w: s.frac[2] * r.w, h: s.frac[3] * r.h };
    const v = view(s, r, 1), [x, y, w, h] = s.from || [900, 560, 120, 80], a = { w: Math.min(w * v.k, r.w * .8), h: Math.min(h * v.k, r.h * .8) };
    a.x = clamp(r.x + v.x + x * v.k, r.x + 8, r.x + r.w - a.w - 8); a.y = clamp(r.y + v.y + y * v.k, r.y + 8, r.y + r.h - a.h - 8);
    return a;
  };

  const warm = (s) => {
    if (s.warm) return; s.warm = true;
    s.lay.querySelectorAll('img[loading]').forEach((im) => { im.loading = 'eager'; });
    if (s.video) s.still.src = `media/${s.video.dataset.src}${lite ? '-s' : ''}.webp`;
  };
  const load = () => {
    if (jump) return;
    L.forEach((s) => {
      const near = Math.abs(s.i - cur) + (opening || !calm && scrollY < 40 ? s.i * 9 : 0), show = near <= 1;
      if (s.near !== show) { s.near = show; s.lay.classList.toggle('near', show); }
      if (near <= 3) warm(s);
      if (!s.video) return;
      if (near <= 1 && !s.loaded && !opening) { s.loaded = true; s.video.preload = 'auto'; s.video.src = `media/${s.video.dataset.src}${lite || slow ? '-s' : ''}.mp4`; if (s.i === active && !still) s.enter?.(); }
      if (near > 2 && s.loaded) { s.loaded = false; s.video.pause(); s.video.removeAttribute('src'); s.video.load(); }
    });
  };

  const setActive = (i) => {
    if (i === active) return;
    if (active >= 0) { L[active].hold.classList.remove('on'); L[active].leave?.(); }
    active = i;
    if (i < 0) return;
    const s = L[i]; s.hold.classList.add('on'); s.enter?.();
    const link = $$('.nav .links a').find((a) => a.dataset.group.split(' ').includes(s.id));
    $$('.nav .links a').forEach((a) => current(a, a === link));
    root.classList.toggle('nobtn', i === last);
  };
  let tone = '';
  const ground = () => {
    const s = L[Math.max(0, tint)], light = s.id === 'layouts' && s.light;
    const next = light ? PAPER : s.ground;
    if (next === tone) return;
    tone = next; root.style.backgroundColor = document.body.style.backgroundColor = next; root.classList.toggle('paper', !!light);
    $('meta[name=theme-color]').content = next;
  };
  let tint = 0;

  const draw = (now) => {
    const dt = Math.min(120, now - before); before = now;
    const goal = scrollY;
    pos += (goal - pos) * (1 - Math.exp(-dt / 1000 * 13)); if (Math.abs(goal - pos) < .3) pos = goal;
    let busy = pos !== goal;
    if (jump) {
      jump.k = Math.min(1, jump.k + dt / jump.ms); const k = soft(jump.k), a = L[jump.a], b = L[jump.b], to = rectOf(b), was = rectOf(a);
      b.p = jump.p;
      L.forEach((s) => { if (s !== a && s !== b) hide(s); });
      put(a, mixRect(was, to, k), 1, 1, a.p); put(b, mixRect(spot(a, was), to, k), span(jump.k, 0, .16), 2, b.p, k === 1);
      setActive(k > .84 ? jump.b : jump.k < .02 ? jump.a : -1); tint = k > .5 ? jump.b : jump.a; cur = k > .5 ? jump.b : jump.a;
      busy = true;
      if (jump.k === 1 && !jump.moving) { pos = scrollY; jump = null; }
    } else {
      let i = last; while (i && L[i].top > pos + .5) i--;
      const s = L[i], at = pos - s.top, raw = i < last ? clamp((at - s.rest) / trans) : 0, k = soft(raw), next = L[i + 1];
      s.p = clamp(at / Math.max(1, s.rest)); s.tick?.(s.p);
      const to = next && rectOf(next), own = opening ? opening.rect() : rectOf(s);
      L.forEach((o) => { if (o !== s && !(raw && o === next)) hide(o); });
      put(s, raw ? mixRect(own, to, k) : own, 1, 1, s.p, !raw && !opening);
      if (raw) { next.p = 0; next.tick?.(0); put(next, mixRect(spot(s, own), to, k), span(raw, 0, .12), 2, 0, k === 1); }
      cur = raw > .5 ? i + 1 : i; tint = raw > .45 ? i + 1 : i;
      setActive(raw > .82 ? i + 1 : raw > .1 ? -1 : i);
    }
    ground(); load();
    if (opening) { if (scrollY > H * .1) opening.t = 1e4; opening.step(dt); busy = true; }
    for (const s of L) if (s.run && s.run(dt, now)) busy = true;
    job = busy && !document.hidden ? requestAnimationFrame(draw) : 0;
  };
  const wake = () => { if (!job && !document.hidden) { before = performance.now(); job = requestAnimationFrame(draw); } };
  document.addEventListener('visibilitychange', () => {
    const v = L[active]?.video;
    if (document.hidden) { cancelAnimationFrame(job); job = 0; if (v && !v.paused) { v.pause(); v.dataset.held = 1; } } else { if (v?.dataset.held) { delete v.dataset.held; go(v); } wake(); }
  });
  addEventListener('scroll', wake, { passive: true });
  $$('a[href^="#"]').forEach((a) => { const s = by[a.hash.slice(1)]; if (s) for (const e of ['pointerenter', 'focus']) a.addEventListener(e, () => warm(s), { once: true }); });

  let trip = 0;
  const travel = (y, to = null, done) => {
    cancelAnimationFrame(trip); y = clamp(y, 0, root.scrollHeight - innerHeight);
    const from = scrollY, ms = Math.min(1300, 550 + Math.abs(y - from) * .1), t0 = performance.now();
    if (to && Math.abs(to.i - cur) > 0 && !opening) { L[cur].p = L[cur].p || 0; jump = { a: jump ? jump.b : cur, b: to.i, p: clamp((y - to.top) / Math.max(1, to.rest)), k: 0, ms, moving: true }; warm(to); to.lay.classList.add('near'); if (jump.a === jump.b) jump = null; }
    const step = (now) => {
      const t = clamp((now - t0) / ms), k = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      scrollTo({ top: mix(from, y, k), behavior: 'instant' });
      if (t < 1) trip = requestAnimationFrame(step); else { trip = 0; if (jump) jump.moving = false; done?.(); }
      wake();
    };
    trip = requestAnimationFrame(step);
  };
  const halt = () => {
    if (!trip) return;
    cancelAnimationFrame(trip); trip = 0;
    if (!jump) return;
    let i = last; while (i && L[i].top > scrollY + .5) i--;
    if (i === jump.b) { jump.moving = false; return; }
    const s = L[jump.k < .5 ? jump.a : jump.b]; hide(s);
    jump = s.i === i ? null : { a: s.i, b: i, p: clamp((scrollY - L[i].top) / Math.max(1, L[i].rest)), k: 0, ms: 600, moving: false }; wake();
  };
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(type, halt, { passive: true, capture: true });
  addEventListener('click', (e) => {
    const link = e.target.closest?.('a[href^="#"]');
    if (!link || e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    const s = by[link.hash.slice(1)]; if (!s) return;
    e.preventDefault();
    if (location.hash !== link.hash) history.pushState(null, '', link.hash);
    travel(s.top, s, () => { s.sec.tabIndex = -1; s.sec.focus({ preventScroll: true }); });
  });
  addEventListener('popstate', () => { const s = by[location.hash.slice(1)]; if (s) travel(s.top, s); });
  document.addEventListener('focusin', (e) => {
    const hold = e.target.closest?.('.hold'); if (!hold || !e.target.matches(':focus-visible')) return;
    const s = L.find((o) => o.hold === hold); if (s && s.i !== active && !trip) travel(s.top + 2, s);
  });

  const go = (v) => { const run = v.play(); run?.catch(() => {}); wake(); };
  const seek = (v, t) => {
    if (Math.abs(v.currentTime - t) < .05) return;
    if (v.videoWidth && v.readyState > 1) {
      v.nextElementSibling?.matches?.('canvas.frame') && v.nextElementSibling.remove();
      const c = document.createElement('canvas'); c.className = 'frame'; c.width = v.videoWidth / 2; c.height = v.videoHeight / 2;
      c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); v.after(c);
      const fade = () => c.animate({ opacity: [1, 0] }, { duration: 320, easing: 'ease-out', fill: 'forwards' }).finished.then(() => c.remove(), () => c.remove());
      v.addEventListener('seeked', fade, { once: true });
      setTimeout(() => { if (c.isConnected) fade(); }, 900);
    }
    v.currentTime = t;
  };

  const ICON = { play: 'M5 3.5v9l7.5-4.5z', pause: 'M5 3.5v9M11 3.5v9', again: 'M12.8 8a4.8 4.8 0 1 1-1.5-3.5M12.8 2.6v2.6h-2.6' };
  const player = (s, { on, toggle, word = {} }) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'play';
    b.innerHTML = Object.entries(ICON).map(([k, d]) => `<svg data-i="${k}" viewBox="0 0 16 16" aria-hidden="true"><path d="${d}"/></svg>`).join('');
    const show = (state) => { if (b.dataset.now === state) return; b.dataset.now = state; b.dataset.tip = b.ariaLabel = { play: 'Play', pause: 'Pause', again: 'Play again', ...word }[state]; };
    b.addEventListener('click', () => { toggle(); show(on()); wake(); });
    s.play = { b, show, sync: () => show(on()) }; show('pause');
    return b;
  };
  const side2 = () => { const r = by.hero.rect, c = $('[data-cue]').style; c.right = W - r.x - r.w + 16 + 'px'; c.top = (phone ? r.y + 16 : r.y + r.h - 56) + 'px'; L.forEach((s) => {
    if (!s.play || !s.play.free) return;
    const r = s.rect, st = s.play.b.style; st.left = Math.min(r.x + r.w, W) - (phone ? (s.id === 'computer' ? 44 : 60) : 56) + 'px'; st.top = (phone ? (s.id === 'computer' ? r.y - 64 : Math.max(r.y, 72) + 16) : Math.min(r.y + r.h, H) - 56) + 'px';
  }); };
  const film = (id, { rate = 1, stop = [], start = 0 } = {}) => {
    const s = by[id], v = s.video; s.stop = null;
    const b = player(s, {
      on: () => (v.ended ? 'again' : v.paused ? 'play' : 'pause'),
      toggle: () => { if (v.ended) { seek(v, start); s.reset?.(); go(v); } else if (v.paused) go(v); else v.pause(); },
    });
    s.hold.append(b); s.play.free = true;
    v.addEventListener('play', () => { v.playbackRate = rate; s.play.sync(); wake(); });
    for (const t of ['pause', 'ended']) v.addEventListener(t, s.play.sync);
    s.enter = () => { if (!s.loaded || opening) return; if (!s.kept) { v.currentTime = start; s.reset?.(); } s.kept = false; go(v); };
    s.leave = () => v.pause();
    s.run = () => { if (s.i !== active || v.paused) return false; s.time?.(v.currentTime); return true; };
    return s;
  };

  {
    const s = by.hero, v = s.video, cue = $('[data-cue]');
    film('hero'); s.play.b.remove(); s.play.free = false;
    const label = () => { cue.textContent = v.paused || v.ended ? 'Drag to turn it' : 'Pause'; };
    for (const t of ['play', 'pause', 'ended']) v.addEventListener(t, label);
    s.enter = () => { if (s.loaded && !opening && !s.once) { s.once = true; go(v); } };
    cue.addEventListener('click', () => { if (!v.paused) v.pause(); else { if (v.ended) seek(v, 0); turn = null; go(v); } });
    cue.addEventListener('keydown', (e) => { const d = { ArrowLeft: -.4, ArrowRight: .4 }[e.key]; if (d) { e.preventDefault(); drag(d); } });
    let turn = null, at = 0, held = null;
    const drag = (d) => { v.pause(); turn = clamp((turn ?? v.currentTime) + d, 0, (v.duration || 5.6) - .02); wake(); };
    s.lay.addEventListener('pointerdown', (e) => {
      if (e.button || active !== 0) return;
      held = { x: e.clientX, y: e.clientY, id: e.pointerId, t: v.currentTime }; at = v.currentTime;
      if (e.pointerType !== 'touch') { s.lay.setPointerCapture(e.pointerId); s.lay.classList.add('held'); }
    });
    s.lay.addEventListener('pointermove', (e) => {
      if (!held || e.pointerId !== held.id) return;
      if (Math.abs(e.clientX - held.x) < 4) return;
      v.pause(); turn = clamp(held.t - (e.clientX - held.x) / s.rect.w * 5, 0, (v.duration || 5.6) - .02); wake();
    });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) s.lay.addEventListener(t, () => { held = null; s.lay.classList.remove('held'); });
    s.run = (dt) => {
      if (s.i !== active) return false;
      if (turn === null) return !v.paused;
      if (v.paused) at = Number.isFinite(at) ? at : v.currentTime;
      at += (turn - at) * (1 - Math.exp(-dt / 1000 * 9));
      if (!v.seeking && Math.abs(v.currentTime - at) > .008) v.currentTime = at;
      if (Math.abs(turn - at) < .004 && !held) { turn = null; return false; }
      return true;
    };
    const began = drag; s.drag = (d) => { at = v.currentTime; began(d); };
  }

  {
    const s = film('peek'), v = s.video, key = $('[data-hold]');
    let down = false, auto = true;
    s.reset = () => { auto = true; };
    s.time = (t) => { if (down && t > 5.2) v.pause(); };
    const press = () => { if (down) return; down = true; auto = false; key.classList.add('down'); if (v.currentTime > 5.5 || v.ended || v.currentTime < .9) seek(v, 1.1); go(v); };
    const lift = () => { if (!down) return; down = false; key.classList.remove('down'); if (v.currentTime < 5.3) { if (v.currentTime > 1.5) seek(v, 5.35); } go(v); };
    key.addEventListener('pointerdown', (e) => { if (!e.button) { key.setPointerCapture(e.pointerId); press(); } });
    for (const t of ['pointerup', 'pointercancel', 'blur']) key.addEventListener(t, lift);
    key.addEventListener('contextmenu', (e) => e.preventDefault());
    key.addEventListener('keydown', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); press(); } });
    key.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') lift(); });
  }
  film('launch', { rate: .8 });

  const beats = (s) => { const items = $$('[data-beat]', s.hold); let now = -1; return (p) => { const n = Math.min(items.length - 1, Math.floor(p * items.length)); if (n !== now) { now = n; items.forEach((el, i) => el.classList.toggle('now', i === n)); return n; } return null; }; };
  { const s = by.providers, b = beats(s), over = $('.over', s.lay); s.tick = (p) => { b(p); const k = soft(span(p, .4, .6)); over.style.clipPath = k === 1 ? 'none' : `inset(0 0 0 ${(1 - k) * 100}%)`; }; }
  {
    const s = by.threads, b = beats(s), dim = $('.dim', s.lay);
    for (const [y, h] of [[60, 240], [390, 45], [525, 290]]) { const i = document.createElement('i'); Object.assign(i.style, { left: '686px', top: y + 'px', width: '812px', height: h + 'px' }); dim.append(i); }
    s.tick = (p) => { const n = b(p); if (n !== null) dim.classList.toggle('on', n === 1); };
  }
  {
    const s = by.pulls, b = beats(s), over = $('.over', s.lay), row = $('[data-pull]');
    s.tick = (p) => {
      b(p); const k = soft(span(p, .4, .6)), a = [205, 545, 912, 700];
      over.style.clipPath = k ? `inset(${a.map((v) => v * (1 - k) + 'px').join(' ')} round 14px)` : 'inset(100%)';
      row.hidden = k > 0;
    };
    row.addEventListener('click', () => travel(s.top + s.rest * .8));
  }
  {
    const s = by.chat, seg = $('.seg', s.hold), btns = $$('button', seg), imgs = $$('.strip img', s.lay); let want = -1;
    const light = (n) => btns.forEach((x, i) => current(x, i === n));
    s.tick = (p) => {
      const at = p * 3; if (!trip) want = -1;
      imgs.forEach((im, i) => { const k = i ? soft(span(at, i - .16, i + .16)) : 1; im.style.clipPath = k === 1 ? 'none' : `inset(0 0 0 ${(1 - k) * 100}%)`; });
      light(want < 0 ? Math.min(2, Math.floor(at)) : want);
    };
    btns.forEach((x, i) => x.addEventListener('click', () => { travel(s.top + s.rest * [.1, .5, .86][i]); want = i; light(i); }));
  }
  {
    const s = film('allow'), v = s.video, bs = $$('[data-allow]'), HALT = 2.35;
    const main = bs.find((x) => !x.matches('.spot')), hit = bs.find((x) => x.matches('.spot')); let waits = false; hit.tabIndex = -1;
    const ready = (on) => { waits = on; hit.hidden = !on; main.disabled = !on; };
    s.reset = () => ready(false); ready(false);
    s.time = (t) => { if (!waits && t >= HALT && t < HALT + .3) { v.pause(); ready(true); } };
    const old = s.enter; s.enter = () => { if (waits) return; old(); };
    v.addEventListener('play', () => { if (waits) { ready(false); if (v.currentTime < HALT + .31) v.currentTime = HALT + .31; } });
    bs.forEach((x) => x.addEventListener('click', () => { if (waits) go(v); }));
  }
  {
    const s = film('layouts'), v = s.video, btns = $$('[data-look]'), AT = [0, .62, 2.62]; let until = 9;
    const show = (t) => { const n = t < .75 ? 0 : t < 2.85 ? 1 : 2; btns.forEach((x, i) => current(x, i === n)); s.light = n === 2; ground(); };
    s.time = (t) => { show(t); if (t >= until) v.pause(); };
    s.reset = () => { until = 9; show(0); };
    btns.forEach((x, i) => x.addEventListener('click', () => { until = [.4, 2.4, 9][i]; seek(v, AT[i]); go(v); }));
    s.kept = false;
  }
  film('vault');

  {
    const s = by.modes, btns = $$('[data-mode]'), num = $('[data-cost]'), box = $('.cost'), link = $('.proof'), ghost = document.createElement('i'), RATE = [1, .67, .43], QUAL = ['97.3', '98.1', '96.3'], qual = $('[data-qual]');
    ghost.className = 'ghost'; stage.append(ghost);
    let at = 1, to = 1, wait = 0, auto = true;
    const pick = (n) => { to = RATE[n]; btns.forEach((x, i) => current(x, i === n)); qual.textContent = QUAL[n]; wake(); };
    btns.forEach((x, i) => x.addEventListener('click', () => { auto = false; pick(i); }));
    s.mod = (r) => { const k = Math.sqrt(at); return { x: r.x, y: r.y + r.h * (1 - k), w: r.w * k, h: r.h * k }; };
    s.enter = () => { wait = 0; ghost.classList.add('on'); const r = s.rect; Object.assign(ghost.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' }); };
    s.leave = () => ghost.classList.remove('on');
    s.run = (dt) => {
      if (s.i !== active) return false;
      if (auto) { wait += dt; if (wait > 1000 && to === 1) pick(1); if (wait > 3200) { pick(2); auto = false; } }
      if (at !== to) { at += (to - at) * (1 - Math.exp(-dt / 1000 * 7)); if (Math.abs(at - to) < .001) at = to; num.textContent = Math.round(at * 100); }
      return auto || at !== to;
    };
    s.box = box; s.link = link;
  }

  const find = { cam: [.5, .359, .568], to: [.5, .359, .568] };
  {
    const s = by.search, CARD = [.5, .359, .568], pcard = [.585, .3, .42];
    const ITEMS = [['Usage history', 'usage', 'tokens models days cost spend', CARD, pcard, 'Usage history: tokens for each day by model'], ['System load', 'system', 'cpu memory gpu disk machine', CARD, pcard, 'CPU, memory and GPU use of each agent'], ['Devices', 'devices', 'computers phones android wsl ssh remote emulator', CARD, pcard, 'Computers, phones and emulators that agents can use'], ['Skills', 'skills', 'library plugins connectors mcp', CARD, pcard, 'The skills library'], ['Search everything', 'palette', 'commands find messages palette', [.5, .27, .555], [.5, .22, .4], "Nova's own search over commands and messages"]];
    const list = $('.list', s.hold), field = $('input', s.hold), none = $('.none', s.hold), pics = $('.pic', s.lay), mark = document.createElement('i'); mark.className = 'mark'; list.append(mark);
    let now = 0, shown = ITEMS.map((_, i) => i);
    const rowsH = () => (phone ? 44 : 40);
    const btns = ITEMS.map(([name, file], i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.addEventListener('click', () => open(i)); list.append(b); return b; });
    const place = () => {
      btns.forEach((b, i) => { const n = shown.indexOf(i); b.classList.toggle('gone', n < 0); b.disabled = n < 0; if (n >= 0) b.style.transform = `translateY(${n * rowsH()}px)`; current(b, i === now); });
      const n = shown.indexOf(now); mark.style.opacity = n < 0 ? 0 : 1; if (n >= 0) mark.style.transform = `translateY(${n * rowsH()}px)`;
      list.style.height = Math.max(phone ? 0 : ITEMS.length * 40, shown.length * rowsH()) + 'px'; none.hidden = shown.length > 0; list.hidden = !shown.length;
    };
    const open = (i) => {
      if (i === now) return; now = i; place();
      const im = new Image(PW, PH); im.src = `media/${ITEMS[i][1]}${lite ? '-s' : ''}.webp`; im.alt = ITEMS[i][5];
      const ready = im.decode ? im.decode() : Promise.resolve();
      ready.catch(() => {}).then(() => {
        if (now !== i) return;
        pics.append(im); find.to = ITEMS[i][phone ? 4 : 3]; wake();
        im.animate({ clipPath: ['inset(0 100% 0 0)', 'inset(0 0 0 0)'] }, { duration: 460, easing: 'cubic-bezier(.22,1,.36,1)' }).finished.then(() => { while (pics.firstElementChild !== im && im.isConnected) pics.firstElementChild.remove(); }, () => {});
      });
    };
    const filter = () => { const q = field.value.trim().toLowerCase(); shown = ITEMS.map((_, i) => i).filter((i) => !q || (ITEMS[i][0] + ' ' + ITEMS[i][2]).toLowerCase().includes(q)); place(); if (shown.length && !shown.includes(now)) open(shown[0]); };
    field.addEventListener('input', filter);
    field.addEventListener('keydown', (e) => {
      const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (d && shown.length) { e.preventDefault(); open(shown[(shown.indexOf(now) + d + shown.length) % shown.length]); }
      if (e.key === 'Escape' && field.value) { field.value = ''; filter(); }
    });
    s.place = () => { place(); if (phone !== s.was) { s.was = phone; find.to = ITEMS[now][phone ? 4 : 3]; find.cam = [...find.to]; } }; s.place();
    s.run = (dt) => {
      if (!find.cam.some((v, i) => v !== find.to[i])) return false;
      const k = 1 - Math.exp(-dt / 1000 * 9); find.cam = find.cam.map((v, i) => (Math.abs(v - find.to[i]) < .0004 ? find.to[i] : mix(v, find.to[i], k)));
      if (active === s.i) put(s, rectOf(s), 1, 1, s.p, false); return true;
    };
  }

  {
    const s = by.end, v = s.video, frame = document.createElement('i'), veil = document.createElement('i'), tray = $('[data-tray]'), shut = $('[data-shut]');
    frame.className = 'shell'; veil.className = 'veil'; stage.append(frame); s.lay.append(veil);
    let k = 0, to = 0, wait = 0, auto = true;
    film('end', { rate: .5 }); s.play.b.remove(); s.play.free = false;
    const close = (on) => { to = +on; s.hold.classList.toggle('closed', on); tray.tabIndex = on ? 0 : -1; shut.tabIndex = on ? -1 : 0; wake(); };
    tray.tabIndex = -1;
    shut.addEventListener('click', () => { auto = false; close(true); tray.focus({ preventScroll: true }); });
    tray.addEventListener('click', () => { auto = false; close(false); shut.focus({ preventScroll: true }); });
    const film0 = s.enter; s.enter = () => { film0(); if (auto) wait = 0; };
    const grow = 1.3;
    s.mod = (r) => { const e = soft(k), w = Math.min(r.w * grow, W - r.x + r.w * .3); return mixRect(r, { x: r.x - (w - r.w) * .5, y: r.y - (r.h * w / r.w - r.h) / 2, w, h: r.h * w / r.w }, phone ? 0 : e); };
    s.paint = () => {
      const r = rectOf(s), t = tray.getBoundingClientRect(), e = k * k * (3 - 2 * k), a = { ...s.rect }, b = { x: t.left + 8, y: t.top + 8, w: 40, h: 40 }, q = mixRect(a, b, e);
      const vis = active === s.i || s.sig ? 1 : 0;
      Object.assign(frame.style, { visibility: vis && k < 1 && active === s.i ? 'visible' : 'hidden', transform: `translate(${q.x}px, ${q.y}px)`, width: q.w + 'px', height: q.h + 'px', opacity: 1 - span(k, .86, 1), backgroundColor: `rgb(31 30 29 / ${span(k, .15, .6)})` });
      veil.style.opacity = span(k, 0, .5);
      Object.assign(shut.style, { left: s.rect.x + s.rect.w - 56 + 'px', top: s.rect.y + 8 + 'px' });
    };
    s.leave = () => { v.pause(); frame.style.visibility = 'hidden'; };
    s.run = (dt) => {
      if (s.i !== active) return false;
      if (auto) { wait += dt; if (wait > 2200) { auto = false; close(true); } }
      if (k !== to) { k = to > k ? Math.min(1, k + dt / 900) : Math.max(0, k - dt / 700); }
      s.paint(); return auto || k !== to || !v.paused;
    };
  }

  const GHOST = Array.from({ length: 15 }, (_, i) => { const y = 1 - 2 * (i + .5) / 15, r = Math.sqrt(1 - y * y), a = i * Math.PI * (3 - Math.sqrt(5)); return [r * Math.cos(a), y, r * Math.sin(a)]; });
  const orb = (g, cx, cy, size, t, tone) => {
    const R = 16 * .78, rs = size > 100 ? .62 : (32 / 300) ** .6 * 2.4, f = size / 32, ct = Math.cos(.3), st = Math.sin(.3), c = Math.cos(.55), n = Math.sin(.55), dots = [], spin = t * 2.7776;
    const push = (x, y, z, r, w, a) => { const yy = y * ct - z * st, zz = y * st + z * ct; dots.push([x * R, -yy * R, zz, r, w, a]); };
    GHOST.forEach(([x, y, z]) => { const q = Math.cos(t * .4), e = Math.sin(t * .4); push(x * q + z * e, y, z * q - x * e, .8 * rs, .78, .1 + .22 * (z + 1) / 2); });
    for (let w = 0; w < 9; w++) for (let k = 0; k < 27; k++) {
      const a = k / 27 * 2 * Math.PI, off = (w - 4) * .075 + .16 * Math.sin(3 * a - 1.7 * spin + .22 * w) + .07 * Math.sin(5 * a + 1.1 * spin), ca = Math.cos(a), sa = Math.sin(a);
      let x = ca, y = sa * c - off * n, z = sa * n + off * c; const l = Math.hypot(x, y, z); x /= l; y /= l; z /= l;
      const zz = y * st + z * ct, d = (zz + 1) / 2, edge = Math.abs(w - 4) / 4;
      push(x, y, z, Math.max(.3, (1.074 + 1.66 * d) * (1 - .25 * edge) * rs), .52 - .44 * d + .18 * edge, .4 + .6 * d);
    }
    dots.sort((a, b) => a[2] - b[2]);
    for (const [x, y, , r, w, a] of dots) { const v = 1 - w; g.fillStyle = `rgb(${tone.map((q) => Math.round(q * v)).join(' ')} / ${a})`; g.beginPath(); g.arc(cx + x * f, cy + y * f, r * f * .5, 0, 7); g.fill(); }
  };

  const script = (phrases, gap = .8) => {
    let t = .5; const words = [], marks = [];
    phrases.forEach((ph) => { ph.split(' ').forEach((w) => { const d = .15 + w.length * .042; words.push({ w, a: t, b: t + d, amp: .55 + (w.charCodeAt(0) * 7 % 10) / 22, syl: Math.max(1, Math.round(w.length / 3)) }); t += d + .05; }); marks.push(t + gap - .1); t += gap + .25; });
    return { words, marks, end: t };
  };
  const level = (words, t) => { for (const w of words) if (t >= w.a && t < w.b + .05) { const u = (t - w.a) / (w.b - w.a + .05); return w.amp * (.25 + .75 * Math.abs(Math.sin(u * Math.PI * w.syl))); } return 0; };
  const voice = (() => {
    const s = by.voice, bars = $('.bars'), g = bars.getContext('2d'), mic = $('.vmic canvas'), mg = mic.getContext('2d');
    const done = $('.vdone'), lively = $('.vlive'), hint = $('.vhint'), caret = $('.vcaret'), box = $('.vbox'), btns = $$('[data-voice]');
    const DICT = script(['Add a dark mode switch', 'and keep it after a reload.']), SAID = script(['The checkout test fails about one run in five.', 'Find out why.']), READ = script(['The test raced the payment mock.', 'It now waits for the mock to be ready.'], .4);
    const T = { sent: SAID.end + .15, tools: SAID.end + 1.1, reply: SAID.end + 2.3 }; T.end = T.reply + READ.end + 1.4;
    let mode = 'dictate', t = 0, on = true, D = null, hot = 0, was = '';
    s.say.children[1].append(player(s, { on: () => (on ? 'pause' : 'play'), toggle: () => { on = !on; } }));
    const text = (a, b, h) => { const key = a + '|' + b + '|' + h; if (key === was) return; was = key; done.textContent = a; lively.textContent = b; hint.textContent = h; };
    const typed = (sc, t) => {
      const settled = sc.marks.filter((m) => m <= t).length; let a = '', b = '', n = 0;
      sc.words.forEach((w, i) => { if (w.a + .1 > t) return; const next = sc.words[i + 1]; const part = w.w + (next && next.a + .1 <= t ? ' ' : ''); if (n < settled) a += part; else b += part; if (!next || next.a - w.b > .3) n++; });
      return [a, b];
    };
    const paint = () => {
      const talk = mode === 'talk', reading = talk && t > T.reply;
      box.classList.toggle('talk', talk); box.classList.toggle('s1', talk && t > T.sent); box.classList.toggle('s2', talk && t > T.tools); box.classList.toggle('s3', reading);
      if (talk) { const [a, b] = t < T.sent ? typed(SAID, t) : ['', '']; text(a, b, a + b ? '' : t < T.sent ? 'Voice chat: listening, pause to send. Esc ends it' : reading ? 'Voice chat: reading the reply aloud. Esc ends it' : 'Voice chat: waiting for the reply. Esc ends it'); }
      else { const [a, b] = typed(DICT, t); text(a, b, a + b ? '' : 'Listening: speak, then Alt+V or Esc stops'); }
      caret.style.opacity = t % 1.06 < .62 || lively.textContent ? 1 : 0;
      if (!D) return;
      const { w, h, r, ox, oy, size } = D; g.setTransform(r, 0, 0, r, 0, 0); g.clearRect(0, 0, w, h);
      const words = talk ? (reading ? READ.words : SAID.words) : DICT.words, base = reading ? t - T.reply : t, sign = reading ? -1 : 1, STEP = phone ? 9 : 12, BAR = phone ? 4 : 5, far = Math.max(ox, w - ox);
      const col = [mix(236, 255, hot), mix(238, 122, hot), mix(244, 26, hot)].map(Math.round), idle = talk && t > T.sent && !reading;
      for (const dir of [-1, 1]) for (let n = 0; ; n++) {
        const d = size * .5 + 14 + n * STEP, x = ox + dir * d; if (x < -BAR || x > w + BAR) break;
        const u = base + sign * d / 620, e = idle ? 0 : level(words, u), v = .45 + .55 * Math.abs(Math.sin(n * 1.93 + dir) * Math.cos(n * .71)), fade = 1 - .45 * d / far;
        const bh = Math.max(BAR, BAR + e * v * fade * (h - 24)); g.fillStyle = `rgb(${col.join(' ')} / ${(.32 + .68 * Math.min(1, e * 1.6)) * (1 - .35 * d / far)})`;
        g.beginPath(); g.roundRect(x - BAR / 2, oy - bh / 2, BAR, bh, BAR / 2); g.fill();
      }
      const e = idle ? 0 : level(words, base); orb(g, ox, oy, size * (1 + e * .05), t, col);
      mg.clearRect(0, 0, 128, 128); orb(mg, 64, 64, 120, t, [236, 238, 244]);
    };
    s.enter = () => { s.play.sync(); wake(); };
    s.run = (dt) => {
      if (s.i !== active && s.sig == null) return false;
      const moving = on && active === s.i;
      if (moving) { t += dt / 1000; const end = mode === 'talk' ? T.end : DICT.end + 1.8; if (t > end) { t = 0; } }
      const target = mode === 'talk' && t > T.reply ? 1 : 0; hot += (target - hot) * (1 - Math.exp(-dt / 1000 * 8));
      paint(); return moving;
    };
    btns.forEach((b) => b.addEventListener('click', () => { mode = b.dataset.voice; t = 0; on = true; s.play.sync(); btns.forEach((x) => current(x, x === b)); wake(); }));
    return {
      size() {
        const r = s.rect, dpr = Math.min(2, devicePixelRatio || 1), y = phone ? r.y - 120 : r.y, w = phone ? W : r.x - 16, h = phone ? 104 : r.h;
        Object.assign(bars.style, { top: y + 'px', width: w + 'px', height: h + 'px' }); bars.width = w * dpr; bars.height = h * dpr;
        const sz = phone ? 88 : Math.min(200, w * .34, h * .5); D = { w, h, r: dpr, ox: phone ? w / 2 : (w + X0) / 2, oy: h / 2, size: sz };
      }, paint,
    };
  })();

  const desk = (() => {
    const s = by.computer, d = $('.desktop'), v = s.video, ptr = $('.dptr'), word = $('.dword'), keys = $('.dkeys'), tool = $('[data-t=b]'), nova = $('.dnova'), btn = $('[data-esc]'), lab = $('[data-esc-label]');
    let stopped = false, last = 0;
    const spots = () => { const o = d.getBoundingClientRect(), k = o.width / d.offsetWidth || 1, w = word.getClientRects()[0] || word.getBoundingClientRect(); return { home: [o.width / k * (phone ? .8 : .86), o.height / k * (phone ? .5 : .84)], word: [(w.left + w.width * .62 - o.left) / k, (w.top + w.height * .6 - o.top) / k] }; };
    const time = (t) => {
      const p = spots(), k = soft(span(t, .62, 1.22)), back = soft(span(t, 2.7, 3.5));
      const x = mix(mix(p.home[0], p.word[0], k), p.home[0], back), y = mix(mix(p.home[1], p.word[1], k), p.home[1], back) - Math.sin(k * Math.PI) * 24, tap = Math.max(1 - Math.abs(t - 1.3) / .07, 1 - Math.abs(t - 1.44) / .06, 0);
      ptr.style.transform = `translate(${x - 6}px, ${y - 4}px) scale(${1 - .16 * tap})`;
      word.classList.toggle('sel', t > 1.44 && t < 3.2); word.classList.toggle('bold', t > 1.98); tool.classList.toggle('on', t > 1.98);
      keys.classList.toggle('on', t > 1.7 && t < 2.5); keys.classList.toggle('press', t > 1.94 && t < 2.2);
    };
    film('computer', { rate: .6 }); s.time = time;
    s.reset = () => { stopped = false; d.classList.remove('stopped'); lab.textContent = 'Stop it'; btn.classList.remove('k1', 'k2'); time(0); };
    const old = s.enter; s.enter = () => { if (!stopped) old(); };
    v.addEventListener('play', () => { if (stopped) { v.pause(); } });
    const again = () => { s.reset(); seek(v, 0); go(v); };
    const stop = async () => { if (stopped) return; stopped = true; btn.classList.add('k1'); await wait(180); btn.classList.add('k2'); await wait(120); v.pause(); d.classList.add('stopped'); lab.textContent = 'Start again'; await wait(260); btn.classList.remove('k1', 'k2'); };
    btn.addEventListener('click', () => (stopped ? again() : stop()));
    s.play.b.addEventListener('click', (e) => { if (stopped) { e.stopImmediatePropagation(); again(); } }, true);
    addEventListener('keydown', (e) => {
      if (e.key !== 'Escape' || active !== s.i || stopped || e.repeat) return;
      const n = performance.now(); btn.classList.add('k1'); if (n - last < 600) { btn.classList.remove('k1'); stop(); } else setTimeout(() => { if (!stopped) btn.classList.remove('k1'); }, 600); last = n;
    });
    s.pic = null; time(0); s.tick = () => { if (v.paused && !stopped) time(v.currentTime); };
    return { size() {
      const r = s.rect, w = r.w * (phone ? .92 : .4), h = phone ? r.h * .39 : H <= 560 ? r.h * .9 : r.h * .95 - 64, x = 540, y = phone ? 420 : 60, vw = phone ? 720 : 790, k = Math.max(w / vw, h / (PH - y)); 
      for (const el of [v, s.still]) Object.assign(el.style, { width: PW + 'px', height: PH + 'px', transform: `scale(${k}) translate(${-x}px, ${-y}px)` });
    } };
  })();

  let opening = null, hurry = false, calm = false;
  for (const e of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(e, () => { hurry = true; }, { once: true, passive: true });
  const start = () => {
    size(); by.search.place(); size();
    const fresh = root.dataset.opening, at = by[location.hash.slice(1)];
    if (at) { scrollTo({ top: at.top, behavior: 'instant' }); }
    pos = scrollY; h1.style.opacity = 1;
    try { sessionStorage.novaOpened = 1; } catch {}
    const settle = () => { chars.forEach((c) => { c.el.style.transform = 'none'; c.el.style.opacity = 1; }); opening = null; root.classList.add('ready'); by.hero.sec.classList.add('shown'); $('[data-cue]').classList.add('on'); load(); L[active]?.enter?.(); setTimeout(() => { calm = true; load(); }, 1500); };
    if (pos > H * .3) { settle(); wake(); return; }
    const rate = fresh === 'again' ? 4 : 1; const poster = new Image(); poster.src = `media/hero${lite ? '-s' : ''}.webp`; let got = false;
    poster.decode().catch(() => {}).then(() => { got = true; }); setTimeout(() => { got = true; }, 2500);
    const mid = (chars.length - 1) / 2;
    opening = {
      t: 0, go: false,
      rect() {
        const r = by.hero.rect, a = soft(span(this.t, 260, 700)), k = out(span(this.t, 780, 1700)), lw = W * .92, slit = { x: W / 2 - lw * a / 2, y: H / 2 - 1.5, w: Math.max(2, lw * a), h: 3 };
        return mixRect(slit, r, k);
      },
      step(dt) {
        this.t = Math.min(this.t + dt * (hurry ? 9 : rate), got || hurry ? 1e9 : 740);
        chars.forEach((c, n) => {
          const k = out(span(this.t, 780 + c.late, 1580 + c.late)); c.el.style.opacity = span(this.t, n * 16, n * 16 + 140);
          c.el.style.transform = k === 1 ? 'none' : `translate(${c.dx * (1 - k)}px, ${c.dy * (1 - k)}px) scale(${mix(c.k, 1, k)})`;
        });
        if (this.t > 1300) root.classList.add('ready');
        if (this.t > 1980) settle();
      },
    };
    wake();
  };

  $$('.seg').forEach((seg) => slideMark(seg, $('i', seg)));
  slideMark($('.nav .links'), $('.nav .links i'), { hover: true });
  coastScroll();
  if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
  let rz = 0;
  addEventListener('resize', () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => {
    if (root.clientWidth === W && Math.abs(innerHeight - H) < 90 && matchMedia('(pointer: coarse)').matches) return;
    let i = last; while (i && L[i].top > scrollY + .5) i--;
    const k = (scrollY - L[i].top) / L[i].len; size(); by.search.place(); size(); L.forEach((s) => { s.sig = s.sig === null ? null : ''; });
    scrollTo({ top: L[i].top + k * L[i].len, behavior: 'instant' }); pos = scrollY; if (active === by.modes.i) by.modes.enter(); wake();
  }); });
  Promise.race([Promise.all([document.fonts.load('700 100px "Sofia Sans Extra Condensed"', 'Every'), document.fonts.load('600 16px "Hanken Grotesk"')]), wait(3000)]).catch(() => {}).then(start);
})();
