# BugButton design

Repository: https://github.com/husnainalyy/bugbutton.git

This file records how the product looks, as it is built. It is the source for color, type and components. The landing page comes first, because it sets the look. The signed-in app, the login, the widget and the emails follow from it, and have their own sections at the end.

When the code and this file disagree, the code wins and this file gets updated.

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

One family: **DM Sans**, loaded in `src/app/layout.tsx` as a variable font with the `opsz` axis. The CSS variable is `--font-dm-sans`. Body, headings, and the footer all use it. There is no second family on the landing page. The dashboard shows prompts and errors in the monospace font of the computer.

Display lines (hero and the statement) are `font-medium`, up to `200px` / `160px` line height, centered, and `whitespace-nowrap`. Keep those two lines short enough to sit inside `980px`. The paragraph under them is `16–18px`, max width `670px`.

Section titles step down: impact `40 / 64 / 80px`, the closing panel `40 / 56 / 72px`, the loop `36 / 44 / 48px`. Eyebrows are `11px` (`12px` below 1024px), uppercase, tracking `0.16em`.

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
| `underline` | Black, bold, uppercase, mint underline | Text actions on white |
| `nav` | Same underline, smaller, 44px high to press | Header “Start free” and “Menu” |
| `ink` | Black pill, white type. Hover turns mint | “Try the demo” in the hero. The one filled button on white |
| `solid` | White pill, black type. Hover turns mint | Primary action on the black closing panel |
| `outline` | White hairline pill. Hover fills white | Second action on the black panel |

Eyebrows are `src/components/ui/eyebrow.tsx`. `ink` on white, `paper` on the black panel. Each has a mint dot.

## Page order

The landing is `/`. The sections stay in this order:

1. Header. Logo, links (How it works, Pricing, The loop, FAQ), “Log in”, “Start free”, “Menu”. Someone who is signed in sees their initials instead, which lead to the dashboard. It hides on the way down and comes back on the way up.
2. Hero. “Report” / “the bug”. The WebGL scene stays as it is. Touching the bar shakes it and throws small solid mint dots, every time: on the way in, while the pointer moves along it, on a tap or swipe, and while a phone scrolls. With less motion asked for, it stays still. It stops drawing while a full-screen window, such as the demo, covers it. “Try the demo” is the only button, for everyone. “Start free” and the dashboard are in the header, and on a phone in the menu.
3. Tool band. Lovable, Cursor, Bolt, v0, Supabase. Names only. No customer logos.
4. Statement. The film slot grows as you scroll, then “Paste” / “the fix” and the plan limits. `#paste`. Pressing the slot plays the film full screen with sound.
5. How it works. Three cards: Report, Evidence, Prompt. `#how`.
6. The loop. Four pinned steps. The hub stays 188px and does not move. `#loop`.
7. Builders is off the page since 31 Dec: its four quotes were made up. `VoicesSection` and `content/voices.ts` stay for real quotes, with the consent of the people in them.
8. Pricing. Sites, reports and how to pay always agree on one plan, price and button. `#pricing`. Billing in the dashboard uses the same component.
9. FAQ. The five product questions. `#faq`.
10. Closing panel. Black, two white pills. `#start`.
11. Footer. White, mint ridges, light wordmark. A contact email, and links to the install guide, terms, privacy and refunds.

`/docs/install`, `/privacy`, `/terms` and `/refunds` share one quiet layout (`src/app/(landing)/_components/doc-page.tsx`): a title, a list of sections, and text.

## The demo

It opens over the page while the address ends in `#demo`, so any link can open it and the Back button closes it. `src/components/landing/demo`, words in `content/demo.ts`.

- A full-screen story. Seven bars at the top, one sentence in display type, one window, and Back and Next below it.
- The color says who you are: yellow is the visitor, mint is the owner, black is the price.
- A hand-drawn arrow with one loop (`src/components/ui/hand-arrow.tsx`) points at the only thing to press. Use it for that and nothing else. In the app it comes with a few words, and everything but the button goes darker. In the owner's scenes it lies between Back and Next, so it never covers what they read.
- In the app's scenes Next is an outline, because the button in the app is the main one. Elsewhere it is solid.
- The example app is Recipe box, the same one as in the film: tomato, yellow and green. Those colors stay inside its window.
- What is shown was really captured by the widget. Only the server of Recipe box is pretended.

## Phones and tablets

The page is checked at 320, 360, 390, 430 and 768px, and on a phone held sideways. Desktop sizes start at 1024px (`lg`).

- Nothing scrolls sideways at 320px. A drawing with a fixed width gets a smaller size for phones, and `tests/system/browser.test.ts` checks the public pages.
- Anything to press is at least 44px high below 1024px. Links inside a sentence are the exception.
- Words are at least 11px, and reading text is 16px. A drawing shrinks with its card, so its words are drawn bigger on small screens.
- The header has no room for “Log in” and “Start free” below 640px. They are two large buttons in the menu instead. Below 1024px the header gets a white back when it returns over text.
- The three “How it works” cards are stacked on a phone, stacked with the picture beside the words on a tablet, and next to each other from 1024px.
- The loop is pinned only from 1024px. Below that the four steps are stacked and the chips stand two by two.
- The film player follows the screen when the phone is turned. Its speaker button turns the sound on and off, because a phone sets the volume with its own buttons.
- `short:` is a Tailwind variant in `globals.css` for a phone held sideways. It gives the hero and the menu smaller sizes, so the first screen still shows “Try the demo”.

## Copy that is allowed on this page

Plan facts, from the product requirements:

- Free: 1 site, 10 reports a month, badge shown.
- Pro: $9 a month or $84 a year, unlimited sites, 500 reports, tickets, ready emails to visitors, badge removed.
- A report has the visitor’s message, a screenshot, console errors, failed requests, and the last clicks. It does not collect passwords or typed input.
- The prompt is for Lovable, Cursor, Bolt, or v0. It is a suggestion next to the raw evidence.
- Visitors never make an account.

Do not invent user counts, star ratings, or result statistics. The plan row is labelled “Plan limits, not customer results.” The Builders quotes use names and portraits made for this page. Replace them with real quotes when there are any, and do not add more made-up ones.

## The dashboard

Its tokens are in `src/app/(dashboard)/dashboard.css`, under `.app`. They have the same names in light and dark, so a component never asks which theme is on. The choice is kept in the cookie `bb-theme`, so the server already draws the right one.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--page` | `#f3f5f4` | `#0b0b0b` | Background |
| `--glass` | White, 66% | White, 5% | Panes |
| `--ink` | `#121212` | `#ededeb` | Text |
| `--quiet`, `--faint` | `#4f4f4c`, `#5f5f5c` | `#a9a9a5`, `#979793` | Second and third text |
| `--pill`, `--on-pill` | `#121212`, `#f6f6f4` | `#ededeb`, `#111` | The main button |
| `--mark` | `#20e7b7` | `#20e7b7` | The mint: the current page, underlines, new reports |
| `--up`, `--down`, `--danger` | Green, rust, red | Lighter versions | Changes in numbers, errors |

- **Frame.** A black dock on the left with icons, tabs for the pages at the top, the plan and the account menu on the right. On a phone the dock is a bar at the bottom.
- **Panes** are `app-pane` with a radius of 22px. Number tiles are solid (`app-tile`) in ink, white, light mint or mint.
- **Buttons** are pills, 40px high: `app-btn`, `app-btn-ink` for the main action and `app-btn-mint`. Inputs are 44px high with a radius of 14px and 16px text, because a phone zooms in on anything smaller.
- **Text** is 14px with figures of equal width. Prompts and errors are `app-code`.
- **Status** is always a word next to its dot, never a color alone.
- **Locked reports** are drawn from empty shapes with the paywall on top. The real words never reach the browser.
- **A new account** sees its own zeros, with the form for its first site on top. Numbers in the dashboard are never made up.

## Login and sign-up

`src/components/ui/pro-sign-in-animation.tsx` holds all four pages: log in, sign up, forgot the password, new password. They share the moving background of the hero. It loads after the form, so the fields work right away.

## The widget

It sits on other people's sites, so it brings its own styles in a Shadow DOM (`widget/src/styles.ts`) and uses DM Sans where the page has it, and the computer's own font where it does not. The owner picks the shape (side tab, corner button or a form in the page), the side, the height, the color, light, dark or automatic, and the words. The text on the color turns black or white by itself, whichever reads better. Normal is a mint side tab that says “Report a bug”.

## Emails

One layout for all of them, `src/lib/email/layout.ts`: the page color of the dashboard, a white card with a radius of 28px, ink text, one black pill button, the mint period after the title, and the logo inside the email. `npm run emails` writes every one to `.next/emails/index.html`.
