/// <reference types="vite-plugin-pwa/react" />
/// <reference types="vite-plugin-pwa/client" />

// Directives above make Vite's PWA virtual modules (virtual:pwa-register/react,
// virtual:pwa-register/sw) visible to TypeScript. The actual runtime module is
// provided by vite-plugin-pwa, which is only active in the web production build;
// unit tests alias/mock it in vitest.config.ts.
