import { UNSORTED_ROOM_ID } from '@shared/folios'
import type { SessionPromptContextSnapshot } from '@shared/types'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import {
  getSessionMemorySelection,
  isRegularRoom,
  resolveSessionMemoryEnabled,
  snapshotMatchesLiveSessionMemory,
} from './roomMemory'

const mocks = vi.hoisted(() => ({
  getSelection: vi.fn(),
}))

vi.mock('./copilotStore', () => ({
  getCopilotMemorySelection: mocks.getSelection,
}))

const globalSelection = () => ({ scope: { type: 'global' as const }, memoryStateToken: '' })

function copilotSelection(copilotId: string) {
  return {
    scope: { type: 'copilot' as const, copilotId, epoch: 0 },
    memoryStateToken: 'copilot-token',
  }
}

function snapshot(overrides: Partial<SessionPromptContextSnapshot> = {}): SessionPromptContextSnapshot {
  return {
    version: 1,
    soul: '',
    memories: [],
    workspaceInstructions: '',
    workspaceDirectories: [],
    capturedAt: 1700000000000,
    ...overrides,
  }
}

describe('room memory policy', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.getSelection.mockResolvedValue(globalSelection())
  })

  test('treats only copilot-backed sessions other than Unsorted as regular rooms', () => {
    expect(isRegularRoom('room-1')).toBe(true)
    expect(isRegularRoom(UNSORTED_ROOM_ID)).toBe(false)
    expect(isRegularRoom(undefined)).toBe(false)
  })

  test('regular rooms only have memory when their own copilot memory is enabled', () => {
    expect(resolveSessionMemoryEnabled('room-1', { type: 'global' }, true)).toBe(false)
    expect(resolveSessionMemoryEnabled('room-1', { type: 'global' }, false)).toBe(false)
    expect(resolveSessionMemoryEnabled('room-1', copilotSelection('room-1').scope, false)).toBe(true)
  })

  test('Unsorted and non-room sessions follow the global switch', () => {
    expect(resolveSessionMemoryEnabled(UNSORTED_ROOM_ID, { type: 'global' }, true)).toBe(true)
    expect(resolveSessionMemoryEnabled(UNSORTED_ROOM_ID, { type: 'global' }, false)).toBe(false)
    expect(resolveSessionMemoryEnabled(undefined, { type: 'global' }, true)).toBe(true)
  })

  test('Unsorted resolves the global store instead of a hidden copilot owner', async () => {
    mocks.getSelection.mockImplementation(async (copilotId?: string) =>
      copilotId === undefined ? globalSelection() : copilotSelection(copilotId)
    )

    await expect(getSessionMemorySelection(UNSORTED_ROOM_ID)).resolves.toEqual(globalSelection())
    expect(mocks.getSelection).toHaveBeenCalledWith(undefined)

    await expect(getSessionMemorySelection('room-1')).resolves.toEqual(copilotSelection('room-1'))
  })

  test('a regular room snapshot captured with memory off still matches the live policy', async () => {
    await expect(
      snapshotMatchesLiveSessionMemory('room-1', snapshot({ memoryEnabled: false, memoryStateToken: '' }), {
        memoryEnabled: true,
      })
    ).resolves.toBe(true)
  })

  test('Unsorted matches a snapshot against the global store', async () => {
    await expect(
      snapshotMatchesLiveSessionMemory(UNSORTED_ROOM_ID, snapshot({ memoryEnabled: true, memoryStateToken: '' }), {
        memoryEnabled: true,
      })
    ).resolves.toBe(true)
  })
})
