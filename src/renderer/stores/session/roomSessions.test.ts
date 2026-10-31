import { beforeEach, describe, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  createSession: vi.fn(),
  getSettings: vi.fn(),
  getLastChatModel: vi.fn(),
}))

vi.mock('@/app/renderer-application', () => ({
  rendererApplication: {
    sessions: {
      createSession: mocks.createSession,
    },
  },
}))

vi.mock('@/stores/settingsStore', () => ({
  settingsStore: {
    getState: () => ({ getSettings: mocks.getSettings }),
  },
}))

vi.mock('@/stores/lastUsedModelStore', () => ({
  lastUsedModelStore: {
    getState: () => ({ chat: mocks.getLastChatModel() }),
  },
}))

import { createRoomSession, NoModelConfiguredError, resolveDefaultSessionSettings } from './roomSessions'

beforeEach(() => {
  vi.clearAllMocks()
  mocks.getSettings.mockReturnValue({})
  mocks.getLastChatModel.mockReturnValue(undefined)
  mocks.createSession.mockImplementation(async (session: Record<string, unknown>) => ({
    id: 'session-1',
    ...session,
  }))
})

describe('createRoomSession', () => {
  test('creates an empty chat session linked to the room with the configured default model', async () => {
    mocks.getSettings.mockReturnValue({ defaultChatModel: { provider: 'openai', model: 'gpt-5' } })
    mocks.getLastChatModel.mockReturnValue({ provider: 'anthropic', modelId: 'claude-sonnet' })

    const session = await createRoomSession('room-1')

    expect(mocks.createSession).toHaveBeenCalledTimes(1)
    const payload = mocks.createSession.mock.calls[0][0]
    expect(payload).toMatchObject({
      type: 'chat',
      copilotId: 'room-1',
      messages: [],
      settings: { provider: 'openai', modelId: 'gpt-5' },
    })
    expect(payload.messages).toEqual([])
    expect(session.id).toBe('session-1')
  })

  test('falls back to the last used chat model when no default is configured', async () => {
    mocks.getLastChatModel.mockReturnValue({ provider: 'anthropic', modelId: 'claude-sonnet' })

    expect(resolveDefaultSessionSettings()).toEqual({
      provider: 'anthropic',
      modelId: 'claude-sonnet',
    })

    await createRoomSession('room-1')

    expect(mocks.createSession.mock.calls[0][0].settings).toEqual({
      provider: 'anthropic',
      modelId: 'claude-sonnet',
    })
  })

  test('never chooses ChatboxAI and reports a missing model with NoModelConfiguredError', async () => {
    mocks.getSettings.mockReturnValue({ defaultChatModel: { provider: 'chatbox-ai', model: 'chatboxai-4' } })
    mocks.getLastChatModel.mockReturnValue({ provider: 'chatbox-ai', modelId: 'chatboxai-4' })

    const error = await createRoomSession('room-1').catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(NoModelConfiguredError)
    expect(error).toMatchObject({ name: 'NoModelConfiguredError' })
    expect(mocks.createSession).not.toHaveBeenCalled()
  })
})
