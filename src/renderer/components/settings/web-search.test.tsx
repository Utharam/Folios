// @vitest-environment jsdom

import { MantineProvider } from '@mantine/core'
import { fireEvent, render, screen } from '@testing-library/react'
import { useSyncExternalStore } from 'react'
import { beforeEach, describe, expect, test, vi } from 'vitest'

type WebSearchState = {
  provider: 'tavily' | 'serper' | 'searxng'
  tavilyApiKey: string
  serperApiKey: string
  searxngBaseUrl: string
}

const mocks = vi.hoisted(() => {
  const listeners = new Set<() => void>()
  const state = {
    extension: {
      webSearch: {
        provider: 'tavily',
        tavilyApiKey: '',
        serperApiKey: '',
        searxngBaseUrl: '',
      } as WebSearchState,
    },
    setSettings: vi.fn((patch: { extension?: { webSearch?: Partial<WebSearchState> } }) => {
      state.extension = {
        ...state.extension,
        ...patch.extension,
        webSearch: {
          ...state.extension.webSearch,
          ...patch.extension?.webSearch,
        },
      }
      for (const listener of listeners) listener()
    }),
  }
  const openLink = vi.fn()
  return { listeners, openLink, state }
})

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: vi.fn(
    (query: string): MediaQueryList => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    })
  ),
})

vi.stubGlobal(
  'ResizeObserver',
  class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
)
HTMLElement.prototype.scrollIntoView = vi.fn()

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, values?: { tool?: string }) => (values?.tool ? key.replace('{{tool}}', values.tool) : key),
  }),
}))
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (config: unknown) => config,
}))
vi.mock('@/hooks/useScreenChange', () => ({ useIsSmallScreen: () => false }))
vi.mock('@/platform', () => ({ default: { openLink: mocks.openLink } }))
vi.mock('@/stores/settingsStore', () => ({
  useSettingsStore: (selector: (state: typeof mocks.state) => unknown) =>
    useSyncExternalStore(
      (onStoreChange) => {
        mocks.listeners.add(onStoreChange)
        return () => mocks.listeners.delete(onStoreChange)
      },
      () => selector(mocks.state)
    ),
}))

import { RouteComponent } from '@/routes/settings/web-search'

function renderPage() {
  return render(
    <MantineProvider>
      <RouteComponent />
    </MantineProvider>
  )
}

function providerSelect() {
  return screen.getByRole('textbox', { name: 'Search Provider' })
}

async function chooseProvider(label: string) {
  fireEvent.click(providerSelect())
  fireEvent.click(await screen.findByRole('option', { name: label }))
}

beforeEach(() => {
  mocks.state.extension.webSearch = {
    provider: 'tavily',
    tavilyApiKey: '',
    serperApiKey: '',
    searxngBaseUrl: '',
  }
  mocks.state.setSettings.mockClear()
  mocks.openLink.mockClear()
})

describe('Web Search settings', () => {
  test('offers only Tavily, Serper and SearXNG with the BYOK notice', async () => {
    renderPage()

    expect(
      screen.getByText(
        'Search is off until you add your own provider key or SearXNG URL. Folios does not provide search.'
      )
    ).toBeTruthy()

    fireEvent.click(providerSelect())
    expect(await screen.findByRole('option', { name: 'Tavily' })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'Serper' })).toBeTruthy()
    expect(screen.getByRole('option', { name: 'SearXNG' })).toBeTruthy()

    for (const removed of ['Chatbox AI', 'Bing Search', 'BoCha', 'Querit']) {
      expect(screen.queryByRole('option', { name: removed })).toBeNull()
    }
  })

  test('shows the credential field for the selected provider and saves it', async () => {
    renderPage()

    expect(screen.getByLabelText('Tavily API Key')).toBeTruthy()

    await chooseProvider('Serper')
    const serperKey = screen.getByLabelText('Serper API Key')
    expect(screen.getByRole('button', { name: 'Check' })).toBeTruthy()
    fireEvent.change(serperKey, { target: { value: 'serper-key' } })

    expect(mocks.state.setSettings).toHaveBeenCalled()
    expect(mocks.state.extension.webSearch).toMatchObject({
      provider: 'serper',
      serperApiKey: 'serper-key',
    })

    await chooseProvider('SearXNG')
    const searxngUrl = screen.getByLabelText('SearXNG Instance URL')
    expect(screen.getByRole('button', { name: 'Check' })).toBeTruthy()
    fireEvent.change(searxngUrl, { target: { value: 'https://searx.example.com/' } })

    expect(mocks.state.extension.webSearch).toMatchObject({
      provider: 'searxng',
      searxngBaseUrl: 'https://searx.example.com/',
    })
  })

  test('tests the Tavily key and opens its signup page without app tracking', () => {
    renderPage()

    expect(screen.getByRole('button', { name: 'Check' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Get API Key' }))
    expect(mocks.openLink).toHaveBeenCalledWith('https://app.tavily.com')
  })

  test('does not advertise Chatbox-provided search or a login call to action', () => {
    renderPage()

    expect(screen.queryByText(/sign in/i)).toBeNull()
    expect(screen.queryByText(/free trial/i)).toBeNull()
    expect(screen.queryByText(/Chatbox AI Search/i)).toBeNull()
  })
})
