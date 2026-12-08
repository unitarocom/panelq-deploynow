# PANEL Q LP design QA

Date: 2026-10-24

## Reference and visual review

- Reference: `docs/design/panel-q-lp-concept-3-v4.png`, selected concept 3.
- Combined comparisons reviewed: `docs/design/lp-qa-hero-comparison.jpg` and `docs/design/lp-qa-full-comparison.jpg`. The reference and actual browser render are in the same input.
- Preserved white/navy/yellow identity, device-led hero, white answer panels before grading, red correct / blue incorrect states, host control preview, gold awards, four steps, three device roles and event scenes.
- Deliberate requested differences: expanded vertical spacing instead of compressing the whole page into the original image; organizer-concerns/solution bridge below hero; plans, operator and FAQ sections. All copy is real HTML, not a full-page screenshot.

## Fixed during review

- P2: Answer samples were typeset. Replaced them with 12 separately drawn transparent handwriting images across the main board, flow thumbnails, presentation preview, host list, demo and pickup dialog. Four distinct incorrect answers: エベレスト / 高尾山 / わかりません / 大山. Correct answers also vary in spelling and penmanship.
- P2: White handwritten strokes must remain visible after judgment. Browser verified 8 red correct panels and 4 blue incorrect panels, with white strokes and intact transparency.
- P2: QR SVG lacked XML namespace. Regenerated the standalone SVG and verified its visible rendering.
- P2: Mobile canvas aspect ratio could distort submitted drawings. Drawing canvas dimensions now follow its rendered aspect ratio; submitted images use object-fit contain.
- P2: Mobile heading could strand the last character on a line. Preserved the authored line breaks at the mobile breakpoint.

## Browser and functional evidence

- Desktop render: 1280 × 720 viewport, 1265px content width; full-page capture `docs/design/lp-desktop-final.jpg` (1265 × 9283).
- Handwriting before/after: `docs/design/lp-handwriting-before.jpg`, `docs/design/lp-handwriting-graded.jpg`.
- Mobile render: 390 × 844 viewport; content scrollWidth 375px, no horizontal page overflow. Evidence: `docs/design/lp-handwriting-mobile.jpg`.
- All 12 answer images loaded; exact alt text is preserved for screen readers.
- Main reveal toggle: white → 8 red + 4 blue → white.
- Repeated pickup checked with 大山 followed by わかりません; close and reopen work.
- Earlier implementation checks: host bulk/individual grading, local text and drawing submission, manual drawing grading, ranking steps, mobile menu and keyboard-accessible FAQ/dialog controls.
- Local demo is explicitly a single-browser sample, not multiplayer event hosting. Pricing is not invented; mosaic is marked as planned. No participant answers are sent to a server.
- Static source check: 74 HTML asset references, 11 anchors, 50 unique IDs; no missing references or legacy full-page screenshot rendering. JavaScript syntax check passed.

Result: passed for the LP preview scope; no open P0/P1/P2 visual issues identified in the reviewed views. Actual iOS hardware and production multiplayer testing are outside this static LP change.
