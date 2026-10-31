// @vitest-environment jsdom

import NiceModal from '@ebay/nice-modal-react'
import { MantineProvider } from '@mantine/core'
import type { CopilotDetail, CustomRule } from '@shared/types'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  readRules: vi.fn(),
  readMemoryEnabled: vi.fn(),
  setMemoryOwner: vi.fn(),
  navigateToSettings: vi.fn(),
  trackingEvent: vi.fn(),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      if (!options) return key
      let text = key
      for (const [name, value] of Object.entries(options)) text = text.replaceAll(`{{${name}}}`, String(value))
      return text
    },
  }),
}))
vi.mock('@/hooks/useScreenChange', () => ({ useIsSmallScreen: () => false }))
vi.mock('@/hooks/useCopilots', () => ({
  useCopilotMemory: () => ({
    owners: [],
    isEnabled: vi.fn(() => false),
    readEnabled: mocks.readMemoryEnabled,
    setEnabled: mocks.setMemoryOwner,
  }),
}))
vi.mock('@/stores/rulesStore', () => ({
  DEFAULT_RULE_ID: 'default-researcher',
  readRules: mocks.readRules,
}))
vi.mock('@/modals/settings-navigation', () => ({ navigateToSettings: mocks.navigateToSettings }))
vi.mock('@/packages/event', () => ({ trackingEvent: mocks.trackingEvent }))
vi.mock('@/components/Image', () => ({
  handleImageInputAndSave: vi.fn(),
  ImageInStorage: () => null,
}))
vi.mock('@/adapters/CurrentBlobStorage', () => ({ currentBlobStorage: { set: vi.fn() } }))
vi.mock('@/storage/StoreStorage', () => ({ StorageKeyGenerator: { picture: vi.fn((seed: string) => seed) } }))
vi.mock('./CopilotMemoriesList', () => ({
  CopilotMemoriesList: ({ copilotId }: { copilotId: string }) => <div data-testid="memories-list">{copilotId}</div>,
}))
vi.mock('@/components/common/AdaptiveModal', () => {
  const AdaptiveModal = ({ children, opened, title }: { children: ReactNode; opened: boolean; title?: string }) =>
    opened ? (
      <div role="dialog">
        {title}
        {children}
      </div>
    ) : null
  return { AdaptiveModal }
})

import CopilotSettingsModal from './CopilotSettingsModal'

const ruleA: CustomRule = { id: 'rule-a', name: 'Rule A', content: 'First.', createdAt: 1, updatedAt: 1 }
const ruleB: CustomRule = { id: 'rule-b', name: 'Rule B', content: 'Second.', createdAt: 2, updatedAt: 2 }
const defaultRule: CustomRule = {
  id: 'default-researcher',
  name: 'Default researcher',
  content: 'Built-in.',
  createdAt: 0,
  updatedAt: 0,
}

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
  // Mantine's ScrollArea (inside the rule Select) needs it under jsdom.
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', ResizeObserverStub)
}

NiceModal.register('copilot-settings-task5', CopilotSettingsModal)

interface ShowProps {
  copilot?: CopilotDetail | null
  mode?: 'create' | 'edit'
  onSave: (copilot: CopilotDetail) => void
}

async function showModal(props: ShowProps) {
  render(
    <MantineProvider>
      <NiceModal.Provider />
    </MantineProvider>
  )
  await act(async () => {
    void NiceModal.show('copilot-settings-task5', props)
  })
}

function activeRuleCombobox() {
  // Mantine Select renders a readonly text input carrying our aria-label.
  return screen.getByRole('textbox', { name: 'Active rule' }) as HTMLInputElement
}

function saveButton() {
  return screen.getByRole('button', { name: 'save' })
}

beforeEach(() => {
  vi.clearAllMocks()
  stubMatchMedia()
  // readRules always seeds the built-in rule first, like the store does.
  mocks.readRules.mockResolvedValue([defaultRule, ruleA, ruleB])
  mocks.readMemoryEnabled.mockResolvedValue(true)
  HTMLElement.prototype.scrollIntoView = vi.fn()
})

afterEach(cleanup)

test('a new room saves with the default active rule and no prompt editing', async () => {
  const onSave = vi.fn()

  await showModal({ mode: 'create', onSave })

  expect(screen.queryByText('Prompt Content')).toBeNull()
  await waitFor(() => expect(activeRuleCombobox().value).toBe('Default researcher'))

  fireEvent.change(screen.getByRole('textbox', { name: /Title/ }), { target: { value: 'New Room' } })
  await act(async () => {
    fireEvent.click(saveButton())
  })

  expect(onSave).toHaveBeenCalledTimes(1)
  const saved = onSave.mock.calls[0][0] as CopilotDetail
  expect(saved.name).toBe('New Room')
  expect(saved.prompt).toBe('')
  expect(saved.activeRuleId).toBe('default-researcher')
  expect(mocks.setMemoryOwner).toHaveBeenCalledWith(expect.objectContaining({ id: saved.id, name: 'New Room' }), true)
})

test('editing a room preselects its current rule, saves an active pick, and keeps the legacy prompt', async () => {
  const onSave = vi.fn()
  const room: CopilotDetail = {
    id: 'room-1',
    name: 'Deep Dive',
    prompt: 'legacy-prompt',
    activeRuleId: 'rule-b',
    description: 'Old description ',
  }

  await showModal({ copilot: room, mode: 'edit', onSave })

  await waitFor(() => expect(activeRuleCombobox().value).toBe('Rule B'))

  // The prompt textarea is gone, so the legacy prompt cannot be edited.
  expect(screen.queryByRole('textbox', { name: 'Prompt Content' })).toBeNull()

  // Pick another rule through the select.
  fireEvent.click(activeRuleCombobox())
  fireEvent.click(await screen.findByRole('option', { name: 'Rule A' }))

  await act(async () => {
    fireEvent.click(saveButton())
  })

  expect(onSave).toHaveBeenCalledTimes(1)
  const saved = onSave.mock.calls[0][0] as CopilotDetail
  expect(saved).toEqual(
    expect.objectContaining({
      id: 'room-1',
      name: 'Deep Dive',
      prompt: 'legacy-prompt',
      activeRuleId: 'rule-a',
      description: 'Old description',
    })
  )
  expect(mocks.setMemoryOwner).toHaveBeenCalledWith({ id: 'room-1', name: 'Deep Dive' }, true)
})

test('the select falls back to the built-in rule when the room has no activeRuleId', async () => {
  const room: CopilotDetail = { id: 'room-2', name: 'No rule room', prompt: '' }

  await showModal({ copilot: room, mode: 'edit', onSave: vi.fn() })

  await waitFor(() => expect(activeRuleCombobox().value).toBe('Default researcher'))
})

test('the active-rule select only offers shared rules from the store', async () => {
  mocks.readRules.mockResolvedValue([ruleA, ruleB, { ...ruleA, id: 'rule-c', name: 'Rule C' }])

  await showModal({
    copilot: { id: 'room-3', name: 'Room', prompt: '', activeRuleId: 'rule-c' },
    mode: 'edit',
    onSave: vi.fn(),
  })

  await waitFor(() => expect(activeRuleCombobox().value).toBe('Rule C'))

  fireEvent.click(activeRuleCombobox())

  expect(await screen.findByRole('option', { name: 'Rule A' })).toBeTruthy()
  expect(screen.getByRole('option', { name: 'Rule B' })).toBeTruthy()
  expect(screen.getByRole('option', { name: 'Rule C' })).toBeTruthy()
})

test('the manage-rules link closes the modal and navigates to the rules settings page', async () => {
  await showModal({
    copilot: { id: 'room-1', name: 'Deep Dive', prompt: '', activeRuleId: 'rule-a' },
    mode: 'edit',
    onSave: vi.fn(),
  })

  await waitFor(() => expect(screen.getByText('Manage rules')).toBeTruthy())

  fireEvent.click(screen.getByText('Manage rules'))

  expect(mocks.navigateToSettings).toHaveBeenCalledWith('/rules')
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
})

test('a regular room shows the room memory switch loaded from ownership', async () => {
  await showModal({ copilot: { id: 'room-1', name: 'Deep Dive', prompt: '' }, mode: 'edit', onSave: vi.fn() })

  expect(screen.getByText('Room Memory')).toBeTruthy()
  const switchControl = (await screen.findByRole('switch')) as HTMLInputElement
  expect(switchControl.disabled).toBe(false)
  expect(switchControl.checked).toBe(true)
  expect(screen.getByTestId('memories-list')).toBeTruthy()
})

test('the Unsorted room uses global memory without its own switch', async () => {
  await showModal({ copilot: { id: 'unsorted', name: 'Unsorted', prompt: '' }, mode: 'edit', onSave: vi.fn() })

  expect(screen.getByText('Room Memory')).toBeTruthy()
  expect(screen.getByText('Uses global memory')).toBeTruthy()
  expect(screen.queryByRole('switch')).toBeNull()
  expect(screen.queryByTestId('memories-list')).toBeNull()
})
