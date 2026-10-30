import { beforeEach, describe, expect, it, vi } from 'vitest'

const ofetchMock = vi.hoisted(() => vi.fn())
const fetchSpy = vi.spyOn(globalThis, 'fetch')

vi.mock('ofetch', () => ({ ofetch: ofetchMock }))
vi.mock('@/platform', () => ({
  default: {
    type: 'web',
    getPlatform: vi.fn().mockResolvedValue('web'),
    getVersion: vi.fn().mockResolvedValue('web'),
    getConfig: vi.fn().mockResolvedValue({ uuid: 'test-uuid' }),
  },
}))
vi.mock('@/stores/authInfoStore', () => ({
  authInfoStore: {
    getState: () => ({ getTokens: () => null }),
  },
}))

import { recordCopilotUsage } from './remote'

describe('recordCopilotUsage', () => {
  beforeEach(() => {
    ofetchMock.mockReset()
    fetchSpy.mockClear()
  })

  it.each([
    ['create_session', 'copilot-1'],
    ['create_thread', 'copilot-1'],
    ['create_message', 'copilot-1'],
    ['use_copilot', 'copilot-2'],
  ] as const)('%s does not issue any chatboxai.app request', async (action, id) => {
    await expect(recordCopilotUsage({ id, action })).resolves.toBeUndefined()

    expect(ofetchMock).not.toHaveBeenCalled()
    expect(fetchSpy).not.toHaveBeenCalled()
  })
})
