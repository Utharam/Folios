// @vitest-environment jsdom

import { MantineProvider } from '@mantine/core'
import type { CopilotDetail, CustomRule } from '@shared/types'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { getDefaultStore } from 'jotai'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  readRules: vi.fn(),
  addOrUpdateRule: vi.fn(),
  deleteRule: vi.fn(),
  isRuleInUse: vi.fn(),
  toast: { error: vi.fn(), success: vi.fn() },
  navigate: vi.fn(),
  search: { new: undefined as string | undefined },
  rooms: [] as CopilotDetail[],
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      if (!options) return key
      let text = key
      for (const [name, value] of Object.entries(options)) text = text.replaceAll(`{{${name}}}`, String(value))
      return text
    },
    i18n: { language: 'en' },
  }),
}))
vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (config: Record<string, unknown>) => ({
    ...config,
    useSearch: () => mocks.search,
  }),
  useNavigate: () => mocks.navigate,
}))
vi.mock('@/hooks/useScreenChange', () => ({ useIsSmallScreen: () => false }))
vi.mock('@/hooks/useCopilots', () => ({
  useMyCopilots: () => ({ copilots: mocks.rooms, addOrUpdate: vi.fn(), remove: vi.fn() }),
}))
vi.mock('sonner', () => ({ toast: mocks.toast }))
vi.mock('@/components/rules/RuleEditorModal', () => ({
  RuleEditorModal: ({ opened, rule, onClose }: { opened: boolean; rule?: CustomRule; onClose: () => void }) =>
    opened ? (
      <div role="dialog" data-testid="rule-editor">
        <span>rule-editor:{rule?.name ?? 'create'}</span>
        <button onClick={onClose}>editor-close</button>
      </div>
    ) : null,
}))

vi.mock('@/stores/rulesStore', async () => {
  const { atom } = await import('jotai')
  return {
    rulesAtom: atom<CustomRule[]>([]),
    readRules: mocks.readRules,
    addOrUpdateRule: mocks.addOrUpdateRule,
    deleteRule: mocks.deleteRule,
    isRuleInUse: mocks.isRuleInUse,
    DEFAULT_RULE_ID: 'default-researcher',
    DEFAULT_RULE: { id: 'default-researcher', name: 'Default researcher', content: '', createdAt: 0, updatedAt: 0 },
  }
})

import { RouteComponent } from '@/routes/settings/rules'
import { rulesAtom } from '@/stores/rulesStore'

const ruleA: CustomRule = {
  id: 'rule-a',
  name: 'Socratic critic',
  content: 'Ask a question first.',
  createdAt: 1,
  updatedAt: 11,
}
const ruleB: CustomRule = {
  id: 'rule-b',
  name: 'Steelman first',
  content: 'Restate the strongest counterargument',
  createdAt: 2,
  updatedAt: 22,
}

function seed(rules: CustomRule[]) {
  getDefaultStore().set(rulesAtom, rules)
  mocks.readRules.mockResolvedValue(rules)
}

function rooms(...room: CopilotDetail[]) {
  mocks.rooms.splice(0, mocks.rooms.length, ...room)
}

function renderPage() {
  return render(
    <MantineProvider>
      <RouteComponent />
    </MantineProvider>
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.search.new = undefined
  stubMatchMedia()
  seed([])
  rooms()
})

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
      dispatchEvent: vi.fn(() => false),
    })),
  })
}

afterEach(cleanup)

test('lists rules with name, excerpt, usage count and last edited', () => {
  seed([ruleA, ruleB])
  rooms({ id: 'room-1', name: 'Deep Dive', prompt: '', activeRuleId: 'rule-b' })

  renderPage()

  expect(screen.getByText('Socratic critic')).toBeTruthy()
  expect(screen.getByText('Ask a question first.')).toBeTruthy()
  expect(screen.getByText('Steelman first')).toBeTruthy()
  expect(screen.getByText('Restate the strongest counterargument')).toBeTruthy()
  expect(screen.getByText(/Used in 1 room\(/)).toBeTruthy()
  expect(screen.getByText(/Not used by any room/)).toBeTruthy()
  expect(screen.getByRole('button', { name: 'New rule' })).toBeTruthy()
  expect(screen.getAllByText(/Edited/).length).toBe(2)
})

test('shows the empty state when no rule exists', () => {
  renderPage()

  expect(screen.getByText('No rules yet')).toBeTruthy()
  expect(screen.queryByTestId('rules-item')).toBeNull()
})

test('the new flag opens the create editor and clears the flag', () => {
  mocks.search.new = '1'

  renderPage()

  expect(screen.getByTestId('rule-editor')).toBeTruthy()
  expect(screen.getByText('rule-editor:create')).toBeTruthy()
  expect(mocks.navigate).toHaveBeenCalledWith({ to: '/settings/rules', search: {}, replace: true })
})

test('editing opens the editor with that rule', async () => {
  seed([ruleA, ruleB])

  renderPage()

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Edit Steelman first' }))
  })

  expect(screen.getByText('rule-editor:Steelman first')).toBeTruthy()
})

test('deleting a rule in use is blocked with a toast naming the rooms', async () => {
  seed([ruleA])
  rooms({ id: 'room-1', name: 'Deep Dive', prompt: '', activeRuleId: 'rule-a' })
  mocks.isRuleInUse.mockResolvedValue(true)

  renderPage()

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Delete Socratic critic' }))
  })

  await waitFor(() => expect(mocks.toast.error).toHaveBeenCalledTimes(1))
  expect(mocks.toast.error).toHaveBeenCalledWith(
    'This rule is in use by: Deep Dive. Point those room(s) at another rule before deleting.'
  )
  expect(mocks.deleteRule).not.toHaveBeenCalled()
})

test('deleting an unused rule calls the store and reports success', async () => {
  seed([ruleA])
  mocks.isRuleInUse.mockResolvedValue(false)
  mocks.deleteRule.mockResolvedValue(undefined)

  renderPage()

  await act(async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Delete Socratic critic' }))
  })

  await waitFor(() => expect(mocks.deleteRule).toHaveBeenCalledWith('rule-a'))
  expect(mocks.toast.success).toHaveBeenCalledWith('Rule deleted')
  expect(mocks.toast.error).not.toHaveBeenCalled()
})
