import path from 'node:path'
import { describe, expect, test } from 'vitest'
import webConfig from '../../vite.config.web'

describe('vite.config.web', () => {
  test('aliases the PWA virtual module to the no-op stand-in for standalone dev', () => {
    const alias = webConfig.resolve?.alias as Record<string, string>
    expect(alias['virtual:pwa-register/react']).toBe(
      path.resolve(__dirname, '../../src/renderer/components/pwa/pwa-register-noop.ts')
    )
  })
})
