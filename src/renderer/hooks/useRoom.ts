import type { CopilotDetail } from '@shared/types'
import { useEffect, useState } from 'react'
import { useMyCopilots } from '@/hooks/useCopilots'
import { readMyCopilots } from '@/stores/copilotStore'

export interface RoomLookup {
  room: CopilotDetail | undefined
  isLoading: boolean
}

/**
 * Resolve a room for a deep link without treating the pre-hydration empty
 * atom as a missing room. `readMyCopilots()` shares the atom's storage read,
 * and its result bridges the frame between that read resolving and React
 * re-rendering with the hydrated atom.
 */
export function useRoom(roomId: string): RoomLookup {
  const { copilots } = useMyCopilots()
  const [loadedRooms, setLoadedRooms] = useState<CopilotDetail[] | null>(null)

  useEffect(() => {
    let active = true
    setLoadedRooms(null)

    readMyCopilots()
      .then((rooms) => {
        if (active) setLoadedRooms(rooms)
      })
      .catch((error) => {
        console.error('useRoom: failed to load rooms', error)
        if (active) setLoadedRooms([])
      })

    return () => {
      active = false
    }
  }, [])

  const room =
    copilots.find((candidate) => candidate.id === roomId) ?? loadedRooms?.find((candidate) => candidate.id === roomId)

  return {
    room,
    isLoading: room === undefined && loadedRooms === null,
  }
}
