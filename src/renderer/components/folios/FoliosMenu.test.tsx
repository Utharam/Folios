// @vitest-environment jsdom

import { MantineProvider } from '@mantine/core'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  navigate: vi.fn(),
  navigateToSettings: vi.fn(),
  setOpenSearchDialog: vi.fn(),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => mocks.navigate,
}))

vi.mock('@/modals/settings-navigation', () => ({
  navigateToSettings: mocks.navigateToSettings,
}))

vi.mock('@/stores/uiStore', () => ({
  useUIStore: (selector: (state: { setOpenSearchDialog: typeof mocks.setOpenSearchDialog }) => unknown) =>
    selector({ setOpenSearchDialog: mocks.setOpenSearchDialog }),
}))

import FoliosMenu from './FoliosMenu'

function stubBrowserApis() {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })

  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', ResizeObserverStub)
}

function openMenu() {
  fireEvent.click(screen.getByTestId('folios-menu'))
}

function renderMenu() {
  render(
    <MantineProvider>
      <FoliosMenu />
    </MantineProvider>
  )
}

describe('FoliosMenu', () => {
  beforeEach(() => {
    vi.resetAllMocks()
    stubBrowserApis()
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  test('renders the settings, search, and archived actions', async () => {
    renderMenu()
    openMenu()

    await waitFor(() => screen.getByTestId('folios-menu-settings'))
    expect(screen.getByTestId('folios-menu-search').textContent).toBe('Search')
    expect(screen.getByTestId('folios-menu-archived').textContent).toBe('Archived')
  })

  test('opens settings through the shared settings navigation', async () => {
    renderMenu()
    openMenu()

    fireEvent.click(await waitFor(() => screen.getByTestId('folios-menu-settings')))

    expect(mocks.navigateToSettings).toHaveBeenCalledWith()
  })

  test('opens the search dialog', async () => {
    renderMenu()
    openMenu()

    fireEvent.click(await waitFor(() => screen.getByTestId('folios-menu-search')))

    expect(mocks.setOpenSearchDialog).toHaveBeenCalledTimes(1)
    expect(mocks.setOpenSearchDialog).toHaveBeenCalledWith(true)
  })

  test('navigates to the archived discussions', async () => {
    renderMenu()
    openMenu()

    fireEvent.click(await waitFor(() => screen.getByTestId('folios-menu-archived')))

    expect(mocks.navigate).toHaveBeenCalledTimes(1)
    expect(mocks.navigate).toHaveBeenCalledWith({ to: '/settings/archive' })
  })
})
