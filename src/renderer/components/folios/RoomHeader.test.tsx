// @vitest-environment jsdom

import { MantineProvider } from '@mantine/core'
import { cleanup, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeAll, describe, expect, test, vi } from 'vitest'
import RoomHeader from './RoomHeader'

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock('@/components/layout/Page', () => ({
  PageHeader: ({ right }: { left?: ReactNode; title?: ReactNode; right?: ReactNode }) => <header>{right}</header>,
}))
vi.mock('@/hooks/useRoomMemory', () => ({ useRoomMemory: () => ({ count: 0 }) }))
vi.mock('@/stores/rulesStore', () => ({ DEFAULT_RULE_ID: 'default-researcher' }))
vi.mock('./RuleSwitcher', () => ({ default: () => <div data-testid="rule-switcher" /> }))
vi.mock('./FoliosMenu', () => ({ default: () => <div data-testid="folios-menu" /> }))

describe('RoomHeader', () => {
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

  test('keeps the global Folios menu reachable from a room', () => {
    render(
      <MantineProvider>
        <RoomHeader
          room={{ id: 'room-1', name: 'Deep Work', prompt: '', activeRuleId: 'default-researcher' }}
          onSelectRule={vi.fn()}
          onOpenSettings={vi.fn()}
        />
      </MantineProvider>
    )

    expect(screen.getByTestId('folios-menu')).toBeTruthy()
  })
})
