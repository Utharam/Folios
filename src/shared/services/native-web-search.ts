import type { AbortSignalLike } from '../types/adapters'

type NativeFetchInit = NonNullable<Parameters<typeof fetch>[1]>
type NativeFetch = (input: string, init?: NativeFetchInit) => Promise<Response>

/**
 * Native-safe web search for the RN mobile shell.
 *
 * Uses JSON HTTP APIs only (no DOMParser/HTML scraping), so it runs on React
 * Native `fetch`. The native shell supports the BYOK providers that need no
 * renderer-only plumbing: Tavily and a user-hosted SearXNG endpoint. Serper is
 * renderer-only. `apiHost` is injectable so the Android emulator can verify
 * against a local mock without credentials.
 */

export interface NativeWebSearchResultItem {
  title: string
  link: string
  snippet: string
}

/** Same BYOK provider set the renderer exposes where a native API exists. */
export type NativeWebSearchProvider = 'tavily' | 'searxng'

export const nativeWebSearchProviderOptions: Array<{ id: NativeWebSearchProvider; label: string }> = [
  { id: 'tavily', label: 'Tavily' },
  { id: 'searxng', label: 'SearXNG' },
]

export interface NativeWebSearchSettings {
  enabled?: boolean
  provider: NativeWebSearchProvider
  apiKey: string
  apiHost: string
}

export const defaultNativeWebSearchSettings: NativeWebSearchSettings = {
  provider: 'tavily',
  apiKey: '',
  apiHost: '',
}

export function normalizeNativeWebSearchSettings(
  settings: Partial<NativeWebSearchSettings> | undefined
): NativeWebSearchSettings {
  const provider = nativeWebSearchProviderOptions.some((option) => option.id === settings?.provider)
    ? (settings?.provider as NativeWebSearchProvider)
    : defaultNativeWebSearchSettings.provider
  return {
    enabled: settings?.enabled,
    provider,
    apiKey: settings?.apiKey ?? '',
    apiHost: settings?.apiHost ?? '',
  }
}

export interface NativeWebSearchOptions {
  provider?: NativeWebSearchProvider
  apiKey?: string
  apiHost?: string
  signal?: AbortSignalLike
  fetchFn?: NativeFetch
  maxResults?: number
}

const TAVILY_DEFAULT_HOST = 'https://api.tavily.com'

interface TavilyResponseItem {
  title?: string
  url?: string
  content?: string
}

export function hasNativeWebSearchConfiguration(
  settings: Pick<NativeWebSearchSettings, 'provider' | 'apiKey'> & Partial<Pick<NativeWebSearchSettings, 'apiHost'>>
): boolean {
  if (settings.provider === 'tavily') return Boolean(settings.apiKey.trim())
  if (settings.provider === 'searxng') return Boolean(settings.apiHost?.trim())
  return false
}

export function searchNativeWeb(query: string, options: NativeWebSearchOptions): Promise<NativeWebSearchResultItem[]> {
  const provider = options.provider ?? 'tavily'
  if (provider === 'searxng') return searchNativeSearxng(query, options)
  return searchNativeTavily(query, options)
}

interface SearxngResponseItem {
  title?: unknown
  url?: unknown
  content?: unknown
  snippet?: unknown
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

async function searchNativeSearxng(
  query: string,
  options: NativeWebSearchOptions
): Promise<NativeWebSearchResultItem[]> {
  const fetchFn = options.fetchFn ?? fetch
  const host = (options.apiHost?.trim() ?? '').replace(/\/+$/, '')
  if (!host) throw new Error('SearXNG instance URL is required')

  const response = await fetchFn(`${host}/search?q=${encodeURIComponent(query)}&format=json`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal: options.signal as NativeFetchInit['signal'],
  } as NativeFetchInit)
  if (!response.ok) throw new Error(`SearXNG search failed with status ${response.status}`)

  const payload = (await response.json()) as { results?: unknown }
  if (!Array.isArray(payload.results)) throw new Error('SearXNG returned an invalid JSON search response')
  return payload.results
    .filter((item): item is SearxngResponseItem => typeof item === 'object' && item !== null)
    .map((item) => {
      const title = nonEmptyString(item.title)
      const link = nonEmptyString(item.url)
      if (!title || !link) return null
      return {
        title,
        link,
        snippet: nonEmptyString(item.content) ?? nonEmptyString(item.snippet) ?? '',
      }
    })
    .filter((item): item is NativeWebSearchResultItem => item !== null)
}

async function searchNativeTavily(
  query: string,
  options: NativeWebSearchOptions
): Promise<NativeWebSearchResultItem[]> {
  const fetchFn = options.fetchFn ?? fetch
  const host = (options.apiHost?.trim() || TAVILY_DEFAULT_HOST).replace(/\/+$/, '')
  // Cap is opt-in: the renderer Tavily provider passes no maxResults, preserving the
  // pre-extraction behavior of returning every result Tavily sent (its own server-side
  // default). Native callers can pass maxResults to bound both request and response.
  const maxResults = options.maxResults

  const body: {
    query: string
    search_depth: string
    include_domains: string[]
    exclude_domains: string[]
    max_results?: number
  } = {
    query,
    search_depth: 'basic',
    include_domains: [],
    exclude_domains: [],
  }
  if (maxResults !== undefined) {
    body.max_results = maxResults
  }

  const response = await fetchFn(`${host}/search`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${options.apiKey ?? ''}`,
    },
    body: JSON.stringify(body),
    signal: options.signal as NativeFetchInit['signal'],
  } as NativeFetchInit)
  if (!response.ok) {
    throw new Error(`Web search failed with status ${response.status}`)
  }

  const payload = (await response.json()) as { results?: TavilyResponseItem[] }
  const results = Array.isArray(payload.results) ? payload.results : []
  // No link filtering: matches the old renderer Tavily provider, which returned every
  // result Tavily sent (link-less items included) for the model to use.
  const items = results.map((item) => ({
    title: item.title ?? '',
    link: item.url ?? '',
    snippet: item.content ?? '',
  }))
  return maxResults !== undefined ? items.slice(0, maxResults) : items
}

export function formatNativeWebSearchContext(query: string, items: NativeWebSearchResultItem[]): string {
  if (items.length === 0) return ''
  const entries = items
    .map((item, index) => `${index + 1}. ${item.title}\n${item.link}\n${item.snippet}`.trim())
    .join('\n\n')
  return [
    '<WEB_SEARCH_RESULTS>',
    `The following are web search results for the query: ${query}`,
    'Use them to ground your answer and cite sources by their URLs when relevant.',
    '',
    entries,
    '</WEB_SEARCH_RESULTS>',
  ].join('\n')
}
