"use client";

import { useEffect, useRef } from "react";

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`;

/*
 * A single volumetric light source just off-frame, drifting haze, deep
 * carbon base with a faint ember cast at the light's core. Pointer shifts
 * the light a few degrees; scroll pulls exposure down as the hero leaves.
 */
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform float uScroll;
out vec4 outColor;

float hash(vec2 v) { return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }

float noise(vec2 v) {
  vec2 i = floor(v), f = fract(v);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}

float fbm(vec2 v) {
  float s = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) {
    s += a * noise(v);
    v = v * 2.03 + vec2(11.7, 5.3);
    a *= 0.5;
  }
  return s;
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 asp = vec2(uRes.x / uRes.y, 1.0);
  vec2 q = uv * asp;

  // Light source above the top-right corner, nudged by the pointer.
  vec2 light = vec2(asp.x * 0.82, 1.18) + uPointer * 0.06;
  vec2 toLight = q - light;
  float dist = length(toLight);

  // Drifting haze, denser toward the light shaft.
  float t = uTime * 0.03;
  float haze = fbm(q * 1.6 + vec2(t * 0.7, -t * 0.4));
  haze += 0.5 * fbm(q * 3.4 - vec2(t * 0.3, t * 0.55));

  // Beam: angular falloff around the light direction.
  float ang = atan(toLight.y, toLight.x);
  float beam = smoothstep(0.55, 0.0, abs(ang + 2.1)) * smoothstep(1.9, 0.2, dist);
  float glow = smoothstep(1.5, 0.0, dist);

  float exposure = (1.0 - uScroll * 0.85);
  float l = (glow * 0.34 + beam * 0.30) * (0.55 + haze * 0.55) * exposure;

  // Carbon base lifted by the light; faint ember cast near the core.
  vec3 base = vec3(0.043, 0.043, 0.047);
  vec3 cool = vec3(0.93, 0.93, 0.91);
  vec3 ember = vec3(0.886, 0.231, 0.180);
  vec3 col = base + cool * l * 0.8 + ember * pow(glow, 3.0) * 0.10 * exposure;

  // Vignette.
  float vig = smoothstep(1.35, 0.35, distance(uv, vec2(0.5, 0.45)));
  col *= mix(0.72, 1.0, vig);

  outColor = vec4(col, 1.0);
}
`;

export default function HeroCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false });
    if (!gl) return;

    // Software rasterizers (SwiftShader, llvmpipe) turn every frame into a
    // long main-thread task — render a single static frame there instead.
    const dbg = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = dbg
      ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL))
      : "";
    const staticOnly = /swiftshader|llvmpipe|software/i.test(renderer);

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "uRes");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uPointer = gl.getUniformLocation(prog, "uPointer");
    const uScroll = gl.getUniformLocation(prog, "uScroll");

    let raf = 0;
    let visible = true;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    resize();

    const onPointer = (e: PointerEvent) => {
      pointer.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = -((e.clientY / window.innerHeight) * 2 - 1);
    };

    const renderFrame = (now: number) => {
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, now / 1000);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.uniform1f(uScroll, Math.min(window.scrollY / window.innerHeight, 1));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible) return;
      pointer.x += (pointer.tx - pointer.x) * 0.04;
      pointer.y += (pointer.ty - pointer.y) * 0.04;
      renderFrame(now);
    };

    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    if (staticOnly) {
      renderFrame(12);
    } else {
      raf = requestAnimationFrame(loop);
      io.observe(canvas);
      window.addEventListener("resize", resize);
      window.addEventListener("pointermove", onPointer, { passive: true });
    }

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointer);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="absolute inset-0 h-full w-full"
      style={{
        // Static fallback: shows through with reduced motion or no WebGL2.
        background:
          "radial-gradient(120% 90% at 82% -10%, var(--primitive-color-carbon-800) 0%, var(--background) 62%)",
      }}
    />
  );
}
