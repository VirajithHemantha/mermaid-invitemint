import { useEffect, useRef } from 'react';
import { reduced, tune } from '../motion';

const VERT = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
/** Sun rays from the surface and rippling caustics, as one soft see-through layer of light. */
const FRAG = `precision highp float;
uniform vec2 r; uniform float t, s;
float caustic(vec2 u, float tm){
  vec2 p = mod(u*6.28318, 6.28318) - 250.; vec2 i = p; float c = 1.;
  for(int n=0;n<4;n++){ float f = tm*(1.-(3.5/float(n+1)));
    i = p + vec2(cos(f-i.x)+sin(f+i.y), sin(f-i.y)+cos(f+i.x));
    c += 1./length(vec2(p.x/(sin(i.x+f)/.005), p.y/(cos(i.y+f)/.005))); }
  c = 1.17 - pow(c/4., 1.4); return clamp(pow(abs(c), 8.), 0., 1.);
}
void main(){
  vec2 uv = gl_FragCoord.xy/r; float asp = r.x/r.y, d = 1.-uv.y;
  float floorA = smoothstep(.5, 0., uv.y), z = 1./(.32+d*.95);
  vec2 q = vec2((uv.x-.5)*asp*z*1.5, z*1.9 + s*.35);
  float c = caustic(q, t*.42+23.) * (.1 + .62*floorA);
  vec2 o = uv - vec2(.56+.03*sin(t*.11), 1.12); o.x *= asp; float a = atan(o.x, -o.y), l = length(o);
  float ray = .5+.5*sin(a*17.+t*.23) ; ray *= .55+.45*sin(a*31.-t*.31+1.7); ray += .35*pow(.5+.5*sin(a*47.+t*.17), 3.);
  ray *= smoothstep(1.15, .1, l) * smoothstep(1.15, .25, abs(a));
  float A = clamp(c*.55 + max(ray,0.)*.3, 0., .75);
  gl_FragColor = vec4(vec3(1., .985, .92)*A, A);
}`;

export function Light() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, gl = cv.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true, powerPreference: 'low-power' });
    if (!gl) { cv.classList.add('no-gl'); return; }
    let raf = 0, last = 0, ready = false, prog: WebGLProgram, U: (WebGLUniformLocation | null)[] = [];
    const para = gl.getExtension('KHR_parallel_shader_compile');
    // the driver compiles in the background; asking for the result too early would freeze the page
    const build = () => {
      ready = false;
      prog = gl.createProgram()!;
      for (const [k, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) { const sh = gl.createShader(k)!; gl.shaderSource(sh, src); gl.compileShader(sh); gl.attachShader(prog, sh); }
      gl.linkProgram(prog);
    };
    const finish = () => {
      if (para && !gl.getProgramParameter(prog, para.COMPLETION_STATUS_KHR)) return false;
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { cv.classList.add('no-gl'); return false; }
      gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'p'), 2, gl.FLOAT, false, 0, 0);
      U = ['r', 't', 's'].map((n) => gl.getUniformLocation(prog, n));
      return (ready = true);
    };
    build();
    const size = () => { const k = Math.min(tune.lite ? 0.3 : 0.5, 420 / cv.clientWidth); cv.width = cv.clientWidth * k; cv.height = cv.clientHeight * k; gl.viewport(0, 0, cv.width, cv.height); };
    const draw = (now: number) => {
      if (!reduced || !ready) raf = requestAnimationFrame(draw);
      if (cv.classList.contains('no-gl')) { cancelAnimationFrame(raf); return; }
      if (!ready && !finish()) return;
      if (now - last < (tune.lite ? 60 : 32) && !reduced) return; last = now;
      gl.uniform2f(U[0], cv.width, cv.height); gl.uniform1f(U[1], (now / 1000) % 3600); gl.uniform1f(U[2], scrollY / innerHeight);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden) raf = requestAnimationFrame(draw); };
    const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(raf); }, back = () => { build(); size(); vis(); };
    const re = () => { size(); if (reduced) vis(); };
    size(); vis();
    addEventListener('resize', re); document.addEventListener('visibilitychange', vis);
    cv.addEventListener('webglcontextlost', lost); cv.addEventListener('webglcontextrestored', back);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', re); document.removeEventListener('visibilitychange', vis); cv.removeEventListener('webglcontextlost', lost); cv.removeEventListener('webglcontextrestored', back); };
  }, []);
  return <canvas ref={ref} className="light" aria-hidden="true" />;
}
