import { useEffect, useRef } from "react";

const POINTS = 7000;
const EVENTS = 90;

const NOISE = /* glsl */ `
  // Cheap smooth 3D noise built from layered sines
  float wave(vec3 p) {
    return sin(p.x * 1.7 + p.y * 0.9) * 0.5
         + sin(p.y * 2.3 - p.z * 1.3) * 0.3
         + sin(p.z * 2.9 + p.x * 1.1) * 0.2;
  }
`;

const SHELL_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uIntro;
  uniform float uSize;
  uniform vec3 uPointer;
  attribute float aSeed;
  varying float vGold;
  varying float vAlpha;
  ${NOISE}
  void main() {
    vec3 n = normalize(position);
    float w = wave(n * 2.2 + uTime * 0.35);
    float near = smoothstep(0.75, 1.0, dot(n, normalize(uPointer)));
    float r = 1.95 + w * 0.13 + near * 0.28;
    // Intro gathers the points; scrolling lets them drift apart again
    r += (1.0 - uIntro) * (1.5 + aSeed * 3.0) + uScroll * (0.6 + aSeed * 2.6);
    vec4 mv = modelViewMatrix * vec4(n * r, 1.0);
    float facing = normalize(normalMatrix * n).z;
    vGold = smoothstep(0.42, 0.85, w) + near * 0.9;
    vAlpha = mix(0.14, 0.95, smoothstep(-0.5, 0.9, facing)) * uIntro * (1.0 - uScroll * 0.85);
    gl_PointSize = uSize * (0.7 + aSeed * 0.6 + vGold * 0.7) / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const EVENT_VERTEX = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uIntro;
  uniform float uSize;
  attribute float aSeed;
  varying float vGold;
  varying float vAlpha;
  void main() {
    // Each event leaves the shell and is pulled into the core
    float k = fract(uTime * (0.09 + aSeed * 0.08) + aSeed * 7.0);
    float r = mix(1.95, 0.42, k * k);
    float a = k * 1.4;
    vec3 n = normalize(position);
    n.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * n.xz;
    vec4 mv = modelViewMatrix * vec4(n * r, 1.0);
    vGold = 1.0;
    vAlpha = smoothstep(0.0, 0.15, k) * (1.0 - smoothstep(0.9, 1.0, k)) * uIntro * (1.0 - uScroll);
    gl_PointSize = uSize * 2.1 / -mv.z;
    gl_Position = projectionMatrix * mv;
  }
`;

const POINT_FRAGMENT = /* glsl */ `
  varying float vGold;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5);
    float disc = 1.0 - smoothstep(0.32, 0.5, d);
    vec3 color = mix(vec3(0.72, 0.70, 0.64), vec3(0.996, 0.82, 0.19), clamp(vGold, 0.0, 1.0));
    gl_FragColor = vec4(color, disc * vAlpha);
  }
`;

/**
 * Hero visual: a living shell of data points whose events stream into a gold core,
 * the way a SIEM collects signals. It reacts to the pointer and disperses on scroll.
 */
export default function HeroScene() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    let disposed = false;
    let cleanup: (() => void) | undefined;

    (async () => {
      const THREE = await import("three");
      if (disposed || !canvasRef.current) return;

      const canvas = canvasRef.current;
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
      const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      const ratio = Math.min(window.devicePixelRatio, 2);
      renderer.setPixelRatio(ratio);

      const uniforms = {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uIntro: { value: reduceMotion ? 1 : 0 },
        uSize: { value: 1 },
        uPointer: { value: new THREE.Vector3(0.6, 0.5, 1) },
      };

      const cloud = (count: number, vertexShader: string) => {
        const position = new Float32Array(count * 3);
        const seed = new Float32Array(count);
        const golden = Math.PI * (3 - Math.sqrt(5));
        for (let i = 0; i < count; i++) {
          const y = 1 - (2 * (i + 0.5)) / count;
          const r = Math.sqrt(1 - y * y);
          position.set([Math.cos(golden * i) * r, y, Math.sin(golden * i) * r], i * 3);
          seed[i] = Math.random();
        }
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute("position", new THREE.BufferAttribute(position, 3));
        geometry.setAttribute("aSeed", new THREE.BufferAttribute(seed, 1));
        const material = new THREE.ShaderMaterial({
          uniforms,
          vertexShader,
          fragmentShader: POINT_FRAGMENT,
          transparent: true,
          depthWrite: false,
        });
        const points = new THREE.Points(geometry, material);
        points.frustumCulled = false;
        return points;
      };

      const group = new THREE.Group();
      const shell = cloud(POINTS, SHELL_VERTEX);
      const events = cloud(EVENTS, EVENT_VERTEX);
      group.add(shell, events);
      scene.add(group);

      // Faceted gold core
      const coreGeo = new THREE.IcosahedronGeometry(0.46, 0);
      const coreMat = new THREE.MeshStandardMaterial({
        color: 0xfed130,
        emissive: 0x4a3600,
        roughness: 0.35,
        metalness: 0.25,
        flatShading: true,
      });
      const core = new THREE.Mesh(coreGeo, coreMat);
      scene.add(core);
      const key = new THREE.DirectionalLight(0xffffff, 3.2);
      key.position.set(2, 3, 4);
      scene.add(key, new THREE.AmbientLight(0xffe9a8, 0.7));

      const halfFovTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const fit = () => {
        const w = canvas.clientWidth || 1;
        const h = canvas.clientHeight || 1;
        camera.aspect = w / h;
        // Keep the whole shell in frame, whichever side is shorter
        camera.position.z = 2.5 / (halfFovTan * Math.min(1, camera.aspect));
        camera.updateProjectionMatrix();
        uniforms.uSize.value = (h * ratio * 0.05) * Math.min(1, camera.aspect);
        renderer.setSize(w, h, false);
      };
      fit();

      const target = new THREE.Vector3(0.6, 0.5, 1);
      const onPointer = (e: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        target.set(
          ((e.clientX - rect.left) / rect.width - 0.5) * 2.4,
          -((e.clientY - rect.top) / rect.height - 0.5) * 2.4,
          1,
        );
      };

      const inverse = new THREE.Quaternion();
      const pointer = target.clone();
      const start = performance.now();
      let raf: number | undefined;
      const renderFrame = (time: number) => {
        uniforms.uTime.value = time;
        if (!reduceMotion) {
          uniforms.uIntro.value = 1 - Math.pow(1 - Math.min(1, time / 1.8), 3);
          const rect = canvas.getBoundingClientRect();
          const progress = Math.min(1, Math.max(0, -rect.top / rect.height));
          uniforms.uScroll.value += (progress - uniforms.uScroll.value) * 0.12;
        }
        pointer.lerp(target, 0.06);
        group.rotation.set(pointer.y * -0.18, time * 0.1 + pointer.x * 0.25, 0);
        // The shader works in the group's local space
        inverse.setFromEuler(group.rotation).invert();
        uniforms.uPointer.value.copy(pointer).applyQuaternion(inverse);
        core.rotation.set(time * 0.35, time * 0.5, 0);
        core.scale.setScalar(uniforms.uIntro.value * (1 + Math.sin(time * 1.6) * 0.04) * (1 - uniforms.uScroll.value * 0.7));
        renderer.render(scene, camera);
      };
      const tick = () => {
        renderFrame((performance.now() - start) / 1000);
        raf = requestAnimationFrame(tick);
      };
      const play = () => {
        if (raf === undefined) raf = requestAnimationFrame(tick);
      };
      const pause = () => {
        if (raf !== undefined) cancelAnimationFrame(raf);
        raf = undefined;
      };

      const onResize = () => {
        fit();
        if (reduceMotion) renderFrame(2);
      };
      window.addEventListener("resize", onResize);

      let observer: IntersectionObserver | undefined;
      if (reduceMotion) {
        // A single still frame, no animation loop
        renderFrame(2);
      } else {
        window.addEventListener("pointermove", onPointer);
        // Only animate while the hero is on screen
        observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? play() : pause()));
        observer.observe(canvas);
      }

      cleanup = () => {
        pause();
        observer?.disconnect();
        window.removeEventListener("pointermove", onPointer);
        window.removeEventListener("resize", onResize);
        for (const points of [shell, events]) {
          points.geometry.dispose();
          points.material.dispose();
        }
        coreGeo.dispose();
        coreMat.dispose();
        renderer.dispose();
      };
    })();

    return () => {
      disposed = true;
      cleanup?.();
    };
  }, []);

  return <canvas ref={canvasRef} className="w-full h-full block" aria-hidden="true" />;
}
