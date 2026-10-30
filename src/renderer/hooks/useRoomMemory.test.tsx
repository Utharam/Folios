// @vitest-environment jsdom
import { UNSORTED_ROOM_ID } from '@shared/folios'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { useRoomMemory } from './useRoomMemory'

const mocks = vi.hoisted(() => ({
  listMemories: vi.fn(),
  listCopilotMemories: vi.fn(),
}))

vi.mock('@/stores/agentPersonaStore', () => ({
  listMemories: mocks.listMemories,
  listCopilotMemories: mocks.listCopilotMemories,
}))

function memoryEntries(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `memory-${index}`,
    content: `Memory ${index}`,
    createdAt: 1700000000000,
  }))
}

describe('useRoomMemory', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mocks.listMemories.mockResolvedValue([])
    mocks.listCopilotMemories.mockResolvedValue([])
  })

  test('counts global memories for Unsorted', async () => {
    mocks.listMemories.mockResolvedValue(memoryEntries(3))

    const { result } = renderHook(() => useRoomMemory(UNSORTED_ROOM_ID))

    await waitFor(() => expect(result.current.count).toBe(3))
    expect(mocks.listMemories).toHaveBeenCalledTimes(1)
    expect(mocks.listCopilotMemories).not.toHaveBeenCalled()
  })

  test('counts the room copilot memories for a regular room', async () => {
    mocks.listCopilotMemories.mockResolvedValue(memoryEntries(2))

    const { result } = renderHook(() => useRoomMemory('room-1'))

    await waitFor(() => expect(result.current.count).toBe(2))
    expect(mocks.listCopilotMemories).toHaveBeenCalledWith('room-1')
    expect(mocks.listMemories).not.toHaveBeenCalled()
  })

  test('refresh reloads the current room count', async () => {
    mocks.listCopilotMemories.mockResolvedValueOnce(memoryEntries(1))
    const { result } = renderHook(() => useRoomMemory('room-1'))
    await waitFor(() => expect(result.current.count).toBe(1))

    mocks.listCopilotMemories.mockResolvedValueOnce(memoryEntries(4))
    await act(async () => {
      await result.current.refresh()
    })

    expect(result.current.count).toBe(4)
    expect(mocks.listCopilotMemories).toHaveBeenCalledTimes(2)
  })

  test('ignores a stale response after the room changes', async () => {
    let resolveFirstRoom: (entries: ReturnType<typeof memoryEntries>) => void = () => undefined
    const firstRoomRequest = new Promise<ReturnType<typeof memoryEntries>>((resolve) => {
      resolveFirstRoom = resolve
    })
    mocks.listCopilotMemories.mockImplementationOnce(() => firstRoomRequest).mockResolvedValueOnce(memoryEntries(1))

    const { result, rerender } = renderHook(({ roomId }) => useRoomMemory(roomId), {
      initialProps: { roomId: 'room-a' },
    })
    rerender({ roomId: 'room-b' })
    await waitFor(() => expect(result.current.count).toBe(1))

    await act(async () => {
      resolveFirstRoom(memoryEntries(4))
      await firstRoomRequest
    })

    expect(result.current.count).toBe(1)
    expect(mocks.listCopilotMemories.mock.calls.map(([roomId]) => roomId)).toEqual(['room-a', 'room-b'])
  })

  test('returns zero and logs when the memory store fails', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined)
    mocks.listCopilotMemories.mockResolvedValueOnce(memoryEntries(2))
    const { result } = renderHook(() => useRoomMemory('room-1'))
    await waitFor(() => expect(result.current.count).toBe(2))

    mocks.listCopilotMemories.mockRejectedValueOnce(new Error('storage unavailable'))
    await act(async () => {
      await expect(result.current.refresh()).resolves.toBeUndefined()
    })

    expect(result.current.count).toBe(0)
    expect(consoleError).toHaveBeenCalledWith('useRoomMemory: failed to count room memories', expect.any(Error))
    consoleError.mockRestore()
  })
})
