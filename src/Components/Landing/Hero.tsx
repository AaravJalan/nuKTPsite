import { useEffect, useRef, useState } from "react";

import Logo from "@images/Branding/Logo.png";
import { getPortalSessionHint } from "../../utils/portalSessionHint";
import { landingNavigation as navigation } from "./navigation";

export default function Hero(props: { maintenance: boolean }) {
  const [activeSection, setActiveSection] = useState("");
  const [hasSessionHint, setHasSessionHint] = useState(() => Boolean(getPortalSessionHint()));
  const header = useRef<HTMLElement>(null);
  const sectionLinks = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncHint = () => setHasSessionHint(Boolean(getPortalSessionHint()));
    window.addEventListener("storage", syncHint);
    return () => window.removeEventListener("storage", syncHint);
  }, []);

  useEffect(() => {
    const bar = header.current;
    if (!bar) return;
    const sections = navigation.map(item => document.getElementById(item.href.slice(1)));
    let stops: number[] = [];
    let active = -1;
    const update = () => {
      // Ignore small trackpad reversals around a section boundary.
      const y = window.scrollY;
      let next = active;
      while (next + 1 < stops.length && y >= stops[next + 1]) next++;
      while (next >= 0 && y < stops[next] - 12) next--;
      if (active === next) return;
      active = next;
      setActiveSection(navigation[active]?.href ?? "");
    };
    const measure = () => {
      const threshold = bar.offsetHeight + 160;
      stops = sections.map(section => section
        ? section.getBoundingClientRect().top + window.scrollY - threshold
        : Infinity);
      update();
    };
    // Only read layout when the header, hero or section sizes change.
    const observer = new ResizeObserver(measure);
    observer.observe(bar);
    document.querySelectorAll(".ktp-landing .studio-hero, .ktp-landing .studio-section")
      .forEach(element => observer.observe(element));
    measure();
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
    };
  }, []);

  useEffect(() => {
    const container = sectionLinks.current;
    const active = container?.querySelector<HTMLAnchorElement>(
      '[aria-current="location"]',
    );
    if (container && container.scrollWidth > container.clientWidth) {
      container.scrollTo({
        left: active
          ? container.scrollLeft + active.getBoundingClientRect().left
            - container.getBoundingClientRect().left
            - (container.clientWidth - active.offsetWidth) / 2
          : 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "instant"
          : "smooth",
      });
    }
  }, [activeSection]);

  const navigateToSection = (
    event: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    const section = document.getElementById(href.slice(1));
    if (!section) return;
    event.preventDefault();
    history.replaceState(null, "", href);
    section.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  };
  const portalHref = props.maintenance ? "/maintenance" : hasSessionHint ? "/member" : "/signup";
  return (
    <>
      <header ref={header} className="studio-header">
        <nav className="studio-nav" aria-label="Global">
          <a href="#top" className="studio-logo">
            <span className="sr-only">KTPNU</span>
            <img src={Logo} alt="KTP Logo" />
          </a>
          <div className="studio-links" ref={sectionLinks}>
            {navigation.map((item) => (
              <a
                key={item.name}
                href={item.href}
                aria-current={
                  activeSection === item.href ? "location" : undefined
                }
                onClick={(event) => navigateToSection(event, item.href)}
              >
                {item.name}
              </a>
            ))}
          </div>
          <a className="studio-portal" href={portalHref}>
            Member Portal
          </a>
        </nav>
      </header>
      <section className="studio-hero ascii-hero">
        <div className="ascii-opening">
          <iframe title="Kappa Theta Pi winter rush countdown" src={`${import.meta.env.BASE_URL.replace(/\/$/, "")}/ascii-preview/index.html?scene=space`} />
        </div>
      </section>
    </>
  );
}
