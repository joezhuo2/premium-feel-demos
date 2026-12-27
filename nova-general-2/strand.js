const Strands = (() => {
  const POINTS = 44, FILAMENTS = 7, OMEGA = 7;
  const VERT = 'attribute vec2 p;attribute vec3 u;attribute vec4 c;uniform vec2 r;varying vec3 vu;varying vec4 vc;void main(){vu=u;vc=c;gl_Position=vec4(p/r*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}';
  const FRAG = 'precision mediump float;varying vec3 vu;varying vec4 vc;void main(){float d=length(vu.xy);float a=vu.z>.5?pow(max(0.,1.-d),2.4):1.-smoothstep(.3,1.,d);gl_FragColor=vc*a;}';
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  let canvas, gl, flat, W = 0, H = 0, ratio = 1, vbo, ibo, rLoc, seen = new Map(), frame = 0;
  const verts = new Float32Array(400000), index = new Uint16Array(170000);
  let nv = 0, ni = 0;

  const start = (el) => {
    canvas = el;
    gl = el.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: true, powerPreference: 'low-power' });
    if (!gl) { flat = el.getContext('2d'); return; }
    el.addEventListener('webglcontextlost', (e) => e.preventDefault());
    el.addEventListener('webglcontextrestored', build);
    build();
  };
  const build = () => {
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, make(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, make(gl.FRAGMENT_SHADER, FRAG));
    ['p', 'u', 'c'].forEach((name, i) => gl.bindAttribLocation(prog, i, name));
    gl.linkProgram(prog); gl.useProgram(prog);
    rLoc = gl.getUniformLocation(prog, 'r');
    vbo = gl.createBuffer(); ibo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo); gl.bufferData(gl.ARRAY_BUFFER, verts.byteLength, gl.DYNAMIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ibo); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index.byteLength, gl.DYNAMIC_DRAW);
    [[2, 0], [3, 8], [4, 20]].forEach(([n, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, off); });
    gl.enable(gl.BLEND);
    resize();
  };
  const resize = () => {
    W = canvas.clientWidth; H = canvas.clientHeight; ratio = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * ratio); canvas.height = Math.round(H * ratio);
    if (gl) { gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(rLoc, W, H); }
  };
  const begin = () => { frame++; if (gl) { gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } else { flat.setTransform(ratio, 0, 0, ratio, 0, 0); flat.clearRect(0, 0, W, H); } nv = ni = 0; };
  const flush = (day) => {
    if (!ni) return;
    gl.blendFunc(gl.ONE, day ? gl.ONE_MINUS_SRC_ALPHA : gl.ONE);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, verts.subarray(0, nv * 9));
    gl.bufferSubData(gl.ELEMENT_ARRAY_BUFFER, 0, index.subarray(0, ni));
    gl.drawElements(gl.TRIANGLES, ni, gl.UNSIGNED_SHORT, 0);
    nv = ni = 0;
  };
  const vert = (x, y, a, b, k, c, glow) => { const o = nv++ * 9; verts[o] = x; verts[o + 1] = y; verts[o + 2] = a; verts[o + 3] = b; verts[o + 4] = k; const alpha = c[3], e = c[4]; verts[o + 5] = e ? c[0] : c[0] * alpha; verts[o + 6] = e ? c[1] : c[1] * alpha; verts[o + 7] = e ? c[2] : c[2] * alpha; verts[o + 8] = alpha; };
  const shade = (color, light, day) => {
    if (day) { const a = Math.min(1, light * .9); return [color[0], color[1], color[2], a, 0]; }
    const base = Math.min(1, light), hot = Math.min(.92, Math.max(0, light - .85) * .28);
    const r = color[0] * base + (1 - color[0]) * hot, g = color[1] * base + (1 - color[1]) * hot, b = color[2] * base + (1 - color[2]) * hot;
    return [r, g, b, Math.max(r, g, b), 1];
  };
  const glow = (x, y, size, color, light, day) => {
    if (light <= .003) return;
    if (!gl) return;
    const c = shade(color, light, day), n = nv;
    vert(x - size, y - size, -1, -1, 1, c); vert(x + size, y - size, 1, -1, 1, c); vert(x - size, y + size, -1, 1, 1, c); vert(x + size, y + size, 1, 1, 1, c);
    for (const i of [0, 1, 2, 1, 3, 2]) index[ni++] = n + i;
  };
  const ribbon = (xs, ys, width, light, color, day, soft = 0) => {
    const n = xs.length;
    if (!gl) {
      flat.lineCap = 'round'; flat.globalCompositeOperation = day ? 'source-over' : 'lighter';
      for (let i = 1; i < n; i++) { const c = shade(color, light(i), day); flat.strokeStyle = `rgb(${c[0] * 255} ${c[1] * 255} ${c[2] * 255} / ${day ? c[3] : 1})`; flat.lineWidth = width; flat.beginPath(); flat.moveTo(xs[i - 1], ys[i - 1]); flat.lineTo(xs[i], ys[i]); flat.stroke(); }
      return;
    }
    const first = nv;
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      let dx = xs[b] - xs[a], dy = ys[b] - ys[a]; const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
      const c = shade(color, light(i), day);
      vert(xs[i] - dy * width, ys[i] + dx * width, -1, 0, soft, c); vert(xs[i] + dy * width, ys[i] - dx * width, 1, 0, soft, c);
      if (i) { const v = first + i * 2; index[ni++] = v - 2; index[ni++] = v - 1; index[ni++] = v; index[ni++] = v - 1; index[ni++] = v + 1; index[ni++] = v; }
    }
  };

  const draw = (s, time, dt, mouse) => {
    const { key, path, grow = 1, color, seed = 1, spread = 14, width = 1.5, light = 1, pulses = [], alert = 0, docked = 0, day = 0, bend = 1, still = 0 } = s;
    if (grow <= .002 || light <= .004) return null;
    let mem = seen.get(key);
    if (!mem || mem.frame < frame - 3) { mem = { x: new Float32Array(POINTS), y: new Float32Array(POINTS), vx: new Float32Array(POINTS), vy: new Float32Array(POINTS), side: null }; seen.set(key, mem); }
    mem.frame = frame;
    const px = new Float32Array(POINTS), py = new Float32Array(POINTS);
    let low = 1e9, high = -1e9;
    for (let i = 0; i < POINTS; i++) { const [x, y] = path(i / (POINTS - 1) * grow); px[i] = x; py[i] = y; low = Math.min(low, y); high = Math.max(high, y); }
    if (high < -120 || low > H + 120) return null;
    let push = 0, near = 0;
    if (mouse && bend) {
      let best = 1e9;
      for (let i = 0; i < POINTS; i++) { const d = Math.hypot(px[i] - mouse.x, py[i] - mouse.y); if (d < best) { best = d; near = i; } }
      if (best < 190) { push = 1; if (best > 19 || !mem.side) mem.side = [(px[near] - mouse.x) / (best || 1), (py[near] - mouse.y) / (best || 1)]; } else mem.side = mem.side && best < 230 ? mem.side : null;
    }
    const k = OMEGA * OMEGA;
    for (let i = 0; i < POINTS; i++) {
      let tx = 0, ty = 0;
      if (push) { const u = Math.min(1, Math.hypot(px[i] - mouse.x, py[i] - mouse.y) / 190), t = i / (POINTS - 1), h = smooth(0, .18, t) * (docked ? smooth(0, .18, 1 - t) : 1), b = 36 * (1 - u * u) ** 2 * h; tx = mem.side[0] * b; ty = mem.side[1] * b; }
      mem.vx[i] += ((tx - mem.x[i]) * k * 2.2 - mem.vx[i] * 2 * OMEGA * 1.48) * dt; mem.x[i] += mem.vx[i] * dt;
      mem.vy[i] += ((ty - mem.y[i]) * k * 2.2 - mem.vy[i] * 2 * OMEGA * 1.48) * dt; mem.y[i] += mem.vy[i] * dt;
      px[i] += mem.x[i]; py[i] += mem.y[i];
    }
    const nx = new Float32Array(POINTS), ny = new Float32Array(POINTS);
    for (let i = 0; i < POINTS; i++) { const a = Math.max(0, i - 1), b = Math.min(POINTS - 1, i + 1), dx = px[b] - px[a], dy = py[b] - py[a], l = Math.hypot(dx, dy) || 1; nx[i] = -dy / l; ny[i] = dx / l; }
    const at = (i) => {
      const t = i / (POINTS - 1);
      let v = docked ? 1 - .25 * t : (1 - .4 * t) * (1 - smooth(.86, 1, t) * .85);
      for (const p of pulses) v += 4.2 * Math.exp(-(((t - p) / .045) ** 2));
      return (v + alert * 5 * Math.exp(-(((t - .95) / .06) ** 2))) * light;
    };
    if (gl) ribbon(px, py, spread * 3.2 + width * 6, (i) => at(i) * (day ? .05 : .17) * smooth(0, .1, i / (POINTS - 1)) * smooth(0, .14, 1 - i / (POINTS - 1)), color, day, 1);
    const xs = new Float32Array(POINTS), ys = new Float32Array(POINTS), T = still ? 0 : time;
    for (let f = 0; f < FILAMENTS; f++) {
      const phase = f * 2.39996 + seed;
      for (let i = 0; i < POINTS; i++) {
        const t = i / (POINTS - 1), pinch = docked ? 1 - .82 * smooth(.72, 1, t) : 1;
        const r = f ? spread * smooth(0, .3, t) * (.45 + t * .75) * pinch * (.65 + .35 * Math.sin(t * 9 + T * .5 + f * 1.7)) : 0;
        const a = Math.cos(phase + t * .9 + T * .12) * r;
        xs[i] = px[i] + nx[i] * a; ys[i] = py[i] + ny[i] * a;
      }
      const depth = f ? .42 + .2 * Math.sin(phase) : 1;
      ribbon(xs, ys, width * (f ? .8 : 1.1), (i) => at(i) * depth, color, day);
    }
    const tip = POINTS - 1;
    for (const p of pulses) if (p > 0 && p < 1) { const i = p * tip | 0; glow(px[i], py[i], 34 + spread, color, .75 * light, day); }
    if (alert) { const i = Math.round(tip * .95); glow(px[i], py[i], 90, color, .8 * alert * light, day); }
    return { x: px[tip], y: py[tip], px, py };
  };
  return { start, resize, begin, flush, draw, glow, get lost() { return !canvas; } };
})();
