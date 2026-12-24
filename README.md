# Alejandro Cabero · Portfolio 2026

Personal portfolio for **Alejandro Cabero Nacimento** — SIEM Analyst & Security Engineer at NetProvider (CyberSOC) and Co-founder / CTO at [Monedita](https://web.moneditaapp.com/).

## Stack

- **Vite 5** + **React 18** + **TypeScript**
- **Tailwind CSS 3** with a custom warm-ink + gold token system
- **GSAP** + **ScrollTrigger** for reveals and the hero timeline
- **Lenis** smooth scroll, wired into GSAP's ticker
- **Three.js** hero scene (shader point shell streaming events into a gold core; reacts to pointer and scroll)
- **@splinetool/react-spline** available if you want to swap the hero for a Spline scene
- Fonts: **Fraunces** (display), **JetBrains Mono** (technical), **Geist** (body)
- Bilingual EN / ES with a live toggle
- CV PDFs served per language from `/cv/CV_ALEJANDRO_CABERO_EN.pdf` and `/cv/CV_ALEJANDRO_CABERO_ES.pdf` (files live in `public/cv/`)

## Local development

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build to dist/
npm run preview  # preview the production build
```

## Deployment

The site is deployed via **GitHub Actions** to **GitHub Pages** on every push to `main`. See `.github/workflows/deploy.yml`.

To enable the deployment:

1. In this repository's **Settings → Pages**, set **Source** to `GitHub Actions`.
2. Push to `main` (or run the workflow manually from the Actions tab).
3. Live URL: <https://complix20.github.io/>

## Project structure

```
src/
  App.tsx              # Sections, GSAP timeline, Lenis+ScrollTrigger wiring, i18n
  data.ts              # CV, experience, projects, stack, translations (EN/ES)
  index.css            # Tailwind + design tokens
  components/
    HeroScene.tsx      # Three.js hero scene (swap for <Spline /> if desired)
    LiveClock.tsx      # America/Lima ticking clock
    Magnetic.tsx       # Pointer-magnetic wrapper for buttons
    ProjectVisual.tsx  # Animated SVG diagram for each project
public/
  cv/
    CV_ALEJANDRO_CABERO_EN.pdf
    CV_ALEJANDRO_CABERO_ES.pdf
  favicon.svg
  og.png               # Link preview image (1200x630)
```

## Swap the hero for a Spline scene

The Spline runtime is already installed. Replace `HeroScene.tsx`:

```tsx
import Spline from "@splinetool/react-spline";

export default function HeroScene() {
  return <Spline scene="https://prod.spline.design/YOUR_SCENE/scene.splinecode" />;
}
```

## License

Personal portfolio. All CV content © Alejandro Cabero Nacimento.
