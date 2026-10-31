import type { CopilotDetail } from '@shared/types'
import { useCallback } from 'react'
import { addOrUpdateMyCopilot } from '@/stores/copilotStore'

export type CreateFolioRoom = (room: CopilotDetail) => Promise<CopilotDetail>

/**
 * Persist a room record.
 *
 * Shared by every create-room entry point (Liza, the landing create row). The
 * settings modal already applies the room's memory switch before `onSave`, so
 * this hook must not re-enable memory: the modal's choice always wins. The
 * caller owns the modal, navigation and any closing UI.
 */
export function useCreateFolioRoom(): CreateFolioRoom {
  return useCallback(async (room: CopilotDetail) => {
    await addOrUpdateMyCopilot(room)
    return room
  }, [])
}
