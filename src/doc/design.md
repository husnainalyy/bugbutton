# BugButton landing design

Repository: https://github.com/husnainalyy/bugbutton.git

This file records the landing page as it is built. It is the source for color, type, and the pieces already on the page.

`CLAUDE.md` section 5 describes a different system (yellow `#FFD60A`, Schibsted Grotesk, no pills). Where that section and this file disagree, the live landing wins. Do not restyle the landing to match section 5.

## Color

The page is white, black, and one mint accent. Tokens live in `src/app/globals.css`.

| Role | Value | Where it shows |
| --- | --- | --- |
| Page | `#ffffff` | Background, cards, the hub |
| Ink | `#000000` | Headlines, body, primary buttons on white |
| Wordmark ink | `#14140F` | `bugbutton-logo.svg` strokes |
| Accent | `#00ffc2` | `--accent`. Bright mint |
| Accent, used | `#20e7b7` | `--accent-muted`. The period on headlines, selection, underline, eyebrow dot, logo dot |
| Muted surface | `#f7f7f7` | `--secondary`, `--muted` |
| Hairline | `#d2d2d2` | Borders, inputs, footer rules |
| Quiet type | `rgb(0 0 0 / 50%)`, `#545454`, `#6b6b6b` | Captions, diagram labels, footer muted links |
| Diagram gray | `#868686`, `#c8c8c8` | Connector lines and dots |
| Closing panel | `#000000` | The block under the FAQ. Type is white |
| Footer mint | `#00c896` | Ridge hover and the nearest ridge. Deeper ridge tones: `#0a8f6a`, `#0b2e22` |

Selection is mint with black text: background `#20e7b7`, color `#000`.

Mint is a mark, not a fill for large areas. It colors the headline period, link underlines, the eyebrow dot, selection, and the logo dot. The closing panel stays black. Its two actions stay white.

## Type

One family: **DM Sans**, loaded in `src/app/layout.tsx` as a variable font with the `opsz` axis. The CSS variable is `--font-dm-sans`. Body, headings, and the footer all use it. There is no second family on the landing page.

Display lines (hero and the statement) are `font-medium`, up to `200px` / `160px` line height, centered, and `whitespace-nowrap`. Keep those two lines short enough to sit inside `980px`. The paragraph under them is `16–18px`, max width `670px`.

Section titles step down: impact `40 / 64 / 80px`, the closing panel `40 / 56 / 72px`, the loop `36 / 44 / 48px`. Eyebrows are `11px`, uppercase, tracking `0.16em`.

## Shape

Base radius is `5px` (`--radius`). Inputs, the FAQ link focus, and the statement video use it. The video also has a 1px hairline, because the film's close-ups are white on a white page.

Pills are `rounded-full`. That includes eyebrows, the header and closing-panel buttons, the loop chips, and the orbit nodes. Do not flatten those into `5px` rectangles. The landing already uses pills.

## Logo

Files in `public/logos`. Use them as images. Do not inline the SVG. The files carry a large metadata block, and inlining it bloats the page.

| File | Surface |
| --- | --- |
| `bugbutton-logo.svg` | Light backgrounds. Header, footer. Strokes `#14140F`, dot `#1EE7B7` |
| `bugbutton-logo-dark.svg` | The open menu, which is dark. White strokes |
| `bugbutton-mark.svg` | The mark alone: custom cursor, integrations hub, the Teams card, example avatars |
| `bugbutton-mark-dark.svg` | Dark surfaces, when the mark sits on black |

Favicon is `public/apple-icon.ico` (the dark “b” badge). `layout.tsx` and `manifest.ts` both point at it. Do not add `app/icon.svg` or `app/apple-icon.png`. Those files override the ico.

The mark’s mint dot is not the center of the image. The SVG viewBox is `-4 2 44 60`, and the dot sits about 63% of the way down. When the mark is centered in a circle, position it with `transform: translate(-50%, -63%)`, not a Tailwind percent translate (those did not resolve on the hub image). The hub uses an inline height of `size * 0.46`. The Teams card uses `height: 22%`.

## Buttons

Shared component: `src/components/ui/button.tsx`.

| Variant | Look | Use |
| --- | --- | --- |
| `underline` | Black, bold, uppercase, mint underline | Hero and other text actions on white |
| `nav` | Same underline, smaller | Header “Start free” |
| `solid` | White pill, black type. Hover turns mint | Primary action on the black closing panel |
| `outline` | White hairline pill. Hover fills white | Second action on the black panel |

Eyebrows are `src/components/ui/eyebrow.tsx`. `ink` on white, `paper` on the black panel. Each has a mint dot.

## Page order

The landing is `/`. The sections stay in this order:

1. Header. Logo, links (How it works, Pricing, The loop, Examples, FAQ), “Start free”.
2. Hero. “Report” / “the bug”. The WebGL scene stays as it is.
3. Tool band. Lovable, Cursor, Bolt, v0, Supabase. Names only. No customer logos.
4. Statement. “Paste” / “the fix”, then the plan limits. `#paste`. The pricing section (`#pricing`) comes before the FAQ.
5. How it works. Three cards: Report, Evidence, Prompt. `#how`.
6. The loop. Four pinned steps. The hub stays 188px and does not move. `#loop`.
7. Builders. Four testimonials. Names and portraits were made for this page. `#examples`.
8. FAQ. The five product questions. `#faq`.
9. Closing panel. Black, two white pills. `#start`.
10. Footer. White, mint ridges, light wordmark. Privacy is not linked yet. That page is not built.

## Copy that is allowed on this page

Plan facts, from the product requirements:

- Free: 1 site, 10 reports a month, badge shown.
- Pro: $9 a month, unlimited sites, 500 reports, badge removed.
- A report has the visitor’s message, a screenshot, console errors, failed requests, and the last clicks. It does not collect passwords or typed input.
- The prompt is for Lovable, Cursor, Bolt, or v0. It is a suggestion next to the raw evidence.
- Visitors never make an account.

Do not invent user counts, star ratings, or result statistics. The plan row is labelled “Plan limits, not customer results.” The Builders quotes use names and portraits made for this page.
