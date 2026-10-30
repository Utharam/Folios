# Folios PWA — Design

Date: 2026-10-30
Status: Approved
Product name: Folios. “Room” remains the in-app term for a context container; marketing copy may call a room a folio.

## 1. Intent

Turn the Chatbox CE codebase into an installable web app for serious, long-running discussions and research. Keep the engine that makes Chatbox strong — bring-your-own-key providers, native OpenCode Go/Zen support, web search, local-first storage — and replace the generic "chat box" entry experience with an index of rooms.

A room is a persistent context: a name, one active custom rule, its own memory, and many discussions. The landing page shows room names only. A question can always be started from the corner and lands in an Unsorted room that has its own rule. A helper agent, Liza, sits in the opposite corner and helps with setup.

The product should feel like an index of ongoing lines of thought, not a place that greets you with an empty input box. Visual language: quiet, typographic, dense, anti-slop. No gradients, glassmorphism, mascots, or decorative AI imagery.

## 2. Goals

1. Ship an installable PWA on desktop and mobile browsers from the existing web build.
2. Replace the landing with a rooms-only index: names, Unsorted, create-room row, no previews.
3. Add a room page: discussions list, active rule, room memory, new discussion.
4. Add a shared rules library. A room has exactly one active rule at a time. Rules are reusable across rooms and switchable mid-conversation.
5. Keep rule text out of the transcript. It lives in room/rule settings and is injected as a hidden system prompt.
6. Provide room-scoped memory across all discussions in that room.
7. Add Liza as a setup assistant, separate from rooms and the ask flow.
8. Keep BYOK providers and OpenCode Go/Zen. Web search is optional, off by default, and BYOK-only: the app never ships a shared search key, keyless default, or search backend. Direct browser providers are Tavily and Serper; a user-provided SearXNG-compatible endpoint is also supported.
9. Remove Chatbox AI paid surfaces and all runtime dependencies on `chatboxai.app`.
10. Meet GPLv3 obligations for a distributed fork.

## 3. Non-goals

- Electron, Capacitor, or native mobile builds.
- Accounts, server-side storage, sync, collaboration, or team sharing.
- Remote/public room marketplace or remote copilot catalog.
- Multiple active rules per room or stacked prompts.
- Offline inference. Offline access to the shell and saved conversations only.
- Reworking knowledge base / RAG beyond hiding Chatbox AI-dependent paths.
- Refining the mobile create-room affordance beyond a reachable row (explicitly deferred).
- Analytics, telemetry, Sentry, or growth experiments.

## 4. Anti-goals

- A landing that is a greeting plus an input box.
- Prompt text shown as the first message of a chat.
- Persistent bottom bars competing with content.
- Feature sprawl and settings dumping grounds.
- Generic AI-startup aesthetics.
- Any hard dependency on Chatbox AI, licenses, accounts, or remote config.

## 5. Users and key moments

- **Return to work:** open the app, see rooms, enter one, continue a discussion.
- **Quick question:** tap `+`, type, send. A new discussion is created in Unsorted with Unsorted's active rule.
- **Set up behavior:** open Liza, create a room or a rule, assign the rule, or get an explanation of a setting.
- **Change behavior mid-discussion:** switch the room's active rule from the chat header; it applies from the next message.
- **Cross-discussion continuity:** facts captured in one discussion in a room are available to later discussions in the same room.

## 6. Product model

- **Room** — extends the existing local `CopilotDetail`. Fields: id, name, optional description/avatar, `activeRuleId`, timestamps. Existing `copilotId` on sessions becomes the room link. Remote copilots are removed.
- **Rule** — new shared entity: `{ id, name, content, createdAt, updatedAt }`. Content can be long-form. A rule can be used by many rooms; each room selects one.
- **Discussion** — existing `Session`. Source of truth for room membership is `session.copilotId === room.id`; do not depend on session folders. Multiple discussions per room.
- **Unsorted** — a built-in room (stable id) with its own editable active rule and its own memory. It cannot be deleted. Quick questions from `+` create sessions here.
- **Room memory** — the existing per-copilot memory store, scoped to the room. Used by all discussions in the room. The global memory store remains for legacy sessions but is not part of the new UI.
- **Liza** — a separate setup assistant. Not a room, not a session in the index, no room memory.

## 7. Screens and flows

### 7.1 Landing (`/`)

- Quiet header: Folios, room count, date. No global search bar in MVP.
- Greeting: “Continue.” with a short line (“Open a room to see its discussions. Or start a question with +.”).
- Room list: numbered rows, names only. Serif names, thin separators, no counts, previews, excerpts, or last-message text.
- Unsorted row, visually secondary, with its active rule name shown quietly.
- “Create a room” row at the end of the list (reachable on mobile; no second `+`).
- Bottom-right circular `+`: opens a compact composer anchored above it. Sending creates a new discussion in Unsorted. The composer shows the Unsorted rule name and a “change” affordance.
- Bottom-left “Ask Liza” pill: opens Liza's panel above it.
- No persistent bars. Nothing is docked except the two corner actions.
- Keyboard: room list fully navigable; `+` and Liza reachable by keyboard with visible focus.

### 7.2 Room page (`/rooms/$roomId`)

- Back to all rooms.
- Room name (large serif).
- Meta row: active rule pill (opens switcher), memory count, settings.
- Discussions section: list of discussion titles, last activity, turn count. Titles only; no message previews.
- “+ New discussion” creates a session with the active rule already applied.
- Empty state: “No discussions yet. Start one with [rule name].”
- Room memory note: shared across discussions, not visible as messages; link to review memory.
- Room settings: name, description/avatar optional, active rule, memory on/off, archive room. No delete in MVP.
- The room page never displays the rule's full text outside the rule editor.

### 7.3 Rule switcher

- Popover anchored to the active rule pill on the room page and in the chat header.
- Lists shared rules with the current one selected. Shows usage (“used in 2 rooms”) where useful.
- “Manage rules” opens the library.
- Rule content is editable only in the library/editor, never inline in the transcript.
- Changing the rule makes it the room's active rule and applies from the next message in an open discussion.

### 7.4 Chat

- Reuse the existing Chatbox chat surface and composer. Do not redesign the transcript.
- Header shows the room name and a quiet active-rule pill; clicking it opens the switcher.
- No rule text or synthetic “system” message at the top of the transcript.
- Switching the rule mid-discussion applies to the next message; the existing prompt-context snapshot is invalidated/rebuilt for the new rule.
- Room memory is available across discussions; memory tools write to the room scope.
- Offline: sending is disabled with a clear message; existing history remains readable.

### 7.5 Rules library (`/settings/rules` or `/rules`)

- List of rules with name, short excerpt, usage count, last edited.
- Create, edit, duplicate, delete.
- Deleting a rule that is active in any room is blocked; show where it is used and let the user reassign first.
- One rule per room is enforced by the data model, not just the UI.

### 7.6 Liza

- Bottom-left pill on the landing; also available from room pages.
- Opens a compact panel above the pill, not a persistent dock.
- MVP actions: create a room, create a rule from a description, assign a rule to a room, explain a setting, open the relevant settings screen.
- Actions are previewed and confirmed. No destructive action without explicit confirmation.
- If a model/provider is configured, Liza can phrase guidance conversationally; otherwise she runs deterministic step-by-step flows. Onboarding must work with zero providers configured.
- Liza is an app-setup assistant, not a research participant. She does not appear in rooms or sessions and does not use room memory.

### 7.7 Mobile

- Same information architecture: room index, corner `+`, corner Liza.
- Both corner actions sit in thumb reach; safe-area insets respected.
- “Create a room” is a row at the end of the room list. Refining its prominence is deferred.
- Chat and room pages collapse to single column.

## 8. Technical approach

### 8.1 Web build and PWA

- Use the existing web target: `pnpm dev:web:standalone`, `pnpm build:web`, output served from `release/app/dist/renderer`.
- Add a web app manifest: name, short name, start URL `/`, scope `/`, display `standalone`, theme/background colors, 192/512/maskable icons, Apple touch icon and meta tags.
- Add a service worker for the app shell. Recommended: `vite-plugin-pwa` in the web build config, with `registerType: 'prompt'` so a mid-conversation reload never happens automatically.
- Precache hashed build assets. Navigation requests use network-first with cached `index.html` fallback. Never cache provider API calls, web-search requests, or cross-origin responses.
- Update flow: detect a new service worker, show a quiet “Update available” toast with Reload.
- Call `navigator.storage.persist()` where available to reduce eviction risk.
- PWA requires HTTPS except on localhost. Deployment is static hosting; no server runtime, unless the proxy decision below changes that.
- Data remains in IndexedDB (already used throughout the renderer). No server sync.
- BYOK keys are stored locally in browser storage. State this plainly in onboarding: the keys never leave the device except in requests to the chosen provider.
- CORS reality in the browser (verified 2026-10-30): OpenCode Go/Zen, OpenRouter, OpenAI, Gemini, Groq, Mistral, and Anthropic (with the direct-browser header) answer browser preflights. Tavily and Serper send CORS headers. Exa, Brave, and keyless Bing scraping do not. A static PWA can support most chat providers and two direct BYOK search providers without a backend.
- Deployment: Cloudflare Pages on the owner's domain at the root path. Static hosting is enough for the PWA and for direct Tavily/Serper BYOK search. No search key is shipped by the app, so there is no shared-cost or abuse surface. A Cloudflare Worker is optional later if a provider without CORS must be proxied. Workers cannot host SearXNG itself.
- Remove the `useProxy` route to `cors-proxy.chatboxai.app`. If a self-hosted proxy is added later, it is a new, documented endpoint, not a hidden Chatbox service.

### 8.1.1 Search backends evaluated

- **Open WebUI** is an AI chat frontend, not a search API. It integrates SearXNG, DDGS, Brave, Tavily, etc. internally and does not expose a standalone search endpoint. Running it would add a server and route chats through it without solving browser CORS. Not part of this design.
- **DuckDuckGo**: no official full web-search API. The Instant Answer API is CORS-friendly but returns abstracts, not web results. HTML scraping is CORS-blocked. Usable only behind a backend/proxy (or through SearXNG/DDGS).
- **Brave Search API**: official API, no browser CORS (preflight returns 405). Requires a proxy/backend. $5 per 1,000 requests with $5 monthly free credit, card required. Post-MVP unless the user brings their own proxy.
- **Exa**: no browser CORS (preflight returns 204 without `Access-Control-Allow-Origin`). A static PWA cannot call it directly; BYOK Exa would require a user-supplied proxy. Post-MVP unless the user brings their own endpoint.
- **Tavily**: verified browser CORS. BYOK plan is 1,000 credits/month free with a key, no card. Keyless mode exists but is intentionally not used: the app must not provide a shared/keyless search budget.
- **Serper**: verified browser CORS preflight (`204` with `Access-Control-Allow-Origin: *`). 2,500 free queries at signup, no card, then paid prepaid credits. Good optional Google-results provider; the free grant does not renew.
- **SearXNG**: self-hosted metasearch engine. Enable `search.formats: [html, json]`, expose it over HTTPS behind a reverse proxy that adds `Access-Control-Allow-Origin`, and query `/search?q=…&format=json`. Aggregates DuckDuckGo, Brave, Google, Bing, etc. No API key; the operator protects it with rate limits/allowlists. Requires a separate host; Cloudflare Pages/Workers cannot run it. Supported as a user-provided endpoint.

Models/providers with native web search remain available through their own BYOK keys; that is a separate path from the `SearchProvider` and does not require a search API key.

The PWA should model search as one `SearchProvider` interface with a normalized `{ title, url, snippet }` result shape. Built-in providers: Tavily (BYOK), Serper (BYOK), and a custom SearXNG-compatible JSON endpoint. Search is off until the user configures a provider. No backend or Docker is required for the MVP. Exa/Brave can be added later behind a user-provided proxy endpoint.

### 8.2 Room model and migration

- Extend the local copilot record with `activeRuleId`. Keep `prompt` for backward compatibility but stop using it as a live prompt.
- Migrate on first run: for each local copilot with a non-empty `prompt`, create a rule named after the room, set it active, and leave existing sessions untouched. Create the built-in Unsorted room if absent.
- Existing sessions with no `copilotId` are shown under Unsorted. Unsorted reuses the existing global memory store, so legacy sessions keep their memory scope. Global memory is effectively Unsorted's memory and is not exposed as a separate concept.
- Remove seeded demo sessions and featured remote copilots from new installs (`src/renderer/setup/init_data.ts`, `src/renderer/packages/initial_data.ts`). Do not ship `static.chatboxai.app` / `download.chatboxai.app` demo assets.
- Every room has exactly one active rule. A built-in neutral rule (“Default researcher”) exists from first run; new rooms and Unsorted start with it until the user changes it. A new-room flow may offer “choose existing rule / create a rule,” but skipping still yields the default rule, never a null active rule.
- Query room discussions by `copilotId`. Existing session folders stay as-is and are not the room source of truth.
- Removing remote copilots: remove catalog fetching, featured/search routes, usage reporting, and remote detail modals. Local “My Copilots” becomes “Rooms.”

### 8.3 Rules and hidden injection

- Rules persist beside rooms in the same renderer storage layer; include them in backup/export.
- Chat mode currently persists the copilot prompt as a visible `system` message when a session is created (`src/renderer/routes/index.tsx:283`). Remove that path for rooms.
- Capture the active rule content into the session prompt-context snapshot's `copilotPersona` field at conversation start. The schema already has this field (`src/shared/types/agent-persona.ts:152`).
- Extend chat-mode prompt assembly to use the snapshot's `copilotPersona` as the hidden system/persona prompt, mirroring agent mode, instead of requiring a persisted system message.
- The active room rule is the authoritative persona/system prompt for that room's chats. It replaces the per-session system-prompt editor and the global default-prompt setting for room chats. App-level instructions (response language, memory, time reminders, tool guidance) are appended after it, never before.
- Hide the per-session system-prompt editor in room chats. The rule text is editable only in the rules library. Existing non-room/legacy sessions keep their old behavior.
- On rule switch in an open discussion: update the room's `activeRuleId`, refresh/invalidate the session snapshot's `copilotPersona`, and rebuild the system prompt on the next generation. Accept the provider prompt-cache miss; correctness beats caching here. Editing the active rule's text behaves the same way: applies from the next message.
- Do not retroactively modify existing transcripts or delete historical messages. New behavior applies to new generations.

### 8.4 Room memory

- Reuse the existing per-copilot memory implementation. It already resolves a copilot memory scope and injects memories in both agent and chat mode (`src/renderer/stores/session/agent-harness.ts:372`, `:233`).
- Rooms get their own memory on by default. The memory scope is the room id. Unsorted reuses the existing global memory store so legacy roomless sessions keep their scope.
- Memory “off” means memoryless for that room: no read and no write, and no fallback to global memory. Falling back would leak context across rooms. This is a deliberate change from the current copilot toggle behavior.
- The snapshot freezes memories at conversation start, so a discussion sees the room memory as of its start; later discussions see newer entries. Keep this behavior for prompt stability. A manual memory edit invalidates the snapshot and applies from the next message in an open discussion; memory-tool writes persist but do not rewrite the current snapshot.
- Expose memory count on the room page and a review/edit surface.
- The global memory store is reachable only through Unsorted in the rooms UI.

### 8.5 Removing Chatbox AI and other paid surfaces

Remove or disable:

- Chatbox AI as a selectable provider and as the default model (`src/shared/defaults.ts:21`).
- License activation, account, upgrade, plan, and expired-license UI.
- Remote copilot catalog, featured/search routes, and usage reporting.
- “Build-in” web search (`https://api.chatboxai.app/api/tool/web-search`) and Chatbox AI cloud file parsing.
- Remote config/feature flags that call `chatboxai.app`; replace with local defaults.
- Analytics/JK events, Sentry, and ads/banners.
- Chatbox-hosted artifact preview (`artifact-preview.chatboxai.app`), link parsing (`cors-proxy.chatboxai.app/api/fetch-webpage`), client notifications (`api/assets.chatboxai.app`), and seeded demo assets (`static/download.chatboxai.app`). If a local sandboxed preview is feasible, keep artifact rendering; otherwise hide the feature.

Keep:

- OpenCode Go and OpenCode Zen as first-class providers.
- All other BYOK providers and custom OpenAI-compatible providers.
- Web search is optional and BYOK-only: Tavily (user key, 1,000 credits/month free), Serper (user key, 2,500 signup queries), and a custom SearXNG-compatible JSON endpoint (user-hosted). No shared/keyless provider, no app-funded search budget. Bing scraping, Brave direct, Exa direct, and Chatbox “build-in” search are removed.
- Local file parsing, BYOK image generation, agent mode, and local model features that do not call Chatbox services.

Onboarding: first run has no implicit model. Prompt the user to configure a provider (OpenCode Go/Zen or custom). Until configured, `+` shows a setup action instead of sending. Verify with a check/test that no automatic runtime requests go to `chatboxai.app`; user-initiated help/documentation links are allowed. Remove the `useProxy` route to `cors-proxy.chatboxai.app`.

### 8.8 App shell and navigation

- The current root always renders the session sidebar (`src/renderer/routes/__root.tsx:401`). The Rooms shell removes that sidebar.
- Landing: header with Folios, date, and a quiet overflow menu for Settings, Search, and Archived. “Ask Liza” remains the setup entry point.
- Room page: back to all rooms, room title, rule pill, memory, settings gear.
- Chat: back to room, room name, rule pill, memory, overflow menu.
- Search, archived discussions, data/backup, provider settings, appearance, and web search all remain reachable from the overflow menu or room settings. Nothing is a persistent vertical bar.
- Reuse the existing settings modal/routes rather than rebuilding settings. Only the shell chrome changes.

### 8.6 Liza implementation

- A renderer-only assistant panel with a small action registry. Deterministic flows are the baseline; optional LLM phrasing uses the user's selected model and key. No app-funded model or shared key.
- Read-only access to current rooms, rules, and settings; write actions go through explicit confirmation and reuse the same mutations as the UI.
- No autonomous destructive actions, no background agent loop, no room/session footprint.
- Liza's onboarding flow must cover: add a provider, create a room, create a rule, assign a rule, start a discussion.

### 8.7 Design system

- Reuse existing Mantine/Tailwind tokens where practical; new landing and room surfaces follow the approved mockups.
- Serif display for room names and headings (system serif stack; no heavy font download). Sans for UI text.
- One accent color used sparingly. Thin rules, generous vertical rhythm, no shadows beyond floating surfaces.
- Liza is a monogram, not a mascot.
- Motion limited to short opacity/translate transitions; respect `prefers-reduced-motion`.
- Accessibility: focus-visible states, keyboard navigation for room list and switchers, ARIA labels for corner actions and popovers, contrast checks.

## 9. Success criteria

- Installable PWA on desktop Chromium and iOS Safari; cold start offline shows the shell and saved rooms/discussions.
- A user can create a room, create a rule, assign it, start multiple discussions, switch the rule mid-discussion, and see no rule text in the transcript.
- Room memory carries across discussions in the same room.
- `+` works from the landing and lands in Unsorted; Unsorted's rule is editable.
- No automatic runtime calls to `chatboxai.app`; no Chatbox AI/license/account UI remains. User-initiated help links are allowed.
- OpenCode Go/Zen work with a user key. Search works when the user supplies their own Tavily/Serper key or a SearXNG endpoint; with no search configured, the app makes no search requests.
- `pnpm check`, `pnpm test:unit`, and `pnpm build:web` pass; Lighthouse PWA installability passes.

## 10. Verification

- Unit/component tests: rule selection and one-active-per-room invariant, hidden prompt assembly, snapshot invalidation on rule switch, room memory scope, migration of existing copilots, Unsorted behavior.
- Build smoke test: web build produces manifest and service worker; no automatic `chatboxai.app` API calls remain (`cors-proxy`, `api.chatboxai.app`, artifact preview, notifications). User-initiated links are exempt.
- Manual PWA checklist: install, offline reload, update prompt, storage persistence, iOS add-to-home-screen.
- Manual product checklist: landing, room page, rule switcher, chat header pill, Liza setup with zero providers.
- Run `pnpm lint` / `pnpm check` as configured by the repo.

## 11. Decisions made (builder calls, open to correction)

- Unsorted discussions stay in Unsorted. Moving a discussion to a room is post-MVP.
- Roomless legacy sessions are shown under Unsorted, and Unsorted uses the existing global memory store.
- A rule switch or rule edit applies to the next message in the current discussion, not only to new discussions. Manual memory edits also apply from the next message.
- The active rule is the authoritative hidden system prompt for room chats; per-session system-prompt editing is hidden there.
- Every room has exactly one active rule; a built-in “Default researcher” rule covers first run and new rooms until changed.
- Room memory is on by default. “Off” means memoryless, not fallback to global.
- The global session sidebar is removed from the Rooms shell; settings/search/archive live in an overflow menu or room settings.
- Liza's MVP is guided setup with optional LLM phrasing; no autonomous agent.
- Analytics, Sentry, ads, remote config, remote rooms, and team sharing are removed.
- Chatbox AI-dependent features (cloud parsing, build-in search, artifact preview service, link parsing, notifications) are removed/hidden; BYOK/local features stay.
- Rooms are archived, not deleted, in MVP. Rule deletion is blocked while in use.
- Product name is Folios. “Room” remains the in-app term for a context container; a room may be introduced as a folio in marketing copy.
- First run has no default model.
- Search is BYOK-only and off by default. The app ships no search key, no keyless mode, and no search backend. MVP providers: Tavily BYOK, Serper BYOK, and a user-provided SearXNG-compatible endpoint. Exa/Brave are post-MVP unless the user brings their own proxy endpoint. This set is confirmed.
- Every agent uses the user's own provider key. Liza, chat, and agent mode never draw on an app-funded model.
- Hosting is Cloudflare Pages at the root path on a new origin/domain. Existing Chatbox web data migrates via backup import, not the old origin's IndexedDB.
- No Cloudflare Worker is required for MVP. If a user wants to proxy a non-CORS provider, that is their endpoint, not an app-operated service.
- Keep BYOK image generation and agent mode; hide Chatbox AI-dependent knowledge-base paths. No objection raised.

## 12. Open questions for the product owner

None. The design and product name are approved.
