# Fitness Template Engine

A configuration-first Next.js App Router page for fitness SaaS marketing sites.

Edit `pageConfig` in `src/app/page.tsx`, or provide a CMS/API value typed as
`FitnessPageConfig` to `FitnessPageLayout`. Each section supports visibility,
independent top/bottom spacing, three responsive layouts, brand tokens, media,
and Framer Motion entrance and hover behavior.

Run locally with `npm run dev`; validate a production bundle with `npm run build`.

For remote CMS media, add each trusted source host to `images.remotePatterns` in
`next.config.mjs` before deployment.
