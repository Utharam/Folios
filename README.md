# Folios

**A quiet workspace for serious discussions.**

Folios is a local-first web app for long-running discussions and research. It is an independent fork of Chatbox CE, built as an installable PWA.

## What it is

- **Rooms** hold a line of thought: a name, one active rule, its own memory, and many discussions.
- **Rules** are reusable instructions shared across rooms. A room has exactly one active rule; rule text stays out of the transcript.
- **Room memory** carries facts across every discussion in the same room.
- **BYOK.** Bring your own model keys. OpenCode Go/Zen and other compatible providers are supported; web search is optional, off by default, and uses your own Tavily, Serper, or SearXNG endpoint.
- **Local-first.** No account, no Folios server, and no telemetry. Data stays in your browser; requests go only to the providers you configure.
- **Installable.** Add Folios to your desktop or home screen and keep the shell and saved conversations available offline.

## Run locally

Requires Node.js 22.13 and pnpm 10.33.

```bash
pnpm install
pnpm dev:web:standalone   # http://localhost:1212
```

Quality gates:

```bash
pnpm check
pnpm test:unit
pnpm build:web
```

The production web build is written to `release/app/dist/renderer`.

## Deploy

Folios is designed for Cloudflare Pages. See [docs/deployment-cloudflare.md](docs/deployment-cloudflare.md) for the exact build command, output directory, headers, redirects, and custom-domain steps.

## License and attribution

Folios is licensed under GPLv3. It is an independent fork of [Chatbox CE](https://github.com/chatboxai/chatbox); upstream code remains under its original license.

Fork source: https://github.com/your-org/folios (placeholder until the owner publishes the repository). Update `FOLIOS_SOURCE_URL` in `src/shared/brand.ts` and this link together.
