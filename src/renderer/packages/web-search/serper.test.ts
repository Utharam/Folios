import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SerperSearch } from './serper'

function jsonResponse(payload: unknown, init?: ResponseInit): Response {
  return new Response(JSON.stringify(payload), {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
  })
}

describe('SerperSearch', () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    fetchMock.mockReset()
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('posts the query to Serper with the API key and forwards the abort signal', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        organic: [{ title: 'Result title', link: 'https://example.com/page', snippet: 'Result snippet' }],
      })
    )
    const controller = new AbortController()
    const search = new SerperSearch('  serper-key  ')

    const result = await search.search('test query', controller.signal)

    expect(fetchMock).toHaveBeenCalledTimes(1)
    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('https://google.serper.dev/search')
    expect(init?.method).toBe('POST')
    const headers = new Headers(init?.headers)
    expect(headers.get('X-API-KEY')).toBe('serper-key')
    expect(headers.get('Content-Type')).toBe('application/json')
    expect(init?.body).toBe(JSON.stringify({ q: 'test query' }))
    expect(init?.signal).toBe(controller.signal)
    expect(result.items).toEqual([
      {
        title: 'Result title',
        link: 'https://example.com/page',
        snippet: 'Result snippet',
      },
    ])
  })

  it('normalizes organic results and drops malformed entries', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({
        organic: [
          { title: 'First result', link: 'https://first.example.com/page', snippet: 'First snippet' },
          { title: 'No snippet', link: 'https://second.example.com' },
          { link: 'https://missing-title.example.com', snippet: 'dropped' },
          { title: 'Missing link', snippet: 'dropped' },
          { title: 42, link: 'https://invalid-title.example.com', snippet: 'dropped' },
          { title: 'Invalid link', link: { href: 'https://invalid-link.example.com' }, snippet: 'dropped' },
          null,
          'not an object',
        ],
      })
    )

    const result = await new SerperSearch('serper-key').search('test query')

    expect(result.items).toEqual([
      {
        title: 'First result',
        link: 'https://first.example.com/page',
        snippet: 'First snippet',
      },
      {
        title: 'No snippet',
        link: 'https://second.example.com',
        snippet: '',
      },
    ])
  })

  it('returns no items when organic is missing', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({}))

    const result = await new SerperSearch('serper-key').search('test query')

    expect(result.items).toEqual([])
  })

  it('surfaces an error for a non-OK response', async () => {
    fetchMock.mockResolvedValueOnce(
      jsonResponse({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' })
    )
    const search = new SerperSearch('invalid-key')

    await expect(search.search('test query')).rejects.toThrow(/401 Unauthorized/)
  })

  it('rejects a missing API key', () => {
    expect(() => new SerperSearch('   ')).toThrow('Serper API key is required')
  })
})
