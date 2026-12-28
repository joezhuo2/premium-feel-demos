const Star = (() => {
  const SHAPES = { star: 0, box: 1, ring: 2, moon: 3, mail: 4, plus: 5, chevron: 6, needle: 7, folder: 8, disc: 9 };
  const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const FRAG = `precision highp float;
uniform vec2 uRes,uC,uH;uniform float uPx,uA,uB,uT,uRad,uDeep,uKind,uAlpha,uSeed;uniform vec2 uBeam;uniform mat3 uRot;uniform vec4 uCol;uniform vec2 uLight;
float box(vec2 p,vec2 b,float r){r=min(r,min(b.x,b.y));vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float star(vec2 p,vec2 h){float m=min(h.x,h.y);vec2 q=abs(p)*m/h;float R=m*.97,a=R*1.1,r=sqrt((a-R)*(a-R)+a*a);float d=max(r-length(q-a),max(q.x,q.y)-R);return d-m*.03;}
float inner(vec2 p,vec2 h){float m=min(h.x,h.y);vec2 q=abs(p)*m/h;float R=m,a=R*1.006,r=sqrt((a-R)*(a-R)+a*a);return r-length(q-a);}
float seg(vec2 p,vec2 a,vec2 b,float w){vec2 q=p-a,c=b-a;return length(q-c*clamp(dot(q,c)/dot(c,c),0.,1.))-w;}
float shape(float k,vec2 p,vec2 h){float m=min(h.x,h.y);
if(k<.5)return star(p,h);
if(k<1.5)return box(p,h,uRad);
if(k<2.5)return abs(length(p)-m*.845)-m*.155;
if(k<3.5)return max(length(p)-m,m*.86-length(p-vec2(m*.52,-m*.3)));
if(k<4.5)return box(p,h,uRad);
if(k<5.5){float t=m*.33;return min(box(p,vec2(m,t),m*.12),box(p,vec2(t,m),m*.12));}
if(k<6.5)return min(seg(p,vec2(-h.x*.6,h.y*.75),vec2(h.x*.6,0.),m*.17),seg(p,vec2(-h.x*.6,-h.y*.75),vec2(h.x*.6,0.),m*.17));
if(k<7.5){vec2 q=abs(p);vec2 b=h;return (q.x*b.y+q.y*b.x-b.x*b.y)/length(b)-m*.06;}
if(k<8.5)return min(box(p-vec2(0.,-h.y*.1),vec2(h.x,h.y*.9),uRad),box(p-vec2(-h.x*.52,h.y*.72),vec2(h.x*.48,h.y*.28),uRad));
return length(p)-m;}
float flat2(vec2 p){float d=mix(shape(uA,p,uH),shape(uB,p,uH),uT);if(uA!=uB){float m=min(uH.x,uH.y);d-=uT*(1.-uT)*m*(uB>1.5&&uB<3.5?.9:.18);}return d;}
float solid(vec3 p){float d=flat2(p.xy);float e=min(uH.x,uH.y);float thick=uDeep*(1.-exp(-max(-d,0.)/(e*mix(.10,.30,uKind))));float z=abs(p.z)-thick-.6;return max(d,z*.62);}
vec3 body(vec2 p){vec2 q=p/uH;float r=length(q);
vec3 tl=mix(vec3(.86,.80,1.),vec3(.43,.33,.90),smoothstep(.05,.85,r)),tr=mix(vec3(.66,.80,1.),vec3(.25,.36,.93),smoothstep(.1,.9,r));
vec3 br=mix(vec3(.36,.36,.98),vec3(.16,.13,.80),smoothstep(.05,.7,r)),bl=mix(vec3(.38,.36,.95),vec3(.58,.48,.98),smoothstep(.1,.9,r));
float sx=smoothstep(-.02,.02,q.x),sy=smoothstep(-.02,.02,q.y);
vec3 c=mix(mix(bl,br,sx),mix(tl,tr,sx),sy);
float i=inner(p,uH);float in1=smoothstep(uPx,-uPx,i);
vec3 ic=mix(mix(vec3(.62,.84,1.),vec3(.70,.72,1.),sx),mix(vec3(.93,.88,1.),vec3(1.,.95,1.),sx),sy);
c=mix(c,ic,in1*mix(.62,.12,smoothstep(.05,.7,r)));
float ax=min(abs(q.x),abs(q.y));c+=vec3(.75,.78,1.)*exp(-ax*46.)*.55*smoothstep(1.02,.2,r);
c+=vec3(.8,.82,1.)*exp(-abs(i)/(uPx*1.6))*.32;
return c;}
void main(){vec2 f=(gl_FragCoord.xy-uC)/1.;vec3 o=uRot*vec3(f,0.),dir=uRot*vec3(0.,0.,-1.);
float far=length(uH)+uDeep+8.;float t=-far,hit=0.,near=1e5;vec3 p;float small=min(uH.x,uH.y);
if(small>1.2){for(int i=0;i<64;i++){p=o+dir*t;float d=solid(p);near=min(near,d);if(d<.35){hit=1.;break;}t+=max(d*.72,.3);if(t>far)break;}}
vec4 col=vec4(0.);
float cover=hit>0.?1.:clamp(1.-near/uPx*.8,0.,1.);
if(hit<.5)p=o+dir*(-o.z*0.);
if(cover>0.){vec2 e=vec2(max(1.,small*.012),0.);
vec3 n=normalize(vec3(solid(p+e.xyy)-solid(p-e.xyy),solid(p+e.yxy)-solid(p-e.yxy),solid(p+e.yyx)-solid(p-e.yyx)));
vec3 w=n*uRot;w=vec3(dot(uRot[0],n),dot(uRot[1],n),dot(uRot[2],n));
float d=flat2(p.xy);
vec3 L=normalize(vec3(uLight,.75));float dif=.5+.5*dot(w,L);
vec3 h=normalize(L+vec3(0.,0.,1.));float sp=pow(max(dot(w,h),0.),70.),sp2=pow(max(dot(w,normalize(vec3(-.6,.75,.55))),0.),18.);
float fr=pow(1.-clamp(w.z,0.,1.),2.5);
vec3 b=body(p.xy);
b*=mix(.66,1.0,dif);b=mix(b,vec3(.93,.94,1.),fr*.42);b+=vec3(1.)*sp*.5+vec3(.62,.70,1.)*sp2*.08;
b=mix(b,vec3(1.,.98,1.),smoothstep(-uPx*2.6,-uPx*.3,d)*.72);
vec3 g=uCol.rgb*mix(.9,1.06,dif)+vec3(1.)*sp*.10+fr*.06;
g=mix(g,min(g*1.35+.10,vec3(1.)),smoothstep(-uPx*1.8,-uPx*.3,d)*.8);
if(uKind<.5&&(uA>3.5&&uA<4.5||uB>3.5&&uB<4.5)){float k=(uA>3.5&&uA<4.5)?((uB>3.5&&uB<4.5)?1.:1.-uT):uT;vec2 q=p.xy;float cr=abs(q.y-(uH.y-abs(abs(q.x)-uH.x)*uH.y/uH.x*1.12));float un=smoothstep(uPx*1.4,0.,cr/1.3)*step(-uH.y*.12,q.y);g=mix(g,vec3(.30,.30,.62),un*k*.75);g*=mix(1.,.94,k*step(q.y,uH.y-(uH.x-abs(q.x))*uH.y/uH.x*1.12));}
vec3 c=mix(g,b,uKind);float a=mix(uCol.a,1.,uKind)*cover;col=vec4(c*a,a);}
if(uBeam.x>0.||uBeam.y>0.){float big=length(uH)*.0;vec2 l=vec2(uBeam.y>0.?abs(f.x)/uBeam.y:2.,uBeam.x>0.?abs(f.y)/uBeam.x:2.);
float tv=max(uPx*.55,small*.16*exp(-max(abs(f.y)-small*.82,0.)/(small*.42)));float th=max(uPx*.55,small*.16*exp(-max(abs(f.x)-small*.82,0.)/(small*.42)));
float v=smoothstep(tv+uPx*.5,tv-uPx*.5,abs(f.x))*step(l.y,1.),hh=smoothstep(th+uPx*.5,th-uPx*.5,abs(f.y))*step(l.x,1.);
float m=max(v,hh);vec3 lc=mix(vec3(.45,.42,.96),vec3(.80,.80,1.),.5+.5*sign(f.x+f.y)*.3);col=col+vec4(lc*m,m)*(1.-col.a);}
gl_FragColor=col*uAlpha;}`;
  return class {
    constructor(canvas) {
      const g = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'high-performance' });
      if (!g) throw new Error('no webgl');
      Object.assign(this, { canvas, g, dirty: false }); this.start(); this.size();
      canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
      canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.start(); this.size(); canvas.dispatchEvent(new Event('back')); });
    }
    start() {
      const { g } = this, p = g.createProgram();
      for (const [t, s] of [[g.VERTEX_SHADER, VERT], [g.FRAGMENT_SHADER, FRAG]]) {
        const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x);
        if (!g.getShaderParameter(x, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(x));
        g.attachShader(p, x);
      }
      g.linkProgram(p); g.useProgram(p);
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW);
      g.enableVertexAttribArray(0); g.bindAttribLocation(p, 0, 'p'); g.vertexAttribPointer(g.getAttribLocation(p, 'p'), 2, g.FLOAT, false, 0, 0);
      this.u = new Proxy({}, { get: (all, n) => (all[n] ??= g.getUniformLocation(p, n)) });
    }
    size() {
      this.dpr = Math.min(devicePixelRatio || 1, innerWidth < 720 ? 2 : 1.5, 2);
      if (devicePixelRatio === 1) this.dpr = 1.5;
      this.w = innerWidth; this.h = innerHeight;
      this.canvas.width = Math.round(this.w * this.dpr); this.canvas.height = Math.round(this.h * this.dpr);
    }
    clear() { if (this.dirty) { const g = this.g; g.disable(g.SCISSOR_TEST); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); this.dirty = false; } }
    draw(s) {
      if (this.lost) return;
      this.clear();
      if (s.alpha <= .004) return; const low = s.cut || s.cut2;
      const { g, u, dpr } = this, H = this.canvas.height, W = this.canvas.width;
      const hw = s.hw * dpr, hh = s.hh * dpr, deep = (s.deep ?? 0) * dpr, cx = s.x * dpr, cy = H - s.y * dpr;
      const turned = Math.abs(s.rx || 0) + Math.abs(s.ry || 0) + Math.abs(s.rz || 0) > .001;
      const ex = (turned ? Math.hypot(hw, hh) : hw) + deep + 6, ey = (turned ? Math.hypot(hw, hh) : hh) + deep + 6;
      const bx = Math.max(ex, (s.bh || 0) * dpr), by = Math.max(ey, (s.bv || 0) * dpr);
      const x0 = Math.max(0, Math.floor(cx - bx)), y0 = Math.max(0, Math.floor(cy - by), low ? Math.round(H - low * dpr) : 0), x1 = Math.min(W, Math.ceil(cx + bx)), y1 = Math.min(H, Math.ceil(cy + by));
      if (x1 <= x0 || y1 <= y0) return;
      const [a, b, c] = [s.rx || 0, s.ry || 0, s.rz || 0], [sa, ca, sb, cb, sc, cc] = [Math.sin(a), Math.cos(a), Math.sin(b), Math.cos(b), Math.sin(c), Math.cos(c)];
      const m = [cb * cc, -cb * sc, sb, sa * sb * cc + ca * sc, -sa * sb * sc + ca * cc, -sa * cb, -ca * sb * cc + sa * sc, ca * sb * sc + sa * cc, ca * cb];
      g.viewport(0, 0, W, H); g.enable(g.SCISSOR_TEST); g.scissor(x0, y0, x1 - x0, y1 - y0);
      g.uniform2f(u.uC, cx, cy); g.uniform2f(u.uH, Math.max(hw, .5), Math.max(hh, .5)); g.uniform1f(u.uPx, dpr);
      g.uniform1f(u.uA, SHAPES[s.a]); g.uniform1f(u.uB, SHAPES[s.b]); g.uniform1f(u.uT, s.t); g.uniform1f(u.uRad, (s.r || 0) * dpr);
      g.uniform1f(u.uDeep, deep); g.uniform1f(u.uKind, s.kind); g.uniform1f(u.uAlpha, s.alpha);
      g.uniform2f(u.uBeam, (s.bv || 0) * dpr, (s.bh || 0) * dpr); g.uniform4fv(u.uCol, s.col); g.uniform2f(u.uLight, s.lx ?? -.5, s.ly ?? .7);
      g.uniformMatrix3fv(u.uRot, false, new Float32Array(m)); g.drawArrays(g.TRIANGLES, 0, 3);
      this.dirty = true;
    }
  };
})();
