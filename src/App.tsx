import { useEffect, useLayoutEffect, useRef, useState } from "react";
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
import Marquee from "./components/Marquee";

gsap.registerPlugin(ScrollTrigger);

export default function App() {
  const [lang, setLang] = useState<Lang>("en");
  const [menuOpen, setMenuOpen] = useState(false);
  const t = translations[lang];
  const rootRef = useRef<HTMLDivElement>(null);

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
    const lenis = new Lenis({ duration: 1.15, smoothWheel: true });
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

  // GSAP reveals
  useLayoutEffect(() => {
    if (prefersReducedMotion()) {
      // No animation: show final counter values right away
      rootRef.current?.querySelectorAll<HTMLElement>(".count").forEach((el) => {
        el.textContent = formatCount(Number(el.dataset.to ?? "0"), el);
      });
      return;
    }
    const ctx = gsap.context(() => {
      // Hero
      gsap
        .timeline({ defaults: { ease: "power3.out" } })
        .from(".hero-overline", { y: 20, opacity: 0, duration: 0.7 })
        .from(".hero-title-a", { y: 40, opacity: 0, duration: 0.9 }, "-=0.4")
        .from(".hero-title-b", { y: 40, opacity: 0, duration: 0.9 }, "-=0.75")
        .from(".hero-title-c", { y: 40, opacity: 0, duration: 0.9 }, "-=0.75")
        .from(".hero-lede", { y: 20, opacity: 0, duration: 0.8 }, "-=0.6")
        .from(".hero-cta > *", { y: 14, opacity: 0, duration: 0.6, stagger: 0.08 }, "-=0.5")
        .from(".hero-meta > *", { opacity: 0, duration: 0.5, stagger: 0.05 }, "-=0.6")
        .from(".hero-scene", { opacity: 0, scale: 0.94, duration: 1.4, ease: "power2.out" }, 0.2);

      // Section reveals — immediateRender:false keeps content visible if a trigger misses
      gsap.utils.toArray<HTMLElement>(".reveal").forEach((el) => {
        gsap.from(el, {
          y: 28,
          opacity: 0,
          duration: 0.9,
          ease: "power3.out",
          immediateRender: false,
          scrollTrigger: { trigger: el, start: "top 92%", once: true },
        });
      });

      // Reveal groups (staggered children)
      gsap.utils.toArray<HTMLElement>(".reveal-group").forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>(":scope > *");
        gsap.from(items, {
          y: 24,
          opacity: 0,
          duration: 0.7,
          stagger: 0.08,
          ease: "power2.out",
          immediateRender: false,
          scrollTrigger: { trigger: group, start: "top 92%", once: true },
        });
      });

      // Numeric counters
      gsap.utils.toArray<HTMLElement>(".count").forEach((el) => {
        const end = Number(el.dataset.to ?? "0");
        const obj = { v: 0 };
        gsap.to(obj, {
          v: end,
          duration: 1.8,
          ease: "power2.out",
          scrollTrigger: { trigger: el, start: "top 95%", once: true },
          onUpdate: () => {
            el.textContent = formatCount(obj.v, el);
          },
        });
      });

      // Ensure ScrollTrigger recalculates after fonts / images settle
      setTimeout(() => ScrollTrigger.refresh(), 300);
    }, rootRef);
    return () => ctx.revert();
  }, [lang]);

  return (
    <div ref={rootRef} className="relative bg-ink-900 text-bone-100">
      {/* Fixed nav bar */}
      <header className="fixed top-0 inset-x-0 z-40 backdrop-blur-md bg-ink-900/60 border-b hairline">
        <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-4 flex items-center gap-6">
          <a href="#top" className="flex items-center gap-3 group">
            <span className="grid place-items-center h-7 px-2 border border-gold-line bg-gold/10 text-gold font-mono text-[10.5px] tracking-widest leading-none">AC</span>
            <span className="eyebrow hidden sm:inline">Alejandro Cabero · 2026</span>
          </a>
          <nav className="hidden lg:flex items-center gap-6 ml-6">
            <NavLink href="#work">{t.nav.work}</NavLink>
            <NavLink href="#experience">{t.nav.experience}</NavLink>
            <NavLink href="#research">{t.nav.research}</NavLink>
            <NavLink href="#stack">{t.nav.stack}</NavLink>
            <NavLink href="#contact">{t.nav.contact}</NavLink>
          </nav>
          <div className="ml-auto flex items-center gap-4">
            <div className="hidden sm:flex items-center gap-2 eyebrow">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-signal-green led-live" />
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

      {/* Hero */}
      <section id="top" className="relative min-h-screen pt-32 md:pt-40 pb-20 overflow-hidden">
        <div className="absolute inset-0 bg-hairgrid opacity-70 pointer-events-none" />
        <div className="absolute inset-0 bg-noise opacity-[0.35] pointer-events-none" />
        <div className="absolute -top-40 -right-40 w-[560px] h-[560px] rounded-full pointer-events-none"
             style={{ background: "radial-gradient(circle at center, rgba(254,209,48,0.15), transparent 60%)" }} />

        <div className="relative mx-auto max-w-[1440px] px-6 md:px-10 grid grid-cols-12 gap-6">
          <div className="col-span-12 lg:col-span-7 flex flex-col">
            <div className="hero-overline flex items-center gap-3 eyebrow">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-signal-green led-live" />
              {t.hero.status} · {t.hero.place}
            </div>

            <h1 className="mt-8 md:mt-10 leading-[0.9] tracking-tight text-bone-100">
              <span className="hero-title-a block text-[13vw] md:text-[9.5vw] lg:text-[7.4vw] font-display font-light">
                Alejandro
              </span>
              <span className="hero-title-b block text-[13vw] md:text-[9.5vw] lg:text-[7.4vw] slant text-gold">
                Cabero.
              </span>
              <span className="hero-title-c block mt-3 md:mt-4 text-sm md:text-base font-mono uppercase tracking-widest text-bone-300">
                <span className="text-bone-100">{t.hero.role}</span>
                <span className="mx-3 text-bone-400">/</span>
                <span>{t.hero.also}</span>
                <span className="mx-2">·</span>
                <a href={meta.monedita} target="_blank" rel="noreferrer" className="text-gold linkline">
                  {t.hero.also_of}
                </a>
              </span>
            </h1>

            <p className="hero-lede mt-10 max-w-xl text-lg md:text-xl text-bone-200/90 leading-relaxed sm:text-justify sm:hyphens-auto">
              {t.hero.lede}
            </p>

            <div className="hero-cta mt-10 flex flex-wrap items-center gap-4">
              <a
                href="#work"
                className="group inline-flex items-center gap-3 border border-transparent bg-gold text-ink-900 px-5 py-3 font-mono text-xs leading-none uppercase tracking-widest"
              >
                {t.hero.cta_work}
                <span className="transition-transform group-hover:translate-x-1">→</span>
              </a>
              <a
                href={meta.cv[lang]}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-3 border hairline px-5 py-3 font-mono text-xs leading-none uppercase tracking-widest text-bone-100 hover:border-gold hover:text-gold transition-colors"
              >
                {t.hero.cta_cv}
                <span>↗</span>
              </a>
            </div>

            <div className="hero-meta mt-16 grid grid-cols-3 gap-4 sm:gap-6 max-w-lg">
              <Stat value={6} suffix="+" label={lang === "en" ? "SIEM implementations" : "Implementaciones SIEM"} />
              <Stat value={100} suffix="+" label={lang === "en" ? "Custom rules · Wazuh/Forti" : "Reglas propias · Wazuh/Forti"} />
              <Stat value={80} suffix="%" label={lang === "en" ? "Faster incident response" : "Respuesta a incidentes más rápida"} />
            </div>
          </div>

          <div className="hero-scene col-span-12 lg:col-span-5 relative">
            <div className="aspect-square lg:aspect-auto lg:h-[640px] w-full relative">
              <HeroScene />
              {/* Corner labels */}
              <div className="absolute top-0 left-0 eyebrow text-bone-400">
                [ NODE-01 · uptime 99.98 ]
              </div>
              <div className="absolute top-0 right-0 eyebrow text-bone-400 text-right hidden sm:block">
                RUN {formatDateShort()}
              </div>
              <div className="absolute bottom-0 left-0 eyebrow text-bone-400">
                V/ 04.14 CLUSTER OK
              </div>
              <div className="absolute bottom-0 right-0 eyebrow text-gold text-right flex items-center gap-2">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-gold led-live" />
                {lang === "en" ? "LIVE FEED" : "EN VIVO"}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Marquee */}
      <Marquee items={[
        "Wazuh", "FortiSIEM", "Cortex XDR", "GPT-OSS 120B", "Supabase", "Azure", "GCP", "OpenSearch", "Bug Bounty", "CTFs", "SD-WAN", "SentinelOne",
      ]} />

      {/* Now */}
      <section className="mx-auto max-w-[1440px] px-6 md:px-10 py-24 md:py-32 grid grid-cols-12 gap-6">
        <div className="col-span-12 md:col-span-3">
          <div className="chip reveal">→ 01</div>
          <h2 className="mt-4 text-4xl md:text-5xl font-display leading-tight reveal">
            <span className="slant text-gold">{t.now.label}.</span>
          </h2>
          <div className="mt-6 eyebrow reveal">{t.now.title}</div>
        </div>
        <div className="col-span-12 md:col-span-9 space-y-8 reveal-group">
          <NowCard label="SOC · SIEM" body={t.now.soc} />
          <NowCard label="Monedita · Fintech" body={t.now.moni} accent />
          <NowCard label={lang === "en" ? "Thesis · ML" : "Tesis · ML"} body={t.now.thesis} />
        </div>
      </section>

      {/* Selected Work */}
      <section id="work" className="relative border-t hairline">
        <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-24 md:py-32">
          <div className="flex items-end justify-between gap-6 flex-wrap">
            <div>
              <div className="chip reveal">→ 02</div>
              <h2 className="mt-4 text-5xl md:text-7xl font-display leading-[0.9] reveal">
                {lang === "en" ? "Selected" : "Trabajo"} <span className="slant text-gold">{lang === "en" ? "work." : "seleccionado."}</span>
              </h2>
            </div>
            <div className="eyebrow reveal max-w-xs">
              {lang === "en"
                ? "2025 - 2026 · SIEM implementations, cloud security, fintech product."
                : "2025 - 2026 · Implementaciones SIEM, seguridad cloud, producto fintech."}
            </div>
          </div>

          <div className="mt-16 grid grid-cols-12 gap-6 reveal-group">
            {projects.map((p) => (
              <ProjectCard key={p.id} p={p} lang={lang} />
            ))}
          </div>
        </div>
      </section>

      {/* Experience */}
      <section id="experience" className="relative border-t hairline bg-ink-950/50">
        <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-24 md:py-32 grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-4">
            <div className="chip reveal">→ 03</div>
            <h2 className="mt-4 text-5xl md:text-6xl font-display leading-[0.95] reveal">
              {lang === "en" ? (
                <>Track <span className="slant text-gold">record.</span></>
              ) : (
                <>Trayectoria <span className="slant text-gold">real.</span></>
              )}
            </h2>
            <p className="mt-6 text-bone-200/80 max-w-sm reveal lg:text-justify lg:hyphens-auto">
              {lang === "en"
                ? "SIEM/CyberSOC in production. Cloud architecture at scale. Fintech from zero."
                : "SIEM/CyberSOC en producción. Arquitectura cloud a escala. Fintech desde cero."}
            </p>
          </div>
          <div className="col-span-12 md:col-span-8">
            <ol className="relative">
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
        <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-24 md:py-32 grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-6">
            <div className="chip reveal">→ 04</div>
            <h2 className="mt-4 text-5xl md:text-6xl font-display leading-[0.95] reveal">
              {t.research.title.split("·")[0]}
              <span className="slant text-gold">· {t.research.title.split("·")[1]}</span>
            </h2>
            <p className="mt-8 text-lg md:text-xl text-bone-200/90 leading-relaxed reveal lg:text-justify lg:hyphens-auto">
              {t.research.body}
            </p>
            <div className="mt-8 eyebrow reveal">{t.research.advisor}</div>
          </div>
          <div className="col-span-12 md:col-span-6">
            <div className="grid grid-cols-2 gap-4 reveal-group">
              <Metric big={<span className="count" data-to="0.852" data-decimals="3">0.000</span>} label={lang === "en" ? "AUC · FP prediction" : "AUC · Predicción de FP"} sub="Random Forest" />
              <Metric big={<span className="count" data-to="0.97" data-decimals="2">0.00</span>} label={lang === "en" ? "AUC · Criticality" : "AUC · Criticidad"} sub="XGBoost" />
              <Metric big={<><span className="count" data-to="1286">0</span></>} label={lang === "en" ? "Real Jira tickets" : "Tickets Jira reales"} sub={lang === "en" ? "Training set" : "Set de entrenamiento"} />
              <Metric big={<><span className="count" data-to="3">0</span></>} label={lang === "en" ? "ML models" : "Modelos de ML"} sub="RF · XGB · LGBM" />
            </div>
          </div>
        </div>
      </section>

      {/* Stack */}
      <section id="stack" className="relative border-t hairline">
        <div className="mx-auto max-w-[1440px] px-6 md:px-10 py-24 md:py-32">
          <div className="flex items-end justify-between gap-6 flex-wrap">
            <div>
              <div className="chip reveal">→ 05</div>
              <h2 className="mt-4 text-5xl md:text-6xl font-display leading-[0.95] reveal">
                {lang === "en" ? "Tools of the" : "Herramientas del"} <span className="slant text-gold">{lang === "en" ? "trade." : "oficio."}</span>
              </h2>
            </div>
          </div>
          <div className="mt-16 grid grid-cols-1 md:grid-cols-2 gap-x-16 gap-y-10 reveal-group">
            <StackGroup title={t.stack.groups.siem} items={stack.siem} />
            <StackGroup title={t.stack.groups.cloud} items={stack.cloud} />
            <StackGroup title={t.stack.groups.sec} items={stack.sec} />
            <StackGroup title={t.stack.groups.code} items={stack.code} />
            <StackGroup title={t.stack.groups.ops} items={stack.ops} />
          </div>

          {/* Certifications */}
          <div className="mt-24">
            <div className="eyebrow text-bone-300 mb-6 reveal">{t.certs.label}</div>
            <div className="flex flex-wrap gap-2 reveal-group">
              {certifications.map((c) => (
                <span key={c} className="text-xs font-mono px-3 py-2 border hairline hover:border-gold hover:text-gold transition-colors">
                  {c}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Contact */}
      <section id="contact" className="relative border-t hairline overflow-hidden">
        <div className="absolute inset-0 bg-hairgrid opacity-60 pointer-events-none" />
        <div className="absolute -top-40 -right-40 w-[520px] h-[520px] rounded-full pointer-events-none"
             style={{ background: "radial-gradient(circle, rgba(254,209,48,0.14), transparent 60%)" }} />

        <div className="relative mx-auto max-w-[1440px] px-6 md:px-10 py-24 md:py-40 grid grid-cols-12 gap-6">
          <div className="col-span-12 md:col-span-7">
            <div className="chip reveal">→ 06</div>
            <h2 className="mt-4 text-6xl md:text-8xl font-display leading-[0.9] reveal">
              {lang === "en" ? "Get in" : "Escríbeme"} <span className="slant text-gold">{lang === "en" ? "touch." : "hoy."}</span>
            </h2>
            <p className="mt-8 max-w-lg text-lg md:text-xl text-bone-200/90 leading-relaxed reveal lg:text-justify lg:hyphens-auto">
              {t.contact.body}
            </p>

            <div className="mt-10 flex flex-wrap items-center gap-4 reveal-group">
              <a
                href={`mailto:${meta.email}`}
                className="inline-flex items-center gap-3 bg-gold text-ink-900 px-5 py-3 font-mono text-xs uppercase tracking-widest hover:-translate-y-0.5 transition-transform"
              >
                {t.contact.write} <span>↗</span>
              </a>
              <a
                href={meta.cv[lang]}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-3 border hairline px-5 py-3 font-mono text-xs uppercase tracking-widest hover:border-gold hover:text-gold transition-colors"
              >
                {t.contact.cv} <span>↓</span>
              </a>
              <a
                href={meta.linkedin}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-3 border hairline px-5 py-3 font-mono text-xs uppercase tracking-widest hover:border-gold hover:text-gold transition-colors"
              >
                LinkedIn <span>↗</span>
              </a>
              <a
                href={meta.monedita}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-3 border hairline px-5 py-3 font-mono text-xs uppercase tracking-widest hover:border-gold hover:text-gold transition-colors"
              >
                web.moneditaapp.com <span>↗</span>
              </a>
            </div>
          </div>
          <div className="col-span-12 md:col-span-5 md:pl-8 md:border-l hairline">
            <ContactLine label={lang === "en" ? "Based in" : "Basado en"} value={lang === "en" ? meta.location : "Lima, Perú"} />
            <ContactLine label={lang === "en" ? "Email" : "Correo"} value={meta.email} href={`mailto:${meta.email}`} />
            <ContactLine label={lang === "en" ? "Phone" : "Teléfono"} value={meta.phone} href={`tel:${meta.phone.replace(/\s/g, "")}`} />
            <ContactLine label="LinkedIn" value="in/AlejandroCaberoNacimento" href={meta.linkedin} />
            <ContactLine label="Startup" value="web.moneditaapp.com" href={meta.monedita} />
            <div className="mt-10 eyebrow">
              {lang === "en" ? "Local time · " : "Hora local · "} <LiveClock />
            </div>
          </div>
        </div>
      </section>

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

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} className="eyebrow text-bone-200 hover:text-gold transition-colors">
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
      <div className="mt-1 eyebrow text-[9.5px] sm:text-[10.5px] tracking-[0.06em] sm:tracking-[0.24em]">{label}</div>
    </div>
  );
}

function NowCard({ label, body, accent = false }: { label: string; body: string; accent?: boolean }) {
  return (
    <div className={`group border-t hairline pt-6 flex flex-col md:flex-row gap-6 ${accent ? "" : ""}`}>
      <div className="md:w-56 shrink-0">
        <div className={`eyebrow ${accent ? "text-gold" : ""}`}>{label}</div>
      </div>
      <p className="text-xl md:text-2xl leading-snug font-display font-light text-bone-100 sm:text-justify sm:hyphens-auto">
        {body}
      </p>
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
  const featured = p.featured;
  return (
    <article
      className={`relative border hairline p-6 md:p-8 bg-ink-800/40 hover:bg-ink-700/40 transition-colors group ${
        featured ? "col-span-12 md:col-span-8" : "col-span-12 md:col-span-4"
      }`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="eyebrow">{kind}</div>
        <div className="flex items-center gap-4">
          {featured && (
            <span className="flex items-center gap-2 eyebrow text-gold">
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-gold led-live" />
              {lang === "en" ? "FEATURED" : "DESTACADO"}
            </span>
          )}
          <span className="eyebrow text-gold">{p.year}</span>
        </div>
      </div>

      <h3
        className={`mt-6 font-display leading-[0.95] ${
          featured ? "text-5xl md:text-7xl" : "text-3xl md:text-4xl"
        }`}
      >
        {featured ? (
          <>
            {title.slice(0, -1)}
            <span className="slant text-gold">{title.slice(-1)}</span>
          </>
        ) : (
          title
        )}
      </h3>
      <div className={`mt-3 text-bone-200/80 ${featured ? "text-xl slant" : "text-sm slant"}`}>
        {tagline}
      </div>

      {featured && (
        <p className="mt-8 max-w-xl text-base md:text-lg text-bone-200/90 leading-relaxed sm:text-justify sm:hyphens-auto">
          {body}
        </p>
      )}

      {featured && security && (
        <p className="mt-4 max-w-xl text-sm text-bone-300 leading-relaxed sm:text-justify sm:hyphens-auto">{security}</p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        {p.tags.map((tag) => (
          <span key={tag} className="text-[11px] font-mono px-2 py-1 border hairline text-bone-300">
            {tag}
          </span>
        ))}
      </div>

      {p.href && (
        <a
          href={p.href}
          target="_blank"
          rel="noreferrer"
          className="mt-6 inline-flex items-center gap-2 eyebrow text-gold linkline"
        >
          {lang === "en" ? "Visit live" : "Ver en vivo"} ↗
        </a>
      )}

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
    <li className="relative py-8 md:py-10 border-t hairline reveal">
      <div className="grid grid-cols-12 gap-4">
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
              <div className="eyebrow text-gold mb-2">{lang === "en" ? "Wins" : "Logros"}</div>
              <ul className="space-y-1 text-bone-100">
                {wins.map((w, i) => (
                  <li key={i} className="slant text-lg">{w}</li>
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
    <div className="border hairline p-6">
      <div className="num text-4xl md:text-5xl text-bone-100 leading-none">
        {big}
      </div>
      <div className="mt-4 eyebrow">{label}</div>
      <div className="mt-1 text-sm text-bone-300">{sub}</div>
    </div>
  );
}

function StackGroup({ title, items }: { title: string; items: readonly string[] }) {
  return (
    <div>
      <div className="eyebrow text-gold mb-4">{title}</div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 font-display text-2xl md:text-3xl text-bone-100">
        {items.map((it, i) => (
          <span key={it} className="hover:text-gold transition-colors cursor-default">
            {it}
            {i < items.length - 1 && <span className="text-bone-400 mx-3">·</span>}
          </span>
        ))}
      </div>
    </div>
  );
}

function ContactLine({ label, value, href }: { label: string; value: string; href?: string }) {
  return (
    <div className="py-4 border-b hairline flex items-baseline gap-6">
      <div className="eyebrow w-24 shrink-0">{label}</div>
      {href ? (
        <a
          href={href}
          {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}
          className="text-bone-100 hover:text-gold linkline font-display text-lg">
          {value}
        </a>
      ) : (
        <div className="text-bone-100 font-display text-lg">{value}</div>
      )}
    </div>
  );
}

// Counters render whole numbers unless the element sets data-decimals
function formatCount(v: number, el: HTMLElement) {
  const decimals = Number(el.dataset.decimals ?? "0");
  return decimals > 0 ? v.toFixed(decimals) : Math.round(v).toString();
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function formatDateShort() {
  const d = new Date();
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(d.getUTCDate()).padStart(2, "0");
  return `${y}·${m}·${dd}`;
}
