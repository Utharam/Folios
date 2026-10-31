// @vitest-environment jsdom

import { MantineProvider } from '@mantine/core'
import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock('@/hooks/useScreenChange', () => ({ useIsSmallScreen: () => true }))
vi.mock('@/hooks/useNeedRoomForWinControls', () => ({ default: () => ({ needRoomForMacWindowControls: false }) }))
vi.mock('./WindowControls', () => ({ default: () => <div data-testid="window-controls" /> }))
vi.mock('./DesktopDownloadReminder', () => ({
  MobileWebDownloadBanner: () => <div>Recommended to use Chatbox App</div>,
}))
vi.mock('./AppTitleBar', () => ({
  TitleBarContent: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}))

import Page from './Page'

describe('Page', () => {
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
        dispatchEvent: vi.fn(() => false),
      })),
    })
  })

  afterEach(cleanup)

  test('does not mount the upstream app download banner', () => {
    render(
      <MantineProvider>
        <Page title="Folios">content</Page>
      </MantineProvider>
    )

    expect(screen.getByText('content')).toBeTruthy()
    expect(screen.queryByText('Recommended to use Chatbox App')).toBeNull()
  })
})
