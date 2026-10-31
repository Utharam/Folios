import type { CopilotDetail } from '@shared/types'
import { useCallback } from 'react'
import { addOrUpdateMyCopilot, enableCopilotMemory } from '@/stores/copilotStore'

export type CreateFolioRoom = (room: CopilotDetail) => Promise<CopilotDetail>

/**
 * Persist a room record and give it its own memory list.
 *
 * Shared by every create-room entry point (Liza, the landing create row) so a
 * saved room always ends up with the same storage and memory behavior. The
 * caller owns the modal, navigation and any closing UI.
 */
export function useCreateFolioRoom(): CreateFolioRoom {
  return useCallback(async (room: CopilotDetail) => {
    await addOrUpdateMyCopilot(room)
    await enableCopilotMemory({ id: room.id, name: room.name })
    return room
  }, [])
}
