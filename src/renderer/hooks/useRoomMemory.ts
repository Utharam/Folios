import { UNSORTED_ROOM_ID } from '@shared/folios'
import { useCallback, useEffect, useState } from 'react'
import { listCopilotMemories, listMemories } from '@/stores/agentPersonaStore'

async function countRoomMemories(roomId: string): Promise<number> {
  const memories = roomId === UNSORTED_ROOM_ID ? await listMemories() : await listCopilotMemories(roomId)
  return memories.length
}

/** Count the memories a room owns; Unsorted counts the shared global list. */
export function useRoomMemory(roomId: string) {
  const [count, setCount] = useState(0)

  const refresh = useCallback(async () => {
    try {
      setCount(await countRoomMemories(roomId))
    } catch (error) {
      console.error('useRoomMemory: failed to count room memories', error)
      setCount(0)
    }
  }, [roomId])

  useEffect(() => {
    void refresh()
  }, [refresh])

  return { count, refresh }
}
