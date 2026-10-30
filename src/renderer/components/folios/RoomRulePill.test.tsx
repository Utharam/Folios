// @vitest-environment jsdom

import { MantineProvider } from '@mantine/core'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { getDefaultStore } from 'jotai'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'

const { addOrUpdateMyCopilotMock } = vi.hoisted(() => ({
  addOrUpdateMyCopilotMock: vi.fn(),
}))

vi.mock('@/stores/copilotStore', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/stores/copilotStore')>()
  return {
    ...actual,
    addOrUpdateMyCopilot: (target: unknown) => addOrUpdateMyCopilotMock(target),
  }
})

import type { CopilotDetail, CustomRule } from '@shared/types'
import { myCopilotsAtom } from '@/stores/copilotStore'
import { DEFAULT_RULE, readRules, rulesAtom } from '@/stores/rulesStore'
import RoomRulePill from './RoomRulePill'

const room: CopilotDetail = { id: 'pill-room-1', name: 'Dev Room', prompt: '', activeRuleId: 'rule-a' }

const ruleA: CustomRule = { id: 'rule-a', name: 'Rule A', content: 'Rule A content', createdAt: 1, updatedAt: 1 }
const ruleB: CustomRule = { id: 'rule-b', name: 'Rule B', content: 'Rule B content', createdAt: 2, updatedAt: 2 }

describe('RoomRulePill', () => {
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

  beforeEach(async () => {
    addOrUpdateMyCopilotMock.mockReset()
    addOrUpdateMyCopilotMock.mockResolvedValue(undefined)
    await readRules()
    getDefaultStore().set(rulesAtom, [DEFAULT_RULE, ruleA, ruleB])
    getDefaultStore().set(myCopilotsAtom, [room])
  })

  afterEach(() => {
    cleanup()
    getDefaultStore().set(myCopilotsAtom, [])
  })

  it('shows the room footer-pill with the active rule name', () => {
    render(
      <MantineProvider>
        <RoomRulePill roomId="pill-room-1" />
      </MantineProvider>
    )

    expect(screen.getByTestId('room-rule-pill').textContent).toContain('Rule A')
  })

  it('falls back to the built-in rule when the active rule record is missing', () => {
    getDefaultStore().set(myCopilotsAtom, [{ ...room, activeRuleId: 'rule-that-was-deleted' }])

    render(
      <MantineProvider>
        <RoomRulePill roomId="pill-room-1" />
      </MantineProvider>
    )

    expect(screen.getByTestId('room-rule-pill').textContent).toContain(DEFAULT_RULE.name)
  })

  it('renders nothing when no room record matches the session', () => {
    getDefaultStore().set(myCopilotsAtom, [{ ...room, id: 'another-room' }])

    const { container } = render(
      <MantineProvider>
        <RoomRulePill roomId="pill-room-1" />
      </MantineProvider>
    )

    expect(container.querySelector('[data-testid="room-rule-pill"]')).toBeNull()
  })

  it('opens the switcher and saves the selected rule on the room', async () => {
    render(
      <MantineProvider>
        <RoomRulePill roomId="pill-room-1" />
      </MantineProvider>
    )

    fireEvent.click(screen.getByTestId('room-rule-pill'))

    const optionB = await waitFor(() => screen.getByTestId('room-rule-option-rule-b'))

    fireEvent.click(optionB)

    expect(addOrUpdateMyCopilotMock).toHaveBeenCalledTimes(1)
    expect(addOrUpdateMyCopilotMock).toHaveBeenCalledWith({ ...room, activeRuleId: 'rule-b' })
  })

  it('lists the built-in rule even when the shared list is still empty', async () => {
    getDefaultStore().set(rulesAtom, [])

    render(
      <MantineProvider>
        <RoomRulePill roomId="pill-room-1" />
      </MantineProvider>
    )

    fireEvent.click(screen.getByTestId('room-rule-pill'))

    await waitFor(() => screen.getByTestId(`room-rule-option-${DEFAULT_RULE.id}`))
  })
})
