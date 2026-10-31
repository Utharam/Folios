import { beforeEach, describe, expect, it, vi } from 'vitest'

// Mock the settings actions before importing the module under test
vi.mock('@/stores/settingActions', () => ({
  getExtensionSettings: vi.fn(),
  getLanguage: vi.fn(() => 'en'),
}))

// Mock the search providers to avoid actual network calls
vi.mock('./tavily', () => {
  return {
    TavilySearch: class {
      constructor(private readonly apiKey: string) {}
      search = vi.fn().mockImplementation(async () => {
        if (this.apiKey === 'failing-key') throw new Error('Tavily unavailable')
        return { items: [{ title: 'Tavily Result', snippet: 'test', link: 'https://example.com' }] }
      })
    },
  }
})

vi.mock('./serper', () => {
  return {
    SerperSearch: class {
      constructor(private readonly apiKey: string) {}
      search = vi.fn().mockImplementation(async () => {
        if (this.apiKey === 'failing-key') throw new Error('Serper unavailable')
        return { items: [{ title: 'Serper Result', snippet: 'test', link: 'https://example.com' }] }
      })
    },
  }
})

vi.mock('./searxng', () => {
  return {
    normalizeSearxngBaseUrl: (baseUrl: string) => baseUrl.trim().replace(/\/+$/, ''),
    SearxngSearch: class {
      constructor(private readonly baseUrl: string) {}
      search = vi.fn().mockImplementation(async () => ({
        items: [{ title: `SearXNG Result ${this.baseUrl}`, snippet: 'test', link: 'https://example.com' }],
      }))
    },
  }
})

import { getExtensionSettings } from '@/stores/settingActions'
import { testWebSearchConnection, webSearchExecutor } from './index'

const mockGetExtensionSettings = vi.mocked(getExtensionSettings)

describe('webSearchExecutor', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it.each([
    {
      provider: 'tavily',
      settings: { provider: 'tavily', tavilyApiKey: 'test-key' },
      expectedTitle: 'Tavily Result',
    },
    {
      provider: 'serper',
      settings: { provider: 'serper', serperApiKey: 'test-key' },
      expectedTitle: 'Serper Result',
    },
    {
      provider: 'searxng',
      settings: { provider: 'searxng', searxngBaseUrl: 'https://searx.example.com' },
      expectedTitle: 'SearXNG Result https://searx.example.com',
    },
  ])('constructs the $provider adapter', async ({ provider, settings, expectedTitle }) => {
    mockGetExtensionSettings.mockReturnValue({
      webSearch: settings,
    } as ReturnType<typeof getExtensionSettings>)

    const result = await webSearchExecutor({ query: `adapter ${provider}` }, {})

    expect(result.searchResults).toHaveLength(1)
    expect(result.searchResults[0].title).toBe(expectedTitle)
  })

  it('returns different results for different providers with same query', async () => {
    mockGetExtensionSettings.mockReturnValue({
      webSearch: { provider: 'tavily', tavilyApiKey: 'test-key' },
    } as ReturnType<typeof getExtensionSettings>)

    const tavilyResult = await webSearchExecutor({ query: 'test query' }, {})
    expect(tavilyResult.searchResults).toHaveLength(1)
    expect(tavilyResult.searchResults[0].title).toBe('Tavily Result')

    // Same query but different provider should NOT return cached Tavily results
    mockGetExtensionSettings.mockReturnValue({
      webSearch: { provider: 'serper', serperApiKey: 'test-key' },
    } as ReturnType<typeof getExtensionSettings>)

    const serperResult = await webSearchExecutor({ query: 'test query' }, {})
    expect(serperResult.searchResults).toHaveLength(1)
    expect(serperResult.searchResults[0].title).toBe('Serper Result')
  })

  it('returns cached results for same provider and query', async () => {
    mockGetExtensionSettings.mockReturnValue({
      webSearch: { provider: 'tavily', tavilyApiKey: 'test-key' },
    } as ReturnType<typeof getExtensionSettings>)

    const result1 = await webSearchExecutor({ query: 'cached query' }, {})
    const result2 = await webSearchExecutor({ query: 'cached query' }, {})

    // Both should return same results (cached)
    expect(result1.searchResults).toEqual(result2.searchResults)
  })

  it('uses a distinct cache key for the SearXNG provider', async () => {
    mockGetExtensionSettings.mockReturnValue({
      webSearch: { provider: 'searxng', searxngBaseUrl: 'https://searx.example.com' },
    } as ReturnType<typeof getExtensionSettings>)

    const searxngResult = await webSearchExecutor({ query: 'searxng query' }, {})

    expect(searxngResult.searchResults).toHaveLength(1)
    expect(searxngResult.searchResults[0].title).toBe('SearXNG Result https://searx.example.com')
  })

  it('does not reuse cache when the SearXNG instance URL changes', async () => {
    mockGetExtensionSettings.mockReturnValue({
      webSearch: { provider: 'searxng', searxngBaseUrl: 'https://searx-a.example.com/' },
    } as ReturnType<typeof getExtensionSettings>)

    const first = await webSearchExecutor({ query: 'instance query' }, {})
    expect(first.searchResults[0].title).toBe('SearXNG Result https://searx-a.example.com')

    mockGetExtensionSettings.mockReturnValue({
      webSearch: { provider: 'searxng', searxngBaseUrl: 'https://searx-b.example.com' },
    } as ReturnType<typeof getExtensionSettings>)

    const second = await webSearchExecutor({ query: 'instance query' }, {})
    expect(second.searchResults[0].title).toBe('SearXNG Result https://searx-b.example.com')
  })

  it('reuses cache when the same SearXNG instance is written with a trailing slash', async () => {
    mockGetExtensionSettings.mockReturnValue({
      webSearch: { provider: 'searxng', searxngBaseUrl: 'https://searx-cache.example.com/' },
    } as ReturnType<typeof getExtensionSettings>)

    const first = await webSearchExecutor({ query: 'normalized instance query' }, {})

    mockGetExtensionSettings.mockReturnValue({
      webSearch: { provider: 'searxng', searxngBaseUrl: 'https://searx-cache.example.com' },
    } as ReturnType<typeof getExtensionSettings>)

    const second = await webSearchExecutor({ query: 'normalized instance query' }, {})
    expect(second.searchResults).toEqual(first.searchResults)
  })

  it('requires a Tavily API key', async () => {
    mockGetExtensionSettings.mockReturnValue({
      webSearch: { provider: 'tavily' },
    } as ReturnType<typeof getExtensionSettings>)

    await expect(webSearchExecutor({ query: 'missing tavily key' }, {})).rejects.toMatchObject({
      code: 20025,
      detail: { name: 'tavily_api_key_required' },
    })
  })

  it('requires a Serper API key', async () => {
    mockGetExtensionSettings.mockReturnValue({
      webSearch: { provider: 'serper' },
    } as ReturnType<typeof getExtensionSettings>)

    await expect(webSearchExecutor({ query: 'missing serper key' }, {})).rejects.toMatchObject({
      code: 20048,
      detail: { name: 'serper_api_key_required' },
    })
  })

  it('rejects a whitespace-only SearXNG instance URL', async () => {
    mockGetExtensionSettings.mockReturnValue({
      webSearch: { provider: 'searxng', searxngBaseUrl: '   ' },
    } as ReturnType<typeof getExtensionSettings>)

    await expect(webSearchExecutor({ query: 'missing url' }, {})).rejects.toMatchObject({
      code: 20036,
    })
  })

  it('propagates the provider error when every configured provider fails', async () => {
    mockGetExtensionSettings.mockReturnValue({
      webSearch: { provider: 'tavily', tavilyApiKey: 'failing-key' },
    } as ReturnType<typeof getExtensionSettings>)

    await expect(webSearchExecutor({ query: 'provider failure' }, {})).rejects.toThrow('Tavily unavailable')
  })
})

describe('testWebSearchConnection', () => {
  it('checks current credentials even when a successful query is cached', async () => {
    mockGetExtensionSettings.mockReturnValue({
      webSearch: { provider: 'tavily', tavilyApiKey: 'working-key' },
    } as ReturnType<typeof getExtensionSettings>)
    await webSearchExecutor({ query: 'Chatbox' }, {})
    await expect(testWebSearchConnection()).resolves.toBeUndefined()

    mockGetExtensionSettings.mockReturnValue({
      webSearch: { provider: 'tavily', tavilyApiKey: 'failing-key' },
    } as ReturnType<typeof getExtensionSettings>)
    await expect(testWebSearchConnection()).rejects.toThrow('Tavily unavailable')
  })
})
