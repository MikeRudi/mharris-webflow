# Responsive text audit — 7 December 2026

Status: awaiting Michael's review. No fixes applied and no tracker approvals changed.

Staging: https://imprint-engine-v2.webflow.io/

Checked 86 published URLs at 991, 768, 390 and 320px (344 page/viewport runs,
no load errors). Scope includes one long-title blog post and one long-title
success story; other CMS detail pages were not checked individually.
Automated text/container geometry checks were followed by visual confirmation
of suspects. Intentional offscreen slider cards and floating homepage artwork
were excluded. Homepage scrolling scenes were checked separately, and its four
process panels were also checked at 320, 360, 375 and 390px.

## Confirmed issues

All confirmed clipping is on the right edge.

| Page path | Widths | Affected content |
| --- | --- | --- |
| `/` | 320px | Catalogue PRINT label extends roughly 21px past viewport. Process cards 1, 2 and 4 clip body text by roughly 4–9px inside the card. |
| `/solutions-by-product/solutions-by-custom-products` | 320px | Subtle card body copy extends beyond the right edge; glyph clipping roughly 3px. |
| `/solutions-by-use-case/solutions-by-online-company-store` | 320px | “We have helpful customer service around the world” callout clips heading, paragraph and CTA at the panel edge. |
| `/company/global-infrastructure` | 320px | Country-card bullet text clips inside its list: United States, India, Ireland and Australia. |
| `/resources/iex-rebate-calculator` | 320, 390px | Partnership column in How it works extends beyond viewport; substantially clipped at 320px, last heading letters clipped at 390px. |
| `/product/iex-rebate` | 320, 390px | Same Partnership column issue. |
| `/product/integrations` | 320, 768px | Hero heading “Supercharged” and introductory list overflow on 320px; third “Celebrate the big day” card clips heading/body at 768px. |
| `/product/academy` | 320, 390px | Fixed-width right-hand cards extend beyond screen, clipping headings, descriptions and links. |
| `/privacy-policy` | 320px | Long app.retention.com opt-out URL does not wrap sufficiently. |
| `/legal/t-o-s` | 320px | URL and email in 26. Modification extend beyond viewport. |
| `/terms-conditions` | 320, 390px | Children's age notice contains NOONEYOUNGERTHAN13YEARSOLDMAYPROVIDEANYINFORMATIONTOTHE without spaces, causing major overflow. |

No confirmed top/bottom clipping or issues at 991px in the tested states.
The sampled blog post and success story passed at all four widths:

- `/blog/why-branded-merchandise-is-the-missing-piece-in-your-abm-direct-mail-strategy`
- Success story whose slug begins `/success-stories/earning-walmarts-trust`

These findings describe the published state during this audit, not all possible
viewport widths or every interaction state. Recheck affected sections after fixes.

## Evidence

Screenshots and raw scan results are saved beside this report in
`audit-evidence/2026-12-07/`. The JSON includes full tested URLs and element selectors.
