[Русский](README.md) · English

# AppUX Lab — Application UX Audit

A fictional repair shop, **Mayak**, has a working booking flow but presents actions and errors as system operations. This interactive case study demonstrates an expert review and a repaired interface instead of relying on static mockups.

[Interactive demo (in Russian)](https://s1lmn.github.io/appux-lab/) · [Sample client audit PDF (RU)](docs/evidence/appux-audit.pdf) · [Evidence and method (RU)](report/AUDIT.md) · [Portfolio copy](portfolio/CASE.md) · [JSON](portfolio/case-card.json)

| Journey | Before | After |
| --- | --- | --- |
| Book a visit | Generic Operations menu; success code without time | Explicit booking action and actionable confirmation |
| Reschedule | Log → Edit → new slot → Apply → Log | Reschedule → new slot → Confirm → My bookings |
| Recover from a taken slot | Error 409 | Plain-language explanation, disabled slot and suggested alternative |

The exact rescheduling route uses **five actions before and four after**. The first booking route uses three actions in both variants. These are deterministic interaction counts, not an experiment with users, time saved or an improvement in business metrics.

## Run locally

Requires Node.js 22+. No dependencies are required to preview the app.

```bash
node scripts/serve.mjs
# Open http://127.0.0.1:4173/
```

```bash
npm ci
npm test
npx playwright install chromium
npm run test:e2e
```

On Linux, use `npx playwright install --with-deps chromium` if system dependencies are missing. `APPUX_CAPTURE=1 npm run test:e2e` regenerates the evidence screenshots.

## Verified

- Five model tests and nine Chromium browser tests: booking, rescheduling, recorded confirmation, error recovery, journey and audit navigation.
- Checked layout at 320, 375, 768 and 1280 CSS px and axe-core scans at four improved or audit states. A keyboard segment and focus on error are covered. No physical device, screen reader or Safari testing; this is not WCAG conformance certification.
- No server writes, payments, network APIs, third-party libraries at runtime, analytics or browser storage. Two demo states are independent and transient.
- The repo includes GitHub Actions for the unit and browser suite, real desktop/mobile screenshots, and a seven-item audit with acceptance checks.

**Stack:** HTML, CSS, ES modules, Node.js, Playwright, axe-core. `docs/` is the static demo; `docs/model.mjs` contains deterministic state transitions, the scenario map and findings.

![Live capture of the before/after interface](docs/evidence/book-comparison.png)
