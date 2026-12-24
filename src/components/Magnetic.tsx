import { useEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";

/** Pulls its content slightly toward a fine pointer. Does nothing on touch or with reduced motion. */
export default function Magnetic({ children }: { children: ReactNode }) {
  const wrap = useRef<HTMLSpanElement>(null);
  const inner = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = wrap.current;
    const content = inner.current;
    if (!el || !content || !window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const x = gsap.quickTo(content, "x", { duration: 0.5, ease: "power3" });
    const y = gsap.quickTo(content, "y", { duration: 0.5, ease: "power3" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      x((e.clientX - r.left - r.width / 2) * 0.22);
      y((e.clientY - r.top - r.height / 2) * 0.3);
    };
    const leave = () => {
      x(0);
      y(0);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
      gsap.killTweensOf(content);
    };
  }, []);

  return (
    <span ref={wrap} className="inline-flex">
      <span ref={inner} className="inline-flex">{children}</span>
    </span>
  );
}
