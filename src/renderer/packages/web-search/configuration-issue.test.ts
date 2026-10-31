import { describe, expect, it } from 'vitest'
import { getWebSearchConfigurationIssue } from './configuration-issue'
import { WEB_SEARCH_PROVIDERS } from './constants'

describe('getWebSearchConfigurationIssue', () => {
  it('only offers the BYOK provider set', () => {
    const values: string[] = WEB_SEARCH_PROVIDERS.map((provider) => provider.value)
    expect(values).toEqual(['tavily', 'serper', 'searxng'])
    expect(values).not.toContain('build-in')
    expect(values).not.toContain('bing')
    expect(values).not.toContain('bocha')
    expect(values).not.toContain('querit')
  })

  it('reports missing third-party provider configuration', () => {
    expect(getWebSearchConfigurationIssue({ provider: 'tavily' })).toBe('tavily-api-key')
    expect(getWebSearchConfigurationIssue({ provider: 'serper' })).toBe('serper-api-key')
    expect(getWebSearchConfigurationIssue({ provider: 'serper', serperApiKey: '  ' })).toBe('serper-api-key')
    expect(getWebSearchConfigurationIssue({ provider: 'serper', serperApiKey: 'serper-key' })).toBeNull()
    expect(getWebSearchConfigurationIssue({ provider: 'searxng', searxngBaseUrl: '  ' })).toBe('searxng-instance')
    expect(
      getWebSearchConfigurationIssue({ provider: 'searxng', searxngBaseUrl: 'https://searx.example.com' })
    ).toBeNull()
  })
})
