import type { SearchResult } from '@shared/types'
import WebSearch from './base'

const SERPER_SEARCH_URL = 'https://google.serper.dev/search'

type SerperOrganicResult = {
  title?: unknown
  link?: unknown
  snippet?: unknown
}

function nonEmptyString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function isSerperOrganicResult(value: unknown): value is SerperOrganicResult {
  return typeof value === 'object' && value !== null
}

export class SerperSearch extends WebSearch {
  private readonly apiKey: string

  constructor(apiKey: string) {
    super()
    const normalizedApiKey = apiKey?.trim()
    if (!normalizedApiKey) {
      throw new Error('Serper API key is required')
    }
    this.apiKey = normalizedApiKey
  }

  async search(query: string, signal?: AbortSignal): Promise<SearchResult> {
    try {
      const response = (await this.fetch(SERPER_SEARCH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-API-KEY': this.apiKey,
        },
        body: { q: query },
        responseType: 'json',
        signal,
      })) as { organic?: unknown } | null

      const organic: unknown[] = Array.isArray(response?.organic) ? response.organic : []

      const items = organic
        .filter(isSerperOrganicResult)
        .map((result) => {
          const title = nonEmptyString(result.title)
          const link = nonEmptyString(result.link)
          if (!title || !link) return null
          return {
            title,
            link,
            snippet: nonEmptyString(result.snippet) ?? '',
          }
        })
        .filter((item): item is NonNullable<typeof item> => item !== null)

      return { items }
    } catch (error) {
      console.error('Serper search error:', error)
      throw error
    }
  }
}
