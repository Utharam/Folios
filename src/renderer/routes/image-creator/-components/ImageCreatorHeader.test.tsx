// @vitest-environment jsdom

import { MantineProvider } from '@mantine/core'
import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

// The menu itself is covered by FoliosMenu.test.tsx; here we assert the wiring.
vi.mock('@/components/folios/FoliosMenu', () => ({
  default: () => <div data-testid="folios-menu" />,
}))

vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children, ...rest }: { to: string; children?: ReactNode } & Record<string, unknown>) => (
    <a href={to} {...rest}>
      {children}
    </a>
  ),
}))

import { BackToRooms, ImageCreatorHeaderRight } from './ImageCreatorHeader'

function renderHeaderRight(isSmallScreen: boolean) {
  render(
    <MantineProvider>
      <ImageCreatorHeaderRight
        isSmallScreen={isSmallScreen}
        showHistory={false}
        onToggleHistory={() => {}}
        onShowMobileHistory={() => {}}
      />
    </MantineProvider>
  )
}

describe('ImageCreatorHeader', () => {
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

  afterEach(() => {
    cleanup()
  })

  test('the page offers a way back to the rooms landing', () => {
    render(
      <MantineProvider>
        <BackToRooms />
      </MantineProvider>
    )

    expect(screen.getByRole('link', { name: 'Back to rooms' })).toBeTruthy()
  })

  test('the desktop header keeps History next to the Folios menu', () => {
    renderHeaderRight(false)

    expect(screen.getByText('History')).toBeTruthy()
    expect(screen.getByTestId('folios-menu')).toBeTruthy()
  })

  test('the small-screen header keeps the history trigger next to the Folios menu', () => {
    renderHeaderRight(true)

    expect(screen.getByRole('button', { name: 'History' })).toBeTruthy()
    expect(screen.getByTestId('folios-menu')).toBeTruthy()
  })
})
