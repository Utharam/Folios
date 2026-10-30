import { describe, expect, it } from 'vitest'
import { getWebSearchConfigurationIssue } from './configuration-issue'
import { WEB_SEARCH_PROVIDERS } from './constants'

describe('getWebSearchConfigurationIssue', () => {
  it('does not allow the removed Chatbox built-in search provider', () => {
    const values: string[] = WEB_SEARCH_PROVIDERS.map((provider) => provider.value)
    expect(values).not.toContain('build-in')
    expect(getWebSearchConfigurationIssue({ provider: 'bing' })).toBeNull()
  })

  it('reports missing third-party provider configuration', () => {
    expect(getWebSearchConfigurationIssue({ provider: 'tavily' })).toBe('tavily-api-key')
    expect(getWebSearchConfigurationIssue({ provider: 'bocha' })).toBe('bocha-api-key')
    expect(getWebSearchConfigurationIssue({ provider: 'querit' })).toBe('querit-api-key')
    expect(getWebSearchConfigurationIssue({ provider: 'searxng', searxngBaseUrl: '  ' })).toBe('searxng-instance')
  })
})
