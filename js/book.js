/* A real page-turn: each leaf is a bending sheet in 3D. */
import { clamp, lerp } from './world.js';
const H = 1.235, VS = `#version 300 es
in vec2 a; uniform mat4 uM; uniform float uP,uCurl,uZ,uShift; out vec2 v; out float l; out float gx;
void main(){ float A=-3.14159265*uP, b=uCurl*sin(3.14159265*uP); float x=a.x, s0=A-b*.5, X,Z;
 if(abs(b)<.001){X=cos(A)*x;Z=-sin(A)*x;} else {X=(sin(s0+b*x)-sin(s0))/b; Z=(cos(s0+b*x)-cos(s0))/b;}
 float f=s0+b*x; v=a; gx=x; l=dot(normalize(vec3(sin(f),0.,cos(f))),normalize(vec3(-.35,.0,1.)));
 gl_Position=uM*vec4(X+uShift,(.5-a.y)*${H},Z+uZ,1.);} `;
const FS = `#version 300 es
precision highp float; in vec2 v; in float l,gx; out vec4 o; uniform sampler2D tA,tB; uniform vec2 uAr; uniform vec2 uHas; uniform vec3 uInk; uniform float uKind;
vec3 page(sampler2D t,float ar,float has,vec2 p){ vec3 paper=vec3(.995,.985,.96); if(has<.5)return has<-.5?uInk:paper;
 float fw=2.,fh=${H}; float iw=fw*.955, ih=iw/ar; if(ih>fh*.93){ih=fh*.93;iw=ih*ar;}
 vec2 q=(p*vec2(fw,fh)-.5*vec2(fw,fh))/vec2(iw,ih)+.5; vec2 e=fwidth(q); vec2 k=smoothstep(vec2(0),e,q)*smoothstep(vec2(0),e,1.-q); return mix(paper,texture(t,clamp(q,.001,.999)).rgb,k.x*k.y); }
void main(){ if(uKind>1.5){ float d=length((v-.5)*vec2(1.,1.)); o=vec4(0.,0.,0.,.5*smoothstep(.5,.12,d)); o.rgb*=o.a; return; }
 bool fr=!gl_FrontFacing; vec3 c; if(uKind>.5){ c=vec3(.95,.93,.88)-.05*step(.5,fract(v.y*3.)); }
 else if(fr){ if(uHas.x>1.5) c=texture(tA,v).rgb; else c=page(tA,uAr.x,uHas.x,vec2(.5+v.x*.5,v.y)); } else c=page(tB,uAr.y,uHas.y,vec2(.5-v.x*.5,v.y));
 float s=abs(l); c*=mix(.62,1.03,smoothstep(.0,.95,s)); c*=1.-.34*exp(-gx*16.)*(uHas.x>1.5&&fr?0.:1.); o=vec4(c,1.); }`;
export class Book {
  constructor(canvas) {
    const gl = this.gl = canvas.getContext('webgl2', { alpha: true, antialias: true }); if (!gl) throw new Error('no webgl2');
    this.c = canvas; const sh = (k, s) => { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
    this.u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; this.u[n] = gl.getUniformLocation(p, n); }
    const N = 44, v = []; for (let i = 0; i <= N; i++) v.push(i / N, 1, i / N, 0); this.n = v.length / 2;
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.uniform1i(this.u.tA, 0); gl.uniform1i(this.u.tB, 1); this.t = []; this.size();
  }
  size() { const d = Math.min(devicePixelRatio || 1, 2), w = Math.round(this.c.clientWidth * d), h = Math.round(this.c.clientHeight * d); if (this.c.width !== w || this.c.height !== h) { this.c.width = w; this.c.height = h; } this.gl.viewport(0, 0, w, h); this.ar = w / h; }
  put(i, src, ar) { const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8); this.t[i] = { t, ar }; }
  /* turn: 0 closed .. n open at spread n-1. t[0] cover, t[1..n] spreads. */
  draw(turn, v) {
    const { gl, u } = this, n = this.t.length - 1; gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const f = 4.4, D = f * Math.max((v.wide || 2.35) / (2 * this.ar), H * .5 / (v.tall || .74));
    const cx = Math.cos(v.rx), sx = Math.sin(v.rx), cz = Math.cos(v.rz), sz = Math.sin(v.rz), cy = Math.cos(v.ry), sy = Math.sin(v.ry);
    // M = P * T * Rx * Ry * Rz
    const R = [[cy * cz, -cy * sz, sy], [cx * sz + sx * sy * cz, cx * cz - sx * sy * sz, -sx * cy], [sx * sz - cx * sy * cz, sx * cz + cx * sy * sz, cx * cy]];
    const near = .1, far = 40, A = (far + near) / (near - far), B = 2 * far * near / (near - far), P = [f / this.ar, f], T = [v.x || 0, v.y || 0, -D];
    const m = new Float32Array(16); for (let c = 0; c < 3; c++) { m[c * 4] = P[0] * R[0][c]; m[c * 4 + 1] = P[1] * R[1][c]; m[c * 4 + 2] = A * R[2][c]; m[c * 4 + 3] = -R[2][c]; }
    m[12] = P[0] * T[0]; m[13] = P[1] * T[1]; m[14] = A * T[2] + B; m[15] = -T[2]; gl.uniformMatrix4fv(u.uM, false, m);
    const open = clamp(turn), shift = lerp(-.5, 0, open); gl.uniform1f(u.uShift, shift); gl.uniform3f(u.uInk, .07, .2, .27);
    const leaf = (p, curl, z, A_, B_, hA, hB, kind = 0) => { const S = i => this.t[clamp(i, 0, n)]; gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, S(B_).t); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, S(A_).t);
      gl.uniform2f(u.uAr, S(A_).ar, S(B_).ar); gl.uniform2f(u.uHas, hA, hB); gl.uniform1f(u.uKind, kind); gl.uniform1f(u.uP, p); gl.uniform1f(u.uCurl, curl); gl.uniform1f(u.uZ, z); gl.drawArrays(gl.TRIANGLE_STRIP, 0, this.n); };
    const g = .006, base = -g * (n + 1);
    // back cover, edge pile, last page
    leaf(0, 0, base - .012, 0, 0, -1, -1); for (let i = 0; i < 4; i++) leaf(0, 0, base - .008 + i * .002, 0, 0, 1, 1, 1);
    leaf(0, 0, base, n, n, 1, 1);
    for (let i = n - 1; i >= 0; i--) { const p = clamp(turn - i), e = p * p * (3 - 2 * p), z = lerp(-g * (i + 1), -g * (n - i), e); leaf(e, i ? 1.25 : 0, z, i, i + 1, i ? 1 : 2, i ? 1 : 1); }
  }
}
