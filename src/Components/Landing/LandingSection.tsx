import { useRef, type ComponentPropsWithoutRef, type ReactNode } from "react";
import { useInView } from "framer-motion";
import useWorldParallax from "./useWorldParallax";

type Props = ComponentPropsWithoutRef<"section"> & { scenery: ReactNode };

export default function LandingSection({ scenery, children, ...props }: Props) {
  const section = useRef<HTMLElement>(null);
  // Keep content and anchor positions stable. Only the absolute artwork mounts late.
  const ready = useInView(section, { once: true, margin: "600px 0px" });
  // Edge contact alone counts as an intersection at the bottom of the hero.
  const visible = useInView(section, { margin: "-1px 0px" });
  useWorldParallax(section, ready && visible);

  return (
    <section {...props} ref={section} data-section-active={visible}>
      {ready && scenery}
      {children}
    </section>
  );
}
