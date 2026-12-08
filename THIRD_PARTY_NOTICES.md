# Third-party notices

This project uses the following open-source software. The application does not
display these notices in the quiz UI; they are kept here for engineering and
distribution compliance.

| Package / source | Version used | License | Use in this project |
| --- | ---: | --- | --- |
| [Next.js `with-supabase` example](https://github.com/vercel/next.js/tree/canary/examples/with-supabase) | retrieved 2026-08-15 | MIT | Initial Next.js/Supabase project structure and authentication helpers |
| [perfect-freehand](https://github.com/steveruizok/perfect-freehand) | 1.2.3 | MIT | Smooth handwriting stroke outlines; `getSvgPathFromStroke` in `components/quiz/ink-renderer.tsx` is adapted from its React example |
| [qrcode.react](https://github.com/zpao/qrcode.react) | 4.2.0 | ISC | Participant join QR code |
| [canvas-confetti](https://github.com/catdad/canvas-confetti) | 1.9.4 | ISC | Correct-answer and ranking celebration effect |
| [Supabase JavaScript](https://github.com/supabase/supabase-js) | 2.112.3 | MIT | Supabase client |
| [Supabase SSR](https://github.com/supabase/ssr) | 0.12.4 | MIT | Cookie-backed server/client authentication helpers |
| [Google Cloud Vision Node.js client](https://github.com/googleapis/nodejs-vision) | 6.0.0 | Apache-2.0 | Server-only handwriting OCR request client |
| [Kenney Interface Sounds](https://kenney.nl/assets/interface-sounds) | 1.0 | CC0-1.0 | Question, ticking, judging, and rank-reveal sound effects |
| [Kenney Music Jingles](https://kenney.nl/assets/music-jingles) | 1.0 | CC0-1.0 | Final ranking fanfare |
| [Well Done by qubodup](https://opengameart.org/content/well-done) | retrieved 2026-08-15 | CC0-1.0 | Ranking applause; source changed to CC0 on 2024-10-05 |

The complete license texts for installed packages are available in their npm
package directories. Before redistributing a bundled application, regenerate a
full dependency license report from the lockfile and include all required texts.
