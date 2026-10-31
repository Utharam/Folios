// @vitest-environment jsdom

import { MantineProvider } from '@mantine/core'
import type { CustomRule } from '@shared/types'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { getDefaultStore } from 'jotai'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_RULE, rulesAtom } from '@/stores/rulesStore'
import RuleSwitcher from './RuleSwitcher'

const ruleA: CustomRule = { id: 'rule-a', name: 'Rule A', content: 'Rule A content', createdAt: 1, updatedAt: 1 }
const ruleB: CustomRule = { id: 'rule-b', name: 'Rule B', content: 'Rule B content', createdAt: 2, updatedAt: 2 }

function stubMatchMedia() {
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
}

beforeEach(() => {
  stubMatchMedia()
  getDefaultStore().set(rulesAtom, [DEFAULT_RULE, ruleA, ruleB])
})

afterEach(() => {
  cleanup()
  getDefaultStore().set(rulesAtom, [])
})

describe('RuleSwitcher', () => {
  it('marks exactly one rule as active and reports a new selection', async () => {
    const onSelect = vi.fn()

    render(
      <MantineProvider>
        <RuleSwitcher roomId="room-1" activeRuleId="rule-a" onSelect={onSelect} />
      </MantineProvider>
    )

    expect(screen.getByTestId('room-rule-switcher').textContent).toContain('Rule A')

    fireEvent.click(screen.getByTestId('room-rule-switcher'))

    const options = await waitFor(() => screen.getAllByRole('menuitemradio'))
    expect(options.map((option) => option.getAttribute('data-rule-id'))).toEqual([DEFAULT_RULE.id, 'rule-a', 'rule-b'])
    expect(options.filter((option) => option.getAttribute('aria-checked') === 'true')).toHaveLength(1)
    expect(screen.getByRole('menuitemradio', { checked: true }).getAttribute('data-rule-id')).toBe('rule-a')

    fireEvent.click(screen.getByTestId('room-rule-switcher-option-rule-b'))

    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledWith('rule-b')
  })

  it('falls back to the built-in rule when the active rule record is missing', () => {
    render(
      <MantineProvider>
        <RuleSwitcher roomId="room-1" activeRuleId="missing-rule" onSelect={vi.fn()} />
      </MantineProvider>
    )

    expect(screen.getByTestId('room-rule-switcher').textContent).toContain(DEFAULT_RULE.name)
  })
})
