# Folios brand

## Name

Folios by [Utharam](https://utharam.in). A room may be called a folio in marketing copy; the app UI keeps “room.”

Tagline: **A quiet workspace for serious discussions.**

Production origin: **https://folios.utharam.in**  
Source: **https://github.com/Utharam/Folios**

## Mark

- App icon: full-bleed ink `#1d1d1f` square, cream `#f5f5f7` serif **F** (Georgia-like), centered.
- Source SVG: `src/renderer/static/folios-mark.svg`.
- Generated PNGs: `src/renderer/public/icons/folio-180.png`, `folio-192.png`, `folio-512.png`, `folio-maskable-512.png`, `src/renderer/public/favicon.png`.
- No gradients, mascots, chat bubbles, or Chatbox marks.
- In-app title bar: wordmark only. “Folios” in Georgia/system serif, 16px, weight 600, letter-spacing −0.01em, ink/primary text color.

## Palette

- Ink: `#1d1d1f`
- Paper: `#f5f5f7`
- Muted line: `#d1d1d6`
- Existing app accent tokens stay unchanged for now; the brand is ink/paper.

## Typography

- Display: Georgia, “Times New Roman”, serif.
- UI: the existing system sans stack.

## Voice

- Quiet, precise, editorial.
- No “unleash”, “supercharge”, “AI-powered”, emoji, or exclamation marks.
- Say what is local and what is the user’s key.

## Copy

- About intro: “Folios is a local-first workspace for long-running discussions and research. Bring your own model keys; your conversations stay on this device.”
- Privacy: “No account. No Folios server. Data stays in your browser, and requests go only to the model and search providers you configure.”
- Attribution: “Folios is an independent fork of Chatbox CE, licensed under GPLv3. Upstream: https://github.com/chatboxai/chatbox.”
- Fork source: https://github.com/Utharam/Folios

## Surfaces to brand

- `AppTitleBar` wordmark
- `/about` page
- splash screen in `src/renderer/index.html`
- PWA manifest/icons/favicon/social meta
- exported chat HTML (`src/renderer/lib/format-chat.tsx`)
- `package.json` / `release/app/package.json`
- README and Cloudflare deployment doc
- `/guide` becomes a redirect to `/` so the legacy Chatbox onboarding is not a brand surface
