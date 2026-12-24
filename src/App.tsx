import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import {
  certifications,
  experience,
  meta,
  projects,
  stack,
  t as translations,
  type Lang,
} from "./data";
import HeroScene from "./components/HeroScene";
import LiveClock from "./components/LiveClock";
import Magnetic from "./components/Magnetic";
import ProjectVisual from "./components/ProjectVisual";

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [lang, setLang] = useState<Lang>("en");
  const [menuOpen, setMenuOpen] = useState(false);
  const t = translations[lang];
  const rootRef = useRef<HTMLDivElement>(null);
  const animatedLang = useRef<Lang>(lang);
  const active = useActiveSection();

  // Keep <html lang> in sync with the EN/ES toggle
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  // Close the mobile menu with Escape
  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [menuOpen]);

  // Lenis smooth scroll · driven by gsap.ticker so ScrollTrigger stays in sync
  useEffect(() => {
    if (prefersReducedMotion()) return;
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true, anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    const tickerCb = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tickerCb);
    gsap.ticker.lagSmoothing(0);
    // expose for programmatic scroll if needed
    (window as any).__lenis = lenis;
    return () => {
      gsap.ticker.remove(tickerCb);
      lenis.destroy();
    };
  }, []);

  // GSAP choreography
  useLayoutEffect(() => {
    const switched = animatedLang.current !== lang;
    animatedLang.current = lang;
    const root = rootRef.current;
    if (!root) return;

    const showFinal = (el: HTMLElement) => {
      el.textContent = formatCount(Number(el.dataset.to ?? "0"), el);
    };
    if (prefersReducedMotion()) {
      // No animation: show final counter values right away
      root.querySelectorAll<HTMLElement>(".count").forEach(showFinal);
      return;
    }

    // Switching language keeps what was already on screen instead of replaying it
    const seen = (el: Element) => switched && el.getBoundingClientRect().top < window.innerHeight;
    const pending = (selector: string) => gsap.utils.toArray<HTMLElement>(selector).filter((el) => !seen(el));

    const ctx = gsap.context(() => {
      if (!switched) {
        gsap
          .timeline({ defaults: { ease: "power4.out" } })
          .from(".hero-char", { yPercent: 115, rotate: 6, duration: 1.2, stagger: 0.035 }, 0.1)
          .from(".hero-overline", { y: 20, opacity: 0, duration: 0.8 }, 0.35)
          .from(".hero-role", { y: 24, opacity: 0, duration: 0.9 }, 0.7)
          .from(".hero-lede", { y: 24, opacity: 0, duration: 0.9 }, 0.8)
          .from(".hero-cta > *", { y: 20, opacity: 0, duration: 0.8, stagger: 0.08 }, 0.9)
          .from(".hero-meta > *", { y: 20, opacity: 0, duration: 0.8, stagger: 0.08 }, 1);
      }

      // Hero drifts away as the page scrolls over it
      gsap.to(".hero-copy", {
        yPercent: -8,
        opacity: 0.15,
        ease: "none",
        scrollTrigger: { trigger: "#top", start: "bottom 70%", end: "bottom top", scrub: true },
      });

      gsap.to(".progress", {
        scaleX: 1,
        ease: "none",
        scrollTrigger: { trigger: root, start: "top top", end: "bottom bottom", scrub: 0.3 },
      });

      // Headings rise out of a mask, word by word
      pending(".heading").forEach((el) => {
        gsap.from(el.querySelectorAll(".mask > *"), {
          yPercent: 115,
          duration: 1.1,
          stagger: 0.09,
          ease: "power4.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });

      pending(".reveal").forEach((el) => {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
        });
      });

      pending(".reveal-group > *").forEach((el) => {
        gsap.from(el, {
          y: 32,
          opacity: 0,
          duration: 0.8,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 92%", once: true },
        });
      });

      // Statements light up as they are read
      gsap.utils.toArray<HTMLElement>(".scrub-text").forEach((el) => {
        gsap.fromTo(
          el.querySelectorAll("span"),
          { opacity: 0.18 },
          { opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: { trigger: el, start: "top 85%", end: "bottom 55%", scrub: 0.4 } },
        );
      });

      // Experience line draws itself
      gsap.fromTo(
        ".timeline-line",
        { scaleY: 0 },
        { scaleY: 1, ease: "none", scrollTrigger: { trigger: ".timeline", start: "top 65%", end: "bottom 65%", scrub: 0.4 } },
      );
      gsap.utils.toArray<HTMLElement>(".timeline-dot").forEach((el) => {
        gsap.from(el, {
          scale: 0,
          duration: 0.6,
          ease: "back.out(2.5)",
          scrollTrigger: { trigger: el, start: "top 65%", toggleActions: "play none none reverse" },
        });
      });

      gsap.utils.toArray<SVGRectElement>(".viz-bar").forEach((el) => {
        gsap.from(el, {
          scaleX: 0,
          transformOrigin: "0% 50%",
          duration: 1.5,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
        });
      });

      // Numeric counters
      gsap.utils.toArray<HTMLElement>(".count").forEach((el) => {
        if (seen(el)) return showFinal(el);
        const obj = { v: 0 };
        gsap.to(obj, {
          v: Number(el.dataset.to ?? "0"),
          duration: 1.8,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 95%", once: true },
          onUpdate: () => {
            el.textContent = formatCount(obj.v, el);
          },
        });
      });
    }, rootRef);

    // Recalculate once late-loading fonts have settled the layout
    let live = true;
    document.fonts.ready.then(() => live && ScrollTrigger.refresh());
    return () => {
      live = false;
      ctx.revert();
    };
  }, [lang]);

  // Feed the pointer position to the card under it
  const onSpot = (e: React.PointerEvent) => {
    const card = (e.target as Element).closest<HTMLElement>(".spot");
    if (!card) return;
    const r = card.getBoundingClientRect();
    card.style.setProperty("--mx", `${e.clientX - r.left}px`);
    card.style.setProperty("--my", `${e.clientY - r.top}px`);
  };

  return (
    <div ref={rootRef} onPointerMove={onSpot} className="relative bg-ink-900 text-bone-100">
      {/* Fixed nav bar */}
      <header className="fixed top-0 inset-x-0 z-40 backdrop-blur-md bg-ink-900/60 border-b hairline">
        <div aria-hidden="true" className="progress absolute inset-x-0 -bottom-px h-px bg-gold" />
        <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-4 flex items-center gap-6">
          <a href="#top" className="flex items-center gap-3 group">
            <span className="grid place-items-center h-7 px-2 border border-gold-line bg-gold/10 text-gold font-mono text-[10.5px] tracking-widest leading-none">AC</span>
            <span className="eyebrow hidden sm:inline lg:hidden xl:inline whitespace-nowrap">Alejandro Cabero</span>
          </a>
          <nav className="hidden lg:flex items-center gap-6 ml-6">
            <NavLink href="#work" active={active === "work"}>{t.nav.work}</NavLink>
            <NavLink href="#experience" active={active === "experience"}>{t.nav.experience}</NavLink>
            <NavLink href="#research" active={active === "research"}>{t.nav.research}</NavLink>
            <NavLink href="#stack" active={active === "stack"}>{t.nav.stack}</NavLink>
            <NavLink href="#certifications" active={active === "certifications"}>{t.nav.certs}</NavLink>
            <NavLink href="#contact" active={active === "contact"}>{t.nav.contact}</NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <div className="hidden sm:flex lg:hidden xl:flex items-center gap-2 eyebrow whitespace-nowrap">
              LIMA · <LiveClock />
            </div>
            <LangSwitch lang={lang} setLang={setLang} />
            <button
              type="button"
              className="lg:hidden grid place-items-center w-9 h-9 border hairline text-bone-100 hover:text-gold hover:border-gold transition-colors"
              aria-label={menuOpen ? (lang === "en" ? "Close menu" : "Cerrar menú") : (lang === "en" ? "Open menu" : "Abrir menú")}
              aria-expanded={menuOpen}
              aria-controls="mobile-nav"
              onClick={() => setMenuOpen((o) => !o)}
            >
              <span aria-hidden="true" className="font-mono text-base leading-none">{menuOpen ? "×" : "≡"}</span>
            </button>
          </div>
        </div>
        {menuOpen && (
          <nav id="mobile-nav" className="lg:hidden border-t hairline bg-ink-900/95">
            <ul className="px-6 py-4 flex flex-col">
              {([
                ["#work", t.nav.work],
                ["#experience", t.nav.experience],
                ["#research", t.nav.research],
                ["#stack", t.nav.stack],
                ["#certifications", t.nav.certs],
                ["#contact", t.nav.contact],
              ] as const).map(([href, label]) => (
                <li key={href}>
                  <a
                    href={href}
                    onClick={() => setMenuOpen(false)}
                    className="block py-3 eyebrow text-bone-100 hover:text-gold transition-colors"
                  >
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}
      </header>

      <main>
      {/* Hero */}
      <section id="top" className="relative lg:min-h-screen pt-20 lg:pt-32 pb-12 lg:pb-16 overflow-hidden">
        <div className="absolute inset-0 bg-hairgrid opacity-70 pointer-events-none" />
        <div className="absolute inset-0 bg-noise opacity-[0.35] pointer-events-none" />
        <div className="absolute -top-40 -right-40 w-[560px] h-[560px] rounded-full pointer-events-none"
             style={{ background: "radial-gradient(circle at center, rgba(254,209,48,0.15), transparent 60%)" }} />

        <div className="relative mx-auto max-w-[1440px] px-6 md:px-10 grid grid-cols-12 gap-6">
          <div className="hero-copy relative z-10 col-span-12 lg:col-span-7 flex flex-col">
            <div className="hero-overline flex items-center gap-2.5 sm:gap-3 eyebrow text-[11px] sm:text-xs tracking-[0.08em] sm:tracking-[0.12em]">
              <span aria-hidden="true" className="inline-block w-5 sm:w-8 h-px bg-gold" />
              {t.hero.status} · {t.hero.place}
            </div>

            <h1 aria-label={meta.name} className="mt-5 lg:mt-8 leading-[0.9] tracking-tight text-[17vw] md:text-[13vw] lg:text-[9.6vw] 2xl:text-[9.5rem]">
              <Chars text="Alejandro" className="font-display font-light text-bone-50" />
              <Chars text="Cabero." className="slant text-gold" />
            </h1>

            <div className="hero-role mt-5 md:mt-8 text-lg md:text-2xl leading-snug">
              <p className="text-bone-50 font-medium">{t.hero.role}</p>
              <p className="mt-1 text-bone-300">
                {t.hero.also} ·{" "}
                <a href={meta.monedita} target="_blank" rel="noreferrer" className="text-gold linkline">
                  {t.hero.also_of}
                </a>
              </p>
            </div>

            <p className="hero-lede mt-5 md:mt-8 max-w-xl lg:max-w-md xl:max-w-xl text-base sm:text-lg md:text-xl lg:text-lg xl:text-xl text-bone-200/90 leading-relaxed sm:text-justify sm:hyphens-auto">
              {t.hero.lede}
            </p>

            <div className="hero-cta mt-7 lg:mt-10 flex flex-wrap items-center gap-3 sm:gap-4">
              <Magnetic>
              <a
                href="#work"
                className="group btn btn-solid inline-flex items-center gap-2 sm:gap-3 border border-transparent bg-gold text-ink-900 px-4 sm:px-5 py-3.5 sm:py-3 font-mono text-[11px] sm:text-xs leading-none uppercase tracking-wider sm:tracking-widest"
              >
                {t.hero.cta_work}
                <span className="transition-transform group-hover:translate-x-1">→</span>
              </a>
              </Magnetic>
              <Magnetic>
              <a
                href={meta.cv[lang]}
                target="_blank"
                rel="noreferrer"
                className="btn inline-flex items-center gap-2 sm:gap-3 border hairline px-4 sm:px-5 py-3.5 sm:py-3 font-mono text-[11px] sm:text-xs leading-none uppercase tracking-wider sm:tracking-widest text-bone-100"
              >
                {t.hero.cta_cv}
                <span>↗</span>
              </a>
              </Magnetic>
            </div>

            <div className="hero-meta mt-12 lg:mt-16 grid grid-cols-3 gap-3 sm:gap-8 max-w-xl">
              <Stat value={6} suffix="+" label={lang === "en" ? "SIEM implementations" : "Implementaciones SIEM"} />
              <Stat value={100} suffix="+" label={lang === "en" ? "Custom rules in Wazuh, FortiSIEM and Sentinel" : "Reglas propias en Wazuh, FortiSIEM y Sentinel"} />
              <Stat value={80} suffix="%" label={lang === "en" ? "Faster incident response" : "Respuesta a incidentes más rápida"} />
            </div>
          </div>

          <div className="order-first lg:order-none col-span-12 h-[34svh] sm:h-[42svh] -mb-14 sm:-mb-10 lg:mb-0 lg:h-auto lg:absolute lg:inset-y-0 lg:-right-[4%] lg:w-[52%] xl:w-[62%]">
            <HeroScene />
          </div>
        </div>
      </section>

      {/* Now */}
      <section className="border-t hairline">
      <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-20 md:py-28 grid grid-cols-12 gap-6">
        <div className="col-span-12 md:col-span-3">
          <SectionHead n="01" accent={`${t.now.label}.`} />
        </div>
        <div className="col-span-12 md:col-span-9 space-y-8 reveal-group">
          <NowCard label="SOC · SIEM" body={t.now.soc} />
          <NowCard label="Monedita · Fintech" body={t.now.moni} />
          <NowCard label={lang === "en" ? "Thesis · ML" : "Tesis · ML"} body={t.now.thesis} />
        </div>
      </div>
      </section>

      {/* Selected Work */}
      <section id="work" className="relative border-t hairline">
        <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-20 md:py-28">
          <div className="flex items-end justify-between gap-6 flex-wrap">
            <SectionHead
              n="02"
              title={lang === "en" ? "Selected" : "Proyectos"}
              accent={lang === "en" ? "work." : "seleccionados."}
            />
            <div className="eyebrow reveal max-w-xs">
              {lang === "en"
                ? "2025 - 2026 · SIEM implementations, cloud security, fintech product."
                : "2025 - 2026 · Implementaciones SIEM, seguridad cloud, producto fintech."}
            </div>
          </div>

          <div className="mt-12 md:mt-16 grid grid-cols-12 gap-6 reveal-group">
            {projects.map((p) => (
              <ProjectCard key={p.id} p={p} lang={lang} />
            ))}
          </div>
        </div>
      </section>

      {/* Experience */}
      <section id="experience" className="relative border-t hairline bg-ink-950/50">
        <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-20 md:py-28 grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-4">
            <div className="md:sticky md:top-28">
            <SectionHead
              n="03"
              title={lang === "en" ? "Track" : "Trayectoria"}
              accent={lang === "en" ? "record." : "profesional."}
            />
            <p className="mt-6 text-bone-200/80 max-w-sm reveal lg:text-justify lg:hyphens-auto">
              {lang === "en"
                ? "SIEM/CyberSOC in production. Cloud architecture at scale. Fintech from zero."
                : "SIEM/CyberSOC en producción. Arquitectura cloud a escala. Fintech desde cero."}
            </p>
            </div>
          </div>
          <div className="col-span-12 md:col-span-8">
            <ol className="timeline relative pl-7 md:pl-10">
              <li aria-hidden="true" className="absolute left-0 inset-y-0 w-px bg-bone-100/10">
                <span className="timeline-line block h-full w-full bg-gold origin-top" />
              </li>
              {experience.map((e) => (
                <ExperienceRow key={e.id} e={e} lang={lang} />
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* Research / Thesis */}
      <section id="research" className="relative border-t hairline overflow-hidden">
        <div className="absolute -bottom-24 -left-24 w-[520px] h-[520px] rounded-full pointer-events-none opacity-70"
             style={{ background: "radial-gradient(circle, rgba(254,209,48,0.10), transparent 60%)" }} />
        <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-20 md:py-28 grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-6">
            <SectionHead
              n="04"
              title={t.research.title.split("·")[0].trim()}
              accent={t.research.title.split("·")[1].trim() + "."}
            />
            <p className="mt-8 text-lg md:text-xl text-bone-200/90 leading-relaxed reveal lg:text-justify lg:hyphens-auto">
              {t.research.body}
            </p>
            <div className="mt-8 eyebrow reveal">{t.research.advisor}</div>
          </div>
          <div className="col-span-12 md:col-span-6">
            <div className="grid grid-cols-2 gap-4 reveal-group">
              <Metric big={<span className="count" data-to="0.852" data-decimals="3">0.000</span>} label={lang === "en" ? "AUC · FP prediction" : "AUC · Predicción de FP"} sub="Random Forest" />
              <Metric big={<span className="count" data-to="0.97" data-decimals="2">0.00</span>} label={lang === "en" ? "AUC · Criticality" : "AUC · Criticidad"} sub="XGBoost" />
              <Metric big={<><span className="count" data-to="1286" data-group={lang === "en" ? "" : undefined}>0</span></>} label={lang === "en" ? "Real Jira tickets" : "Tickets Jira reales"} sub={lang === "en" ? "Training set" : "Set de entrenamiento"} />
              <Metric big={<><span className="count" data-to="3">0</span></>} label={lang === "en" ? "ML models" : "Modelos de ML"} sub="RF · XGB · LGBM" />
            </div>
          </div>
        </div>
      </section>

      {/* Stack */}
      <section id="stack" className="relative border-t hairline">
        <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-20 md:py-28">
          <SectionHead
            n="05"
            title={lang === "en" ? "Tools of the" : "Herramientas del"}
            accent={lang === "en" ? "trade." : "oficio."}
          />
          <dl className="mt-12 md:mt-16 border-b hairline reveal-group">
            <StackGroup title={t.stack.groups.siem} items={stack.siem} />
            <StackGroup title={t.stack.groups.cloud} items={stack.cloud} />
            <StackGroup title={t.stack.groups.sec} items={stack.sec} />
            <StackGroup title={t.stack.groups.code} items={stack.code} />
            <StackGroup title={t.stack.groups.ops} items={stack.ops} />
          </dl>
        </div>
      </section>

      {/* Certifications */}
      <section id="certifications" className="relative border-t hairline bg-ink-950/50">
        <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-20 md:py-28">
          <SectionHead
            n="06"
            title={lang === "en" ? "Certifications" : "Certificaciones"}
            accent={lang === "en" ? "& programs." : "y programas."}
          />
          <ul className="mt-12 md:mt-16 grid grid-cols-1 lg:grid-cols-2 gap-x-16 reveal-group">
            {certifications.map((c) => (
              <li key={c.name} className="flex items-baseline gap-5 sm:gap-8 border-t hairline py-5">
                <span className="num text-sm text-gold">{c.year}</span>
                <div>
                  <div className="text-base md:text-lg leading-snug text-bone-100">
                    {lang === "es" && c.name_es ? c.name_es : c.name}
                  </div>
                  <div className="mt-1 text-sm text-bone-300">{c.issuer}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="relative border-t hairline overflow-hidden">
        <div className="absolute inset-0 bg-hairgrid opacity-60 pointer-events-none" />
        <div className="absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full pointer-events-none"
             style={{ background: "radial-gradient(circle, rgba(254,209,48,0.14), transparent 60%)" }} />

        <div className="relative mx-auto max-w-[1440px] px-6 md:px-10 py-20 md:py-32 grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-7">
            <SectionHead
              n="07"
              title={lang === "en" ? "Get in" : "Pongámonos en"}
              accent={lang === "en" ? "touch." : "contacto."}
            />
            <p className="mt-8 max-w-lg text-lg md:text-xl text-bone-200/90 leading-relaxed reveal lg:text-justify lg:hyphens-auto">
              {t.contact.body}
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4 reveal-group">
              <Magnetic>
              <a
                href={`mailto:${meta.email}`}
                className="btn btn-solid inline-flex items-center gap-3 border border-transparent bg-gold text-ink-900 px-5 py-3 font-mono text-xs leading-none uppercase tracking-widest"
              >
                {t.contact.write} <span>↗</span>
              </a>
              </Magnetic>
              <Magnetic>
              <a
                href={meta.cv[lang]}
                target="_blank"
                rel="noreferrer"
                className="btn inline-flex items-center gap-3 border hairline px-5 py-3 font-mono text-xs leading-none uppercase tracking-widest"
              >
                {t.contact.cv} <span>↓</span>
              </a>
              </Magnetic>
            </div>
          </div>
          <div className="col-span-12 md:col-span-5 md:pl-8 md:border-l hairline">
            <ContactLine label={lang === "en" ? "Based in" : "Ubicación"} value={lang === "en" ? meta.location : "Lima, Perú"} />
            <ContactLine label={lang === "en" ? "Email" : "Correo"} value={meta.email} href={`mailto:${meta.email}`}>
              <CopyButton key={lang} value={meta.email} lang={lang} />
            </ContactLine>
            <ContactLine label={lang === "en" ? "Phone" : "Teléfono"} value={meta.phone} href={`tel:${meta.phone.replace(/\s/g, "")}`} />
            <ContactLine label="LinkedIn" value="in/AlejandroCaberoNacimento" href={meta.linkedin} />
            <ContactLine label="Startup" value="web.moneditaapp.com" href={meta.monedita} />
            <div className="mt-10 eyebrow">
              {lang === "en" ? "Local time · " : "Hora local · "} <LiveClock />
            </div>
          </div>
        </div>
      </section>

      </main>

      {/* Footer */}
      <footer className="border-t hairline">
        <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 eyebrow">
          <div>© 2026 · Alejandro Cabero Nacimento</div>
          <div className="text-bone-300">{t.footer}</div>
        </div>
      </footer>
    </div>
  );
}

/* ------------- small pieces ------------- */

function NavLink({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <a
      href={href}
      aria-current={active ? "location" : undefined}
      className={`eyebrow hover:text-gold transition-colors ${active ? "text-gold" : "text-bone-200"}`}
    >
      {children}
    </a>
  );
}

function LangSwitch({ lang, setLang }: { lang: Lang; setLang: (l: Lang) => void }) {
  return (
    <div className="flex items-center border hairline eyebrow">
      {(["en", "es"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          className={`px-2.5 py-1 uppercase transition-colors ${
            lang === l ? "bg-gold text-ink-900" : "text-bone-200 hover:text-gold"
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}

function Stat({ value, suffix, label }: { value: number; suffix?: string; label: string }) {
  return (
    <div>
      <div className="text-4xl md:text-5xl font-display text-bone-100">
        <span className="count num" data-to={value}>0</span>
        <span className="text-gold">{suffix}</span>
      </div>
      <div className="mt-2 text-xs sm:text-sm leading-snug text-bone-300">{label}</div>
    </div>
  );
}

function NowCard({ label, body }: { label: string; body: string }) {
  return (
    <div className="border-t hairline pt-6 flex flex-col md:flex-row gap-4 md:gap-6">
      <div className="md:w-56 shrink-0 md:pt-1.5 eyebrow text-gold">{label}</div>
      <p className="text-xl md:text-2xl leading-snug font-display font-light text-bone-100 scrub-text sm:text-justify">
        {body.split(" ").map((word, i) => (
          <Fragment key={i}><span>{word}</span> </Fragment>
        ))}
      </p>
    </div>
  );
}

/** One line of the hero name, split so each letter can rise on its own */
function Chars({ text, className }: { text: string; className: string }) {
  return (
    <span aria-hidden="true" className={`block ${className}`}>
      <span className="mask whitespace-nowrap">
        {[...text].map((c, i) => <span key={i} className="hero-char">{c}</span>)}
      </span>
    </span>
  );
}

function SectionHead({ n, title, accent }: { n: string; title?: string; accent: string }) {
  return (
    <div>
      <div className="chip reveal">{n}</div>
      <h2 className="heading mt-4 text-[2.6rem] md:text-6xl font-display leading-none">
        {title?.split(" ").map((w, i) => (
          <Fragment key={i}><span className="mask"><span>{w}</span></span> </Fragment>
        ))}
        {accent.split(" ").map((w, i) => (
          <Fragment key={i}><span className="mask slant text-gold"><span>{w}</span></span> </Fragment>
        ))}
      </h2>
    </div>
  );
}

type Project = (typeof projects)[number];
function ProjectCard({ p, lang }: { p: Project; lang: Lang }) {
  const kind = lang === "en" ? p.kind_en : p.kind_es;
  const tagline = lang === "en" ? p.tagline_en : p.tagline_es;
  const body = lang === "en" ? p.body_en : p.body_es;
  const security = lang === "en" ? p.security_en : p.security_es;
  const title = lang === "es" && p.title_es ? p.title_es : p.title;
  const link = p.href && (
    <a
      href={p.href}
      target="_blank"
      rel="noreferrer"
      className="mt-8 inline-flex items-center gap-2 eyebrow text-gold linkline"
    >
      {lang === "en" ? "Visit live" : "Ver en vivo"} ↗
    </a>
  );
  const tags = (
    <ul className="flex flex-wrap gap-2">
      {p.tags.map((tag) => (
        <li key={tag} className="text-xs font-mono px-2 py-1 border hairline text-bone-200">
          {tag}
        </li>
      ))}
    </ul>
  );

  if (p.featured) {
    return (
      <article className="spot col-span-12 border border-gold-line bg-ink-800/40 grid grid-cols-12">
        <div className="col-span-12 lg:col-span-7 p-6 md:p-10">
          <div className="flex items-start justify-between gap-4 eyebrow">
            <span>{kind}</span>
            <span className="text-gold">{p.year}</span>
          </div>
          <h3 className="mt-6 font-display leading-[0.95] text-5xl md:text-7xl">
            {title.slice(0, -1)}
            <span className="slant text-gold">{title.slice(-1)}</span>
          </h3>
          <p className="mt-3 text-lg md:text-xl text-bone-200">{tagline}</p>
          <p className="mt-6 text-base md:text-lg text-bone-200/90 leading-relaxed sm:text-justify sm:hyphens-auto">
            {body}
          </p>
          <div className="mt-8">{tags}</div>
          {link}
        </div>
        {security && (
          <div className="col-span-12 lg:col-span-5 p-6 md:p-10 border-t lg:border-t-0 lg:border-l hairline">
            <div className="eyebrow text-gold">{lang === "en" ? "Security" : "Seguridad"}</div>
            <ul className="mt-4">
              {security.map((item) => (
                <li key={item} className="py-3.5 border-b hairline last:border-b-0 text-bone-100 leading-snug">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
      </article>
    );
  }

  return (
    <article className="spot col-span-12 md:col-span-6 border hairline p-6 md:p-8 bg-ink-800/40 hover:border-gold-line transition-colors flex flex-col">
      <div className="flex items-start justify-between gap-4 eyebrow">
        <span>{kind}</span>
        <span className="text-gold">{p.year}</span>
      </div>
      <div className="mt-6 border-b hairline pb-6"><ProjectVisual id={p.id} lang={lang} /></div>
      <h3 className="mt-6 font-display leading-tight text-3xl md:text-4xl">{title}</h3>
      <p className="mt-2 text-bone-300">{tagline}</p>
      <p className="mt-5 mb-8 text-bone-200/90 leading-relaxed lg:text-justify lg:hyphens-auto">{body}</p>
      <div className="mt-auto">{tags}</div>
      {link}
    </article>
  );
}

type ExpItem = (typeof experience)[number];
function ExperienceRow({ e, lang }: { e: ExpItem; lang: Lang }) {
  const role = lang === "en" ? e.role_en : e.role_es;
  const to = lang === "en" ? e.to_en : e.to_es;
  const body = lang === "en" ? e.body_en : e.body_es;
  const where = lang === "es" && e.where_es ? e.where_es : e.where;
  const from = lang === "es" && e.from_es ? e.from_es : e.from;
  const wins = lang === "en" ? e.wins_en : e.wins_es;
  return (
    <li className="relative pb-12 md:pb-16 last:pb-0">
      <span aria-hidden="true" className="timeline-dot absolute -left-7 md:-left-10 top-1 -ml-[5px] w-[11px] h-[11px] bg-gold rotate-45" />
      <div className="grid grid-cols-12 gap-4 reveal">
        <div className="col-span-12 md:col-span-3 eyebrow">
          {from} - {to}
        </div>
        <div className="col-span-12 md:col-span-9">
          <div className="eyebrow text-gold">{e.company}</div>
          <h3 className="mt-2 text-2xl md:text-3xl font-display">
            {role}
          </h3>
          <div className="mt-1 eyebrow text-bone-300">{where}</div>
          <ul className="mt-6 space-y-2 text-bone-200/90">
            {body.map((b, i) => (
              <li key={i} className="pl-5 relative lg:text-justify lg:hyphens-auto">
                <span className="absolute left-0 top-2 w-2 h-[1px] bg-gold" />
                {b}
              </li>
            ))}
          </ul>
          {wins && wins.length > 0 && (
            <div className="mt-6 border-l-2 border-gold pl-4">
              <div className="eyebrow text-gold mb-2">{lang === "en" ? "Results" : "Resultados"}</div>
              <ul className="space-y-1 text-bone-100">
                {wins.map((w, i) => (
                  <li key={i} className="leading-relaxed">{w}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

function Metric({ big, label, sub }: { big: React.ReactNode; label: string; sub: string }) {
  return (
    <div className="spot border hairline p-5 md:p-8">
      <div className="num text-3xl sm:text-4xl md:text-5xl text-bone-100 leading-none">
        {big}
      </div>
      <div className="mt-4 eyebrow">{label}</div>
      <div className="mt-1 text-sm text-bone-300">{sub}</div>
    </div>
  );
}

function StackGroup({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <div className="border-t hairline py-6 grid grid-cols-12 gap-x-6 gap-y-4">
      <dt className="col-span-12 md:col-span-4 lg:col-span-3 eyebrow text-gold md:pt-2">{title}</dt>
      <dd className="col-span-12 md:col-span-8 lg:col-span-9 flex flex-wrap gap-2">
        {items.map((it) => (
          <span key={it} className="px-3 py-1.5 border hairline text-bone-100 text-sm md:text-base">
            {it}
          </span>
        ))}
      </dd>
    </div>
  );
}

function ContactLine({ label, value, href, children }: { label: string; value: string; href?: string; children?: React.ReactNode }) {
  return (
    <div className="py-4 border-b hairline flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6">
      <div className="eyebrow w-28 shrink-0">{label}</div>
      {href ? (
        <a
          href={href}
          {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
          className="text-bone-100 hover:text-gold linkline text-base md:text-lg break-words min-w-0">
          {value}
        </a>
      ) : (
        <div className="text-bone-100 text-base md:text-lg break-words min-w-0">{value}</div>
      )}
      {children}
    </div>
  );
}

function CopyButton({ value, lang }: { value: string; lang: Lang }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(id);
  }, [copied]);
  const idle = lang === "en" ? "Copy" : "Copiar";
  const done = lang === "en" ? "Copied" : "Copiado";
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true), () => {})}
      className="self-start sm:ml-auto eyebrow text-gold hover:text-bone-50 transition-colors py-1"
    >
      <span aria-live="polite">{copied ? done : idle}</span>
    </button>
  );
}

/** Id of the nav section currently crossing the middle of the screen */
function useActiveSection() {
  const [active, setActive] = useState("");
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(e.target.id);
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    document.querySelectorAll("section[id]").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);
  return active;
}

// Counters render whole numbers unless the element sets data-decimals.
// data-group adds the thousands comma (English only: Spanish writes 1286).
function formatCount(v: number, el: HTMLElement) {
  const decimals = Number(el.dataset.decimals ?? "0");
  return decimals > 0 ? v.toFixed(decimals) : Math.round(v).toLocaleString("en-US", { useGrouping: "group" in el.dataset });
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
