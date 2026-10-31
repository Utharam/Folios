// @vitest-environment jsdom

import { MantineProvider } from '@mantine/core'
import type { CopilotDetail } from '@shared/types'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  show: vi.fn(),
  navigate: vi.fn(),
  navigateToSettings: vi.fn(),
  addOrUpdateMyCopilot: vi.fn(),
  enableCopilotMemory: vi.fn(),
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

vi.mock('@ebay/nice-modal-react', () => ({ default: { show: mocks.show } }))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }))
vi.mock('@/modals/settings-navigation', () => ({ navigateToSettings: mocks.navigateToSettings }))
vi.mock('@/stores/copilotStore', () => ({
  addOrUpdateMyCopilot: mocks.addOrUpdateMyCopilot,
  enableCopilotMemory: mocks.enableCopilotMemory,
}))
vi.mock('@/components/common/AdaptiveModal', () => ({
  AdaptiveModal: ({ opened, children, title }: { opened: boolean; children: ReactNode; title?: ReactNode }) =>
    opened ? (
      <div role="dialog">
        {title}
        {children}
      </div>
    ) : null,
}))

import { LizaPanel } from './LizaPanel'

const room: CopilotDetail = {
  id: 'room-1',
  name: 'Deep Dive',
  prompt: '',
  activeRuleId: 'default-researcher',
}

function renderPanel(onClose = vi.fn()) {
  render(
    <MantineProvider>
      <LizaPanel open onClose={onClose} />
    </MantineProvider>
  )
  return onClose
}

function action(name: RegExp) {
  return screen.getByRole('button', { name })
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
}

beforeEach(() => {
  vi.clearAllMocks()
  stubMatchMedia()
  mocks.addOrUpdateMyCopilot.mockResolvedValue(undefined)
  mocks.enableCopilotMemory.mockResolvedValue(undefined)
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('the panel introduces Liza as a setup assistant, not a research chat', () => {
  renderPanel()

  expect(screen.getByText('I can set up a room or a rule. I don’t answer research questions.')).toBeTruthy()
  expect(action(/Create a room/)).toBeTruthy()
  expect(action(/Create a rule/)).toBeTruthy()
  expect(action(/Explain a setting/)).toBeTruthy()
})

test('Create a room opens copilot-settings in create mode and persists the room on save', async () => {
  const onClose = renderPanel()

  fireEvent.click(action(/Create a room/))

  expect(mocks.show).toHaveBeenCalledTimes(1)
  const [modalId, props] = mocks.show.mock.calls[0] as [
    string,
    { mode?: string; onSave: (saved: CopilotDetail) => Promise<void> },
  ]
  expect(modalId).toBe('copilot-settings')
  expect(props.mode).toBe('create')

  await act(async () => {
    await props.onSave(room)
  })

  expect(mocks.addOrUpdateMyCopilot).toHaveBeenCalledWith(room)
  // The modal owns the memory switch and applies it before onSave runs.
  expect(mocks.enableCopilotMemory).not.toHaveBeenCalled()
  expect(onClose).toHaveBeenCalledTimes(1)
})

test('Create a rule closes the panel and opens the rules page with new=1', () => {
  const onClose = renderPanel()

  fireEvent.click(action(/Create a rule/))

  expect(onClose).toHaveBeenCalledTimes(1)
  expect(mocks.navigate).toHaveBeenCalledWith({ to: '/settings/rules', search: { new: '1' } })
})

test('Explain a setting closes the panel and opens the settings page', () => {
  const onClose = renderPanel()

  fireEvent.click(action(/Explain a setting/))

  expect(onClose).toHaveBeenCalledTimes(1)
  expect(mocks.navigateToSettings).toHaveBeenCalledWith('/general')
})

test('running Liza actions never calls fetch or a model', () => {
  const fetchSpy = vi.fn()
  vi.stubGlobal('fetch', fetchSpy)
  const onClose = renderPanel()

  fireEvent.click(action(/Create a room/))
  fireEvent.click(action(/Create a rule/))
  fireEvent.click(action(/Explain a setting/))

  expect(fetchSpy).not.toHaveBeenCalled()
  expect(mocks.show).toHaveBeenCalledWith('copilot-settings', expect.objectContaining({ mode: 'create' }))
  expect(onClose).toHaveBeenCalled()
})
