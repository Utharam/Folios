// @vitest-environment jsdom

import { UNSORTED_ROOM_ID } from '@shared/folios'
import type { SessionFolder, SessionMetaRecord } from '@shared/types'
import { renderHook, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  listSessionFolders: vi.fn(),
  listSessionsMeta: vi.fn(),
}))

vi.mock('@/app/renderer-application', () => ({
  rendererApplication: {
    sessions: {
      listSessionFolders: mocks.listSessionFolders,
    },
    sessionQueryBridge: {
      listSessionsMeta: mocks.listSessionsMeta,
    },
  },
}))

import { useRoomDiscussions } from './useRoomDiscussions'

function meta(id: string, overrides: Partial<SessionMetaRecord> = {}): SessionMetaRecord {
  return {
    id,
    name: id,
    sortOrder: 1,
    createdAt: 1,
    ...overrides,
  }
}

beforeEach(() => {
  vi.clearAllMocks()
  mocks.listSessionFolders.mockResolvedValue([])
  mocks.listSessionsMeta.mockResolvedValue([])
})

test('returns only visible sessions in the room folder, in display order', async () => {
  mocks.listSessionFolders.mockResolvedValue([
    { id: 'folder-1', name: 'Room 1', copilotId: 'room-1' },
    { id: 'folder-2', name: 'Room 2', copilotId: 'room-2' },
  ] as SessionFolder[])
  mocks.listSessionsMeta.mockResolvedValue([
    meta('room-1-first', { folderId: 'folder-1', sortOrder: 3 }),
    meta('room-2', { folderId: 'folder-2', sortOrder: 2 }),
    meta('room-1-archived', { folderId: 'folder-1', archivedAt: 1 }),
    meta('room-1-hidden', { folderId: 'folder-1', hidden: true }),
    meta('unfiled'),
    meta('room-1-last', { folderId: 'folder-1', sortOrder: 1 }),
  ])

  const { result } = renderHook(() => useRoomDiscussions('room-1'))

  await waitFor(() => expect(result.current.isLoading).toBe(false))

  expect(result.current.discussions.map((discussion) => discussion.id)).toEqual(['room-1-first', 'room-1-last'])
})

test('returns no discussions when the room has no folder', async () => {
  mocks.listSessionsMeta.mockResolvedValue([meta('room-session', { folderId: 'somewhere-else' }), meta('unfiled')])

  const { result } = renderHook(() => useRoomDiscussions('room-without-folder'))

  await waitFor(() => expect(result.current.isLoading).toBe(false))

  expect(result.current.discussions).toEqual([])
})

test('Unsorted includes its folder and unfiled sessions but excludes archived and hidden ones', async () => {
  mocks.listSessionFolders.mockResolvedValue([
    { id: 'unsorted-folder', name: 'Unsorted', copilotId: UNSORTED_ROOM_ID },
    { id: 'room-folder', name: 'Room', copilotId: 'room-1' },
  ] as SessionFolder[])
  mocks.listSessionsMeta.mockResolvedValue([
    meta('unsorted-folder-session', { folderId: 'unsorted-folder' }),
    meta('unfiled-session'),
    meta('other-room-session', { folderId: 'room-folder' }),
    meta('archived-unfiled', { archivedAt: 10 }),
    meta('hidden-unfiled', { hidden: true }),
    meta('archived-unsorted', { folderId: 'unsorted-folder', archivedAt: 10 }),
    meta('hidden-unsorted', { folderId: 'unsorted-folder', hidden: true }),
  ])

  const { result } = renderHook(() => useRoomDiscussions(UNSORTED_ROOM_ID))

  await waitFor(() => expect(result.current.isLoading).toBe(false))

  expect(result.current.discussions.map((discussion) => discussion.id)).toEqual([
    'unsorted-folder-session',
    'unfiled-session',
  ])
})
