import { useEffect, type RefObject } from "react";
import { useReducedMotion } from "framer-motion";

/** Tall sections can be visible long before their bottom landscapes appear. */
export default function useWorldParallax(section: RefObject<HTMLElement | null>, active: boolean) {
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (!active || reducedMotion || !section.current) return;
    const landscapes = section.current.querySelectorAll<SVGSVGElement>(".pixel-world");
    const visible = new Set<SVGSVGElement>();
    let frame = 0;
    const update = () => {
      frame = 0;
      const offsets = Array.from(visible, scene => {
        const bounds = scene.getBoundingClientRect();
        const drift = (window.innerHeight / 2 - bounds.top - bounds.height / 2) * .035;
        return { scene, offset: Math.max(-28, Math.min(28, drift)) };
      });
      offsets.forEach(({ scene, offset }) => scene.style.setProperty("--world-drift", `${offset}px`));
    };
    const schedule = () => {
      if (visible.size && !frame) frame = requestAnimationFrame(update);
    };
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const scene = entry.target as SVGSVGElement;
        if (entry.isIntersecting) visible.add(scene);
        else visible.delete(scene);
        scene.dataset["worldActive"] = String(entry.isIntersecting);
      }
      schedule();
    }, { rootMargin: "160px" });
    landscapes.forEach(scene => observer.observe(scene));
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      landscapes.forEach(scene => {
        scene.style.removeProperty("--world-drift");
        delete scene.dataset["worldActive"];
      });
    };
  }, [section, active, reducedMotion]);
}
