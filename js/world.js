/* Living paintings. Every layer is cut from the original artwork; nothing is redrawn. */
export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const ease = t => t * t * (3 - 2 * t);
export const seg = (p, a, b) => ease(clamp((p - a) / (b - a)));

const VS = `#version 300 es
in vec2 a; uniform vec4 uRect; uniform vec2 uRes; uniform float uRot,uBend,uPh; out vec2 v;
void main(){ v=a; vec2 p=(a-.5)*uRect.zw; p.y+=sin(a.x*4.2-uPh)*uBend*uRect.w*(.25+a.x);
 float c=cos(uRot),s=sin(uRot); p=vec2(p.x*c-p.y*s,p.x*s+p.y*c)+uRect.xy;
 gl_Position=vec4(p.x/uRes.x*2.-1.,1.-p.y/uRes.y*2.,0,1);} `;
const FS = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D t; uniform vec2 uRes,uMouse; uniform vec3 uClip;
uniform float uMode,uTime,uWave,uRays,uDim,uAlpha,uDpr;
float h(float n){return fract(sin(n*91.7)*4375.5);} 
float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);} 
void main(){ vec2 px=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y); float cov=1.,ring=0.;
 if(uClip.z>=0.){ float d=length(px-uClip.xy)-uClip.z; cov=1.-smoothstep(-1.,1.,d); ring=smoothstep(-9.*uDpr,-8.*uDpr,d)*step(uClip.z*.0+1.,uClip.z); if(cov<=0.)discard; }
 vec2 uv=v; vec4 c;
 if(uMode<.5){ vec2 q=(v-vec2(.5,.45))*vec2(1.,.9); float near=smoothstep(.16,.62,length(q));
  uv-=uMouse*vec2(.011,.014)*near; uv=(uv-.5)*(1.-.0+.0)+.5;
  uv+=uWave*vec2(sin(v.y*26.+uTime*1.1)+sin(v.y*11.-uTime*.7),cos(v.x*21.+uTime*.9))*.0011;
  uv=clamp(uv,.002,.998); c=vec4(texture(t,uv).rgb,1.);
  if(uRays>0.){ vec2 s=px/uRes-vec2(.52,-.35); float an=atan(s.x,s.y); float r=n1(an*17.+uTime*.16)*n1(an*31.-uTime*.23); r=smoothstep(.2,.85,r)*exp(-length(s)*1.15); c.rgb+=vec3(.55,.95,.9)*r*uRays; }
  vec2 g=px/uRes-.5; c.rgb*=1.-dot(g,g)*.55; c.rgb*=1.-smoothstep(.55,1.05,px.y/uRes.y)*.42*uDim; }
 else { if(uMode>1.5)uv.x+=sin(v.y*14.+uTime*1.4)*.0016; c=texture(t,uv); c*=uAlpha; }
 c.rgb=mix(c.rgb,vec3(1.,.96,.86)*c.a,ring*(uMode<.5?1.:0.)); o=c*cov; }`;

export class World {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl2');
    this.c = canvas; this.tex = {};
    const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = this.p = gl.createProgram();
    gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    this.u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; this.u[n] = gl.getUniformLocation(p, n); }
    const N = 20, v = []; for (let i = 0; i <= N; i++) v.push(i / N, 0, i / N, 1);
    this.n = v.length / 2; gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    const l = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    this.size();
  }
  size() {
    const d = this.dpr = Math.min(devicePixelRatio || 1, 1.75), w = Math.round(this.c.clientWidth * d), h = Math.round(this.c.clientHeight * d);
    if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; }
    this.W = w; this.H = h; this.gl.viewport(0, 0, w, h);
  }
  put(name, src) {
    const gl = this.gl, t = this.tex[name] || (this.tex[name] = gl.createTexture());
    gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
  }
  async load(name, url) { for (let n = 0; ; n++) try { const i = new Image(); i.src = n ? `${url}?${n}` : url; await i.decode(); return this.put(name, i); } catch (e) { if (n > 1) throw e; await new Promise(r => setTimeout(r, 700 * (n + 1))); } }
  quad(name, x, y, w, h, o = {}) {
    const { gl, u } = this; if (!this.tex[name]) return;
    gl.bindTexture(gl.TEXTURE_2D, this.tex[name]);
    gl.uniform4f(u.uRect, x + w / 2, y + h / 2, w, h); gl.uniform1f(u.uRot, o.rot || 0); gl.uniform1f(u.uBend, o.bend || 0); gl.uniform1f(u.uPh, o.ph || 0);
    gl.uniform1f(u.uMode, o.mode ?? 1); gl.uniform1f(u.uAlpha, o.alpha ?? 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.n);
  }
  /* s: scene {key,size,layers,wave,rays,dim}. v: {zoom,fx,fy,clip,mid} in painting pixels. */
  scene(s, v, t, m) {
    const { gl, u, W, H } = this, [w, h] = s.size, k = Math.max(W / w, H / h) * 1.045 * v.zoom;
    const ox = clamp(W / 2 - v.fx * k, W - w * k, 0), oy = clamp(H / 2 - v.fy * k, H - h * k, 0);
    gl.uniform2f(u.uRes, W, H); gl.uniform2f(u.uMouse, m.x, m.y); gl.uniform1f(u.uTime, t); gl.uniform1f(u.uWave, s.wave || 0); gl.uniform1f(u.uRays, s.rays || 0); gl.uniform1f(u.uDim, s.dim ?? 1); gl.uniform1f(u.uDpr, this.dpr);
    gl.uniform3f(u.uClip, ...(v.clip || [0, 0, -1]));
    this.quad(s.key + '-bg', ox, oy, w * k, h * k, { mode: 0 });
    const order = Object.keys(s.layers), mid = v.mid ?? -1;
    order.forEach((n, i) => {
      if (i === mid && v.text) v.text();
      const [x, y, lw, lh] = s.layers[n], a = s.act?.[n] || {}, f = a.f ? a.f(t, v.p || 0) : {}, d = (a.d ?? 1) * W * .007;
      this.quad(s.key + '-' + n, ox + (x + (f.x || 0)) * k - m.x * d, oy + (y + (f.y || 0)) * k - m.y * d, lw * k, lh * k, { rot: f.r || 0, bend: a.bend || 0, ph: t * (a.sp || 3) + i });
    });
    if (mid >= order.length && v.text) v.text();
    return p => [ox + p[0] * k, oy + p[1] * k];
  }
}
