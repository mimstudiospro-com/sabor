import { useEffect, useRef, useState, type ReactNode } from "react";

/** Scroll reveal, once only. Visible by default (SSR/no-JS/reduced-motion
 *  safe); only below-fold content is hidden, then eased in on entry.
 *  Transform/opacity only — mim-forge motion pattern (140/200/260ms). */
export default function Reveal({
  children,
  delay = 0,
  className = "",
}: {
  children: ReactNode;
  delay?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"idle" | "hidden" | "in">("idle");

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.92) return;
    setState("hidden");
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setState("in");
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`reveal ${state === "hidden" ? "reveal-hidden" : ""} ${state === "in" ? "reveal-in" : ""} ${className}`}
      style={{ transitionDelay: `${Math.min(delay, 260)}ms` }}
    >
      {children}
    </div>
  );
}
