import { useEffect, useRef } from "react";
import * as THREE from "three";
import { useThemeStore, WALLPAPER_PRESETS } from "../kernel/useThemeStore";

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  precision mediump float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uMouse;
  uniform vec2 uResolution;
  uniform vec3 uColorBg;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uColorAccent;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p = rot * p * 2.03 + vec2(1.7, 9.2);
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(uResolution.y, 1.0);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0) * 0.20;

    float t = uTime * 0.08;
    vec2 q = vec2(
      fbm(p * 1.3 + vec2(0.0, t) + m),
      fbm(p * 1.3 + vec2(4.2, -t * 0.7))
    );
    vec2 r = vec2(
      fbm(p * 1.55 + 1.35 * q + vec2(1.7, 3.2) + t * 0.5),
      fbm(p * 1.55 + 1.35 * q + vec2(8.3, 2.8) - t * 0.4)
    );

    float flow = fbm(p * 1.2 + 1.05 * r);
    float ribbon = smoothstep(0.28, 0.78, sin(p.x * 2.1 + r.x * 2.6 + t) * 0.5 + 0.5);

    vec3 col = uColorBg;
    col = mix(col, uColorA, smoothstep(0.22, 0.85, flow) * 0.62);
    col = mix(col, uColorB, smoothstep(0.35, 0.92, q.y) * 0.42);
    col += uColorAccent * ribbon * pow(smoothstep(0.3, 1.0, r.x), 2.0) * 0.22;

    float vig = 1.0 - smoothstep(0.45, 1.35, length((uv - 0.5) * vec2(1.2, 1.0)));
    col = mix(uColorBg, col, mix(0.65, 1.0, vig));

    gl_FragColor = vec4(col, 1.0);
  }
`;

interface ShaderPalette {
  bg: THREE.Color;
  a: THREE.Color;
  b: THREE.Color;
  accent: THREE.Color;
}

function buildPalette(
  wallpaperPreset: string,
  theme: "dark_sapphire" | "light_clean",
): ShaderPalette {
  const def =
    WALLPAPER_PRESETS.find((w) => w.id === wallpaperPreset) ?? WALLPAPER_PRESETS[0];
  const src = theme === "dark_sapphire" ? def.dark : def.light;
  return {
    bg: new THREE.Color(src.bg),
    a: new THREE.Color(src.a),
    b: new THREE.Color(src.b),
    accent: new THREE.Color(src.accent),
  };
}

function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    if (!ext) return false;
    const raw = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? "");
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(raw);
  } catch {
    return false;
  }
}

export function AmbientWallpaperCanvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const theme = useThemeStore((s) => s.theme);
  const wallpaperPreset = useThemeStore((s) => s.wallpaperPreset);
  const reducedMotion = useThemeStore((s) => s.reducedMotion);

  const targetPaletteRef = useRef<ShaderPalette>(
    buildPalette(wallpaperPreset, theme),
  );
  const reducedRef = useRef(reducedMotion);

  useEffect(() => {
    targetPaletteRef.current = buildPalette(wallpaperPreset, theme);
  }, [wallpaperPreset, theme]);

  useEffect(() => {
    reducedRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: false,
        alpha: false,
        powerPreference: "low-power",
      });
    } catch {
      return;
    }

    const isSoftwareGl = detectSoftwareWebGL(renderer);
    // Hard cap DPR at 1x for crisp low-overhead glass compositing
    renderer.setPixelRatio(1);
    renderer.setSize(window.innerWidth, window.innerHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const initial = targetPaletteRef.current;
    const uniforms = {
      uTime: { value: 0 },
      uMouse: { value: new THREE.Vector2(0.5, 0.5) },
      uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
      uColorBg: { value: initial.bg.clone() },
      uColorA: { value: initial.a.clone() },
      uColorB: { value: initial.b.clone() },
      uColorAccent: { value: initial.accent.clone() },
    };

    const geometry = new THREE.PlaneGeometry(2, 2);
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthWrite: false,
      depthTest: false,
    });
    const quad = new THREE.Mesh(geometry, material);
    scene.add(quad);

    const mouseTarget = new THREE.Vector2(0.5, 0.5);
    const onPointerMove = (e: PointerEvent) => {
      if (document.documentElement.getAttribute("data-os-dragging") === "true") return;
      mouseTarget.set(
        e.clientX / Math.max(window.innerWidth, 1),
        1 - e.clientY / Math.max(window.innerHeight, 1),
      );
    };

    const onResize = () => {
      const w = window.innerWidth;
      const h = window.innerHeight;
      renderer.setPixelRatio(1);
      renderer.setSize(w, h);
      uniforms.uResolution.value.set(w, h);
      renderer.render(scene, camera);
    };

    // Initial first paint immediately
    renderer.render(scene, camera);

    const frameIntervalMs = isSoftwareGl ? 90 : 33; // ~30fps hardware cap, ~11fps software fallback
    let rafId = 0;
    let lastTime = performance.now();
    let lastRender = lastTime;
    let elapsed = 0;
    let disposed = false;

    const tick = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(tick);

      // Pause WebGL shader ticks when hidden or while dragging/resizing any OS window
      if (
        document.hidden ||
        document.documentElement.getAttribute("data-os-dragging") === "true"
      ) {
        lastTime = now;
        return;
      }

      if (now - lastRender < frameIntervalMs) return;
      lastRender = now;

      const dt = Math.min((now - lastTime) / 1000, 0.08);
      lastTime = now;
      if (!reducedRef.current) {
        elapsed += dt;
      }

      uniforms.uTime.value = elapsed;
      uniforms.uMouse.value.lerp(mouseTarget, 0.05);

      const p = targetPaletteRef.current;
      uniforms.uColorBg.value.lerp(p.bg, 0.1);
      uniforms.uColorA.value.lerp(p.a, 0.1);
      uniforms.uColorB.value.lerp(p.b, 0.1);
      uniforms.uColorAccent.value.lerp(p.accent, 0.1);

      renderer.render(scene, camera);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("resize", onResize);
    rafId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("resize", onResize);
      geometry.dispose();
      material.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none"
    />
  );
}
