import { useEffect, useRef } from "react";

/**
 * Lightweight WebGL fallback for the hero — a slowly rotating wireframe icosahedron
 * with a floating gold shard. Swap this component for <Spline scene="..."/>
 * once the Spline scene URL is ready.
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
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

      // Wireframe orb
      const geo = new THREE.IcosahedronGeometry(1.85, 3);
      const wire = new THREE.WireframeGeometry(geo);
      const mat = new THREE.LineBasicMaterial({ color: 0xe8e4d8, transparent: true, opacity: 0.28 });
      const mesh = new THREE.LineSegments(wire, mat);
      scene.add(mesh);

      // Inner solid subtle
      const innerGeo = new THREE.IcosahedronGeometry(1.15, 1);
      const innerMat = new THREE.MeshBasicMaterial({ color: 0x131210, transparent: true, opacity: 0.9 });
      const inner = new THREE.Mesh(innerGeo, innerMat);
      scene.add(inner);

      // Gold shard (octahedron)
      const shardGeo = new THREE.OctahedronGeometry(0.42, 0);
      const shardMat = new THREE.MeshBasicMaterial({ color: 0xfed130 });
      const shard = new THREE.Mesh(shardGeo, shardMat);
      shard.position.set(1.4, 0.6, 0.6);
      scene.add(shard);

      // Tiny particles
      const particleGeo = new THREE.BufferGeometry();
      const particleCount = 260;
      const positions = new Float32Array(particleCount * 3);
      for (let i = 0; i < particleCount; i++) {
        const r = 3.2 + Math.random() * 1.5;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
        positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
        positions[i * 3 + 2] = r * Math.cos(phi);
      }
      particleGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
      const particleMat = new THREE.PointsMaterial({ color: 0xe8e4d8, size: 0.018, transparent: true, opacity: 0.6 });
      const particles = new THREE.Points(particleGeo, particleMat);
      scene.add(particles);

      // Pull the camera back on narrow (portrait) canvases so the shard,
      // which drifts out to x≈2, never gets clipped at the edge.
      const SHARD_REACH = 2.1;
      const SHARD_DEPTH = 0.6;
      const halfFovTan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      let baseZ = 6.4;
      const fit = () => {
        const w = canvas.clientWidth || 1;
        const h = canvas.clientHeight || 1;
        camera.aspect = w / h;
        baseZ = Math.max(6.4, SHARD_DEPTH + SHARD_REACH / (halfFovTan * camera.aspect));
        camera.position.z = baseZ;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
      };
      fit();

      // Pointer parallax
      let px = 0;
      let py = 0;
      const onPointer = (e: PointerEvent) => {
        const rect = canvas.getBoundingClientRect();
        px = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        py = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      };

      const start = performance.now();
      let raf: number | undefined;
      const renderFrame = (t: number) => {
        mesh.rotation.y = t * 0.16;
        mesh.rotation.x = t * 0.08;
        inner.rotation.y = -t * 0.24;
        inner.rotation.z = t * 0.1;
        particles.rotation.y = t * 0.04;
        shard.rotation.x = t * 0.9;
        shard.rotation.y = t * 1.2;
        shard.position.x = 1.4 + Math.sin(t * 0.7) * 0.15;
        shard.position.y = 0.6 + Math.cos(t * 0.9) * 0.2;

        camera.position.x += (px * 0.55 - camera.position.x) * 0.04;
        camera.position.y += (-py * 0.35 - camera.position.y) * 0.04;
        camera.lookAt(0, 0, 0);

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
        [geo, wire, innerGeo, shardGeo, particleGeo].forEach((g) => g.dispose());
        [mat, innerMat, shardMat, particleMat].forEach((m) => m.dispose());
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
