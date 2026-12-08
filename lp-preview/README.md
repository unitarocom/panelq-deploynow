# PANEL Q landing page

Standalone HTML/CSS/JS implementation of selected LP concept 3 (V4), with the approved organizer-concerns section. It does not modify the Next.js quiz application.

- Public URL: https://panel-q-preview.pages.dev/
- `index.html`: real headings, copy, semantic sections, accessible dialogs and FAQ.
- `styles.css`: desktop/tablet/mobile layout; images retain their aspect ratios.
- `app.js`: local-only handwriting/text demo, answer reveal, host pickup and bulk/individual grading previews, sample ranking.
- Event photos and the hero-device illustration are generated image assets. No full-page screenshot is used to render this landing page.
- Pricing/event hosting are not enabled. The sample demo sends no answers or drawings to any server. Mosaic is explicitly marked as planned.

## Local preview

From the repository root: `python -m http.server 3180 --bind 127.0.0.1 --directory lp-preview`

## Asset exports

`node lp-preview/tools/prepare-assets.cjs` exports icons from the installed Lucide package, generates the same-page demo QR, and copies the existing confetti runtime. Twelve transparent handwritten samples (`assets/answer-01.png` through `answer-12.png`) are used in the boards, demo and pickup dialog. Each sample has its own penmanship; wrong answers include Everest, Takao, Daisen and “I don't know.”

## Publish

Run `node lp-preview/tools/build.cjs`, then `npx wrangler pages deploy lp-preview/dist --project-name panel-q-preview --branch main --commit-dirty=true`. Only the built public assets are deployed; source tools and QA/reference images are excluded.

Source reference: `docs/design/panel-q-lp-concept-3-v4.png`. The actual website deliberately has more vertical spacing than the constrained reference image.
