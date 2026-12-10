# Borrower's Copilot — Munnicato-style UI preview

Next.js, TypeScript, Tailwind CSS 4 and DaisyUI 5. Exact semantic tokens from Munnicato Botanical Light; Manrope and Geist Mono typography. Adapted landing, workspace navigation, assessment input and review, results layout, account and admin previews. Local EMI calculator is interactive.

## Run

```sh
npm install
npm run dev
```

Open http://localhost:3000. Run `npm run typecheck` and `npm run build` to verify.

## Scope and limitations

Frontend design milestone only. Django REST API, PostgreSQL, authentication, assessment storage, demo persona loading, full original rule engine and admin operations are not connected. No fake approvals or historical records. Authentication and admin write controls are disabled. This is not the final SRS-compliant release. Build and visual regression testing have not yet been executed.

Design reference: https://github.com/chaitanya-92/Munnicato
Original business engine reference: https://github.com/chaitanya-92/Borrower-Copilot

## Code quality and UI regression

Run `npm run format` to format all application sources consistently, `npm run format:check`, `npm run typecheck`, and `npm run build`. Install Chromium using `npx playwright install chromium`, then run `npm run test:e2e`. The layout tests check non-overlapping hero panels and horizontal overflow at five viewport sizes. Munnicato Magnet, GradientText and CountUp are vendored in `components/reactbits`; Dock is adapted to Next.js routing. Backend-dependent pages remain previews.

## Landing motion migration

Munnicato source components: GradientText, Magnet, CountUp, Strands, CircularCarousel, LandingMotion, LandingMotionBits, PremiumMotion and StudioMotionPolicy. Borrowing-specific adaptations: floating LandingHeader, MagicBentoGrid, parallax concepts, glossary wheel, ElasticSlider and seven-step walkthrough. Carousel images are local generated SVG illustrations; no external stock images. All financial preview values are illustrative. Backend scope remains pending.

## Borrower profile explorer

The landing page now uses React Bits SpotlightCard (https://github.com/DavidHDev/react-bits/tree/main/src/content/Components/SpotlightCard) instead of the circular carousel. Five selectable fictional profiles show monthly budget inputs and cash remaining before a new loan. The original carousel source remains available but is not rendered on the landing page.
