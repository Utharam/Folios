import { describe, expect, it } from 'vitest'
import { WEB_SEARCH_PROVIDERS } from './constants'

describe('WEB_SEARCH_PROVIDERS', () => {
  it('contains exactly the BYOK provider values', () => {
    const values = WEB_SEARCH_PROVIDERS.map((p) => p.value)
    expect(values).toEqual(['tavily', 'serper', 'searxng'])
  })

  it('does not offer removed providers', () => {
    const values = WEB_SEARCH_PROVIDERS.map((p) => p.value)
    for (const removed of ['build-in', 'bing', 'bocha', 'querit']) {
      expect(values).not.toContain(removed)
    }
  })

  it('each provider has a non-empty label', () => {
    for (const provider of WEB_SEARCH_PROVIDERS) {
      expect(provider.label).toBeTruthy()
      expect(typeof provider.label).toBe('string')
    }
  })

  it('provider values are unique', () => {
    const values = WEB_SEARCH_PROVIDERS.map((p) => p.value)
    expect(new Set(values).size).toBe(values.length)
  })
})
