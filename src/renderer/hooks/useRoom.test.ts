// @vitest-environment jsdom

import type { CopilotDetail } from '@shared/types'
import { act, renderHook, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  copilots: [] as CopilotDetail[],
  readMyCopilots: vi.fn(),
}))

vi.mock('@/hooks/useCopilots', () => ({
  useMyCopilots: () => ({ copilots: mocks.copilots }),
}))

vi.mock('@/stores/copilotStore', () => ({
  readMyCopilots: mocks.readMyCopilots,
}))

import { useRoom } from './useRoom'

const room: CopilotDetail = { id: 'room-1', name: 'Deep Work', prompt: '' }

function deferred<T>() {
  let resolve: (value: T) => void = () => undefined
  const promise = new Promise<T>((next) => {
    resolve = next
  })
  return { promise, resolve }
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.copilots = []
})

test('stays loading until persisted rooms resolve, then finds a deep-linked room', async () => {
  const pending = deferred<CopilotDetail[]>()
  mocks.readMyCopilots.mockReturnValue(pending.promise)

  const { result } = renderHook(() => useRoom('room-1'))

  expect(result.current).toEqual({ room: undefined, isLoading: true })

  await act(async () => {
    pending.resolve([room])
    await pending.promise
  })

  await waitFor(() => expect(result.current.isLoading).toBe(false))
  expect(result.current.room?.id).toBe('room-1')
})

test('reports a missing room only after the persisted read resolves', async () => {
  const pending = deferred<CopilotDetail[]>()
  mocks.readMyCopilots.mockReturnValue(pending.promise)

  const { result } = renderHook(() => useRoom('missing-room'))

  expect(result.current.isLoading).toBe(true)

  await act(async () => {
    pending.resolve([])
    await pending.promise
  })

  await waitFor(() => expect(result.current.isLoading).toBe(false))
  expect(result.current.room).toBeUndefined()
})

test('uses an already hydrated copilot atom without waiting', () => {
  const pending = deferred<CopilotDetail[]>()
  mocks.copilots = [room]
  mocks.readMyCopilots.mockReturnValue(pending.promise)

  const { result } = renderHook(() => useRoom('room-1'))

  expect(result.current.room?.id).toBe('room-1')
  expect(result.current.isLoading).toBe(false)
})
