// @vitest-environment jsdom

import { MantineProvider } from '@mantine/core'
import { UNSORTED_ROOM_ID } from '@shared/folios'
import type { CopilotDetail } from '@shared/types'
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => {
  class NoModelConfiguredError extends Error {
    readonly name = 'NoModelConfiguredError'
  }

  return {
    navigate: vi.fn(),
    show: vi.fn(),
    createRoomSession: vi.fn(),
    submitNewUserMessage: vi.fn(),
    createRoom: vi.fn(),
    navigateToSettings: vi.fn(),
    getActiveRuleForRoom: vi.fn(),
    copilots: [] as CopilotDetail[],
    providers: [] as Array<{ id: string }>,
    NoModelConfiguredError,
  }
})

vi.mock('react-i18next', () => ({
  initReactI18next: { type: '3rdParty', init: vi.fn() },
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
  Link: ({
    to,
    params,
    children,
    ...rest
  }: { to: string; params?: Record<string, string>; children: ReactNode } & Record<string, unknown>) => (
    <a
      href={to}
      {...rest}
      onClick={(event) => {
        event.preventDefault()
        mocks.navigate({ to, params })
      }}
    >
      {children}
    </a>
  ),
  useNavigate: () => mocks.navigate,
}))

vi.mock('@ebay/nice-modal-react', () => ({ default: { show: mocks.show } }))

vi.mock('@/hooks/useCopilots', () => ({
  useMyCopilots: () => ({ copilots: mocks.copilots }),
}))

vi.mock('@/hooks/useProviders', () => ({
  useProviders: () => ({ providers: mocks.providers }),
}))

vi.mock('@/hooks/useCreateFolioRoom', () => ({
  useCreateFolioRoom: () => mocks.createRoom,
}))

vi.mock('@/stores/session/roomSessions', () => ({
  createRoomSession: mocks.createRoomSession,
  resolveDefaultSessionSettings: vi.fn(),
  NoModelConfiguredError: mocks.NoModelConfiguredError,
}))

vi.mock('@/stores/session/messages', () => ({
  submitNewUserMessage: mocks.submitNewUserMessage,
}))

vi.mock('@/modals/settings-navigation', () => ({
  navigateToSettings: mocks.navigateToSettings,
}))

vi.mock('@/stores/rulesStore', () => ({
  DEFAULT_RULE: {
    id: 'default-researcher',
    name: 'Default researcher',
    content: '',
    createdAt: 0,
    updatedAt: 0,
  },
  getActiveRuleForRoom: mocks.getActiveRuleForRoom,
}))

vi.mock('@/components/liza/LizaPanel', () => ({
  LizaPanel: ({ open }: { open: boolean }) => (open ? <div role="dialog" aria-label="Liza" /> : null),
}))

vi.mock('@/components/layout/Page', () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  PageHeader: ({ title, left, right }: { title: ReactNode; left?: ReactNode; right?: ReactNode }) => (
    <header>
      {left}
      {title}
      {right}
    </header>
  ),
}))

import { LandingPage } from './LandingPage'

function room(id: string, name: string, overrides: Partial<CopilotDetail> = {}): CopilotDetail {
  return {
    id,
    name,
    prompt: '',
    description: `${name} private preview text`,
    activeRuleId: 'default-researcher',
    ...overrides,
  }
}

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
      dispatchEvent: vi.fn(() => false),
    })),
  })

  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  vi.stubGlobal('ResizeObserver', ResizeObserverStub)
}

function renderLanding() {
  render(
    <MantineProvider>
      <LandingPage />
    </MantineProvider>
  )
}

function openComposer() {
  fireEvent.click(screen.getByRole('button', { name: 'Quick question' }))
}

function sendQuestion(text: string) {
  fireEvent.change(screen.getByLabelText('Question'), { target: { value: text } })
  fireEvent.click(screen.getByRole('button', { name: 'Send' }))
}

beforeEach(() => {
  vi.clearAllMocks()
  stubBrowserApis()
  mocks.copilots = [room('room-1', 'Deep Work'), room('room-2', 'Reading')]
  mocks.providers = [{ id: 'openai' }]
  mocks.createRoom.mockResolvedValue(undefined)
  mocks.createRoomSession.mockResolvedValue({ id: 'session-1', name: 'Untitled' })
  mocks.submitNewUserMessage.mockResolvedValue(undefined)
  mocks.getActiveRuleForRoom.mockResolvedValue({
    id: 'unsorted-rule',
    name: 'Open inquiry',
    content: '',
    createdAt: 0,
    updatedAt: 0,
  })
})

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

test('lists room names only, with Unsorted and a create-room row', () => {
  renderLanding()

  expect(screen.getByText('Deep Work')).toBeTruthy()
  expect(screen.getByText('Reading')).toBeTruthy()
  expect(screen.getByText('Unsorted')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Create a room' })).toBeTruthy()

  expect(screen.queryByText('Deep Work private preview text')).toBeNull()
  expect(screen.queryByText('Reading private preview text')).toBeNull()
})

test('shows the regular-room count and the active Unsorted rule', async () => {
  renderLanding()

  expect(screen.getByTestId('room-count').textContent).toContain('2 rooms')
  expect((await screen.findByTestId('unsorted-rule-name')).textContent).toContain('Open inquiry')
})

test('the quick-question composer shows the Unsorted rule and a change action', async () => {
  renderLanding()
  openComposer()

  expect((await screen.findByTestId('composer-rule-name')).textContent).toContain('Open inquiry')

  fireEvent.click(screen.getByRole('button', { name: 'Change Unsorted rule' }))

  expect(mocks.navigate).toHaveBeenCalledWith({ to: '/rooms/$roomId', params: { roomId: UNSORTED_ROOM_ID } })
})

test('opens a room by its id', () => {
  renderLanding()

  fireEvent.click(screen.getByText('Deep Work'))

  expect(mocks.navigate).toHaveBeenCalledWith({ to: '/rooms/$roomId', params: { roomId: 'room-1' } })
})

test('creates a room through copilot-settings in create mode and opens it', async () => {
  const created = room('new-room', 'New Room')
  renderLanding()

  fireEvent.click(screen.getByRole('button', { name: 'Create a room' }))

  expect(mocks.show).toHaveBeenCalledWith(
    'copilot-settings',
    expect.objectContaining({ mode: 'create', onSave: expect.any(Function) })
  )

  const props = mocks.show.mock.calls[0][1] as { onSave: (saved: CopilotDetail) => Promise<void> }
  await act(async () => {
    await props.onSave(created)
  })

  expect(mocks.createRoom).toHaveBeenCalledWith(created)
  expect(mocks.navigate).toHaveBeenCalledWith({ to: '/rooms/$roomId', params: { roomId: 'new-room' } })
})

test('sends a quick question into Unsorted and opens the new discussion', async () => {
  renderLanding()
  openComposer()

  await sendQuestion('What changed?')

  await waitFor(() => expect(mocks.createRoomSession).toHaveBeenCalledWith(UNSORTED_ROOM_ID))
  expect(mocks.submitNewUserMessage).toHaveBeenCalledWith(
    'session-1',
    expect.objectContaining({ needGenerating: true, newUserMsg: expect.objectContaining({ role: 'user' }) })
  )
  const params = mocks.submitNewUserMessage.mock.calls[0][1] as {
    newUserMsg: { contentParts: Array<{ type: string; text: string }> }
  }
  expect(params.newUserMsg.contentParts).toEqual([{ type: 'text', text: 'What changed?' }])
  expect(mocks.navigate).toHaveBeenCalledWith({ to: '/session/$sessionId', params: { sessionId: 'session-1' } })
})

test('shows a provider setup action instead of creating a session when no providers exist', async () => {
  mocks.providers = []
  renderLanding()
  openComposer()

  await sendQuestion('What changed?')

  await waitFor(() => expect(screen.getByText('Set up a model before asking a question.')).toBeTruthy())
  expect(mocks.createRoomSession).not.toHaveBeenCalled()

  fireEvent.click(screen.getByRole('button', { name: 'Set up a model' }))

  expect(mocks.navigateToSettings).toHaveBeenCalledWith('/provider')
})

test('shows the setup action and does not navigate when the session helper reports no model', async () => {
  mocks.createRoomSession.mockRejectedValue(new mocks.NoModelConfiguredError())
  renderLanding()
  openComposer()

  await sendQuestion('What changed?')

  await waitFor(() => expect(screen.getByText('Set up a model before asking a question.')).toBeTruthy())
  expect(mocks.createRoomSession).toHaveBeenCalledWith(UNSORTED_ROOM_ID)
  expect(mocks.submitNewUserMessage).not.toHaveBeenCalled()
  expect(mocks.navigate).not.toHaveBeenCalled()
})

test('opens Liza from the corner action', () => {
  renderLanding()

  fireEvent.click(screen.getByRole('button', { name: 'Ask Liza' }))

  expect(screen.getByRole('dialog', { name: 'Liza' })).toBeTruthy()
})
