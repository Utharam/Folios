// @vitest-environment jsdom

import { readFileSync } from 'node:fs'
import path from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { rendererBackupService } from '@/app/renderer-backup'
import { migrate } from '@/stores/migration'

vi.mock('@/stores/migration', () => ({
  migrate: vi.fn(async () => undefined),
}))

vi.mock('@/stores/migration-error', () => ({
  getMigrationErrorContext: vi.fn(() => ({ configVersion: 1 })),
}))

vi.mock('@/app/renderer-backup', () => ({
  rendererBackupService: {
    cleanupBeforeBootstrap: vi.fn(async () => undefined),
  },
}))

// The MCP bootstrap performs its own settings hydration; keep it inert here.
vi.mock('@/setup/mcp_bootstrap', () => ({}))

async function loadInitializeRenderer() {
  const mod = await import('./bootstrapRenderer')
  return mod.initializeRenderer
}

const bootstrapSourcePath = path.resolve(process.cwd(), 'src/renderer/app/bootstrapRenderer.ts')

describe('initializeRenderer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // The bootstrap module graph is large; allow slow cold transform/runs to finish.
  it('still completes migration-phase initialization without telemetry modules', async () => {
    const source = readFileSync(bootstrapSourcePath, 'utf8')

    expect(source).not.toMatch(/setup\/(ga_init|jk_analytics_init|plausible_init|sentry_init)/)
    expect(source).not.toMatch(/initSentry|initGoogleAnalyticsTracking|initPlausibleTracking|initJkTracking/)

    const initializeRenderer = await loadInitializeRenderer()

    await expect(initializeRenderer()).resolves.toBeUndefined()

    expect(rendererBackupService.cleanupBeforeBootstrap).toHaveBeenCalledTimes(1)
    expect(migrate).toHaveBeenCalledTimes(1)
  }, 60000)
})
