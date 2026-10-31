import { UNSORTED_ROOM_ID } from '@shared/folios'
import type { SessionMetaRecord } from '@shared/types'
import { useEffect, useState } from 'react'
import { rendererApplication } from '@/app/renderer-application'

export interface RoomDiscussionsState {
  discussions: SessionMetaRecord[]
  isLoading: boolean
}

/**
 * Conversations shown on a room page. Room membership is the auto-created
 * session folder keyed by `copilotId`; archived and hidden sessions stay out.
 * Unsorted also collects legacy unfiled sessions so they remain reachable.
 */
export function useRoomDiscussions(roomId: string): RoomDiscussionsState {
  const [discussions, setDiscussions] = useState<SessionMetaRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let active = true
    setIsLoading(true)
    setDiscussions([])

    async function load() {
      try {
        const [folders, sessions] = await Promise.all([
          rendererApplication.sessions.listSessionFolders(),
          rendererApplication.sessionQueryBridge.listSessionsMeta(),
        ])
        if (!active) return

        const roomFolder = folders.find((folder) => folder.copilotId === roomId)
        const visible = sessions.filter((session) => session.archivedAt === undefined && !session.hidden)
        const roomDiscussions =
          roomId === UNSORTED_ROOM_ID
            ? visible.filter(
                (session) =>
                  session.folderId === undefined || (roomFolder !== undefined && session.folderId === roomFolder.id)
              )
            : roomFolder
              ? visible.filter((session) => session.folderId === roomFolder.id)
              : []

        setDiscussions(roomDiscussions)
      } catch (error) {
        console.error('useRoomDiscussions: failed to load room discussions', error)
        if (active) setDiscussions([])
      } finally {
        if (active) setIsLoading(false)
      }
    }

    void load()

    return () => {
      active = false
    }
  }, [roomId])

  return { discussions, isLoading }
}
