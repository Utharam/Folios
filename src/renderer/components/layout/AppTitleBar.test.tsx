// @vitest-environment jsdom

import { MantineProvider } from '@mantine/core'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest'

const navigateMock = vi.fn()

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('@tanstack/react-router', () => ({
  useNavigate: () => navigateMock,
}))

vi.mock('@/platform', () => ({ default: { isDesktopLike: true } }))

vi.mock('@/hooks/useScreenChange', () => ({
  useIsSmallScreen: () => false,
}))

vi.mock('@/hooks/useNeedRoomForWinControls', () => ({
  default: () => ({ needRoomForMacWindowControls: false }),
}))

vi.mock('@/dev/devToolsConfig', () => ({ FORCE_ENABLE_DEV_PAGES: false }))

vi.mock('@/components/layout/WindowControls', () => ({
  default: () => <div data-testid="window-controls" />,
}))

import { AppTitleBar } from './AppTitleBar'

describe('AppTitleBar', () => {
  beforeAll(() => {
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
  })

  beforeEach(() => {
    navigateMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  test('the app name returns to the rooms landing, not the About page', () => {
    render(
      <MantineProvider>
        <AppTitleBar />
      </MantineProvider>
    )

    expect(screen.getByTestId('app-title-bar').textContent).toContain('Chatbox')

    fireEvent.click(screen.getByText('Chatbox'))

    expect(navigateMock).toHaveBeenCalledTimes(1)
    expect(navigateMock).toHaveBeenCalledWith({ to: '/' })
  })
})
