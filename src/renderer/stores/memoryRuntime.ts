import { MY_COPILOTS_STORAGE_KEY } from '@chatbox/core/application/copilots'
import {
  AGENT_MEMORIES_STORAGE_KEY,
  COPILOT_MEMORIES_STORAGE_KEY,
  COPILOT_MEMORY_OWNERS_STORAGE_KEY,
  COPILOT_MEMORY_TOKENS_STORAGE_KEY,
  type CopilotMemoryOwner,
  MemoryService,
} from '@chatbox/core/application/memory'
import type { CopilotDetail } from '@shared/types'
import { type CopilotMemoryStateToken, parseCopilotMemoryStateTokens } from '@shared/types/agent-persona'
import storage from '@/storage'
import { nonSessionStorageKey } from '@/storage/non-session-key'
import { createMemoryPreferenceWriter, createMirroredListAtom } from './persistedListAtom'

const myCopilots = createMirroredListAtom<CopilotDetail>(
  MY_COPILOTS_STORAGE_KEY,
  createMemoryPreferenceWriter<CopilotDetail>((value) =>
    storage.setItemNow(nonSessionStorageKey(MY_COPILOTS_STORAGE_KEY), value)
  ),
  () => storage.removeItem(nonSessionStorageKey(MY_COPILOTS_STORAGE_KEY))
)
const memoryOwners = createMirroredListAtom<CopilotMemoryOwner>(
  COPILOT_MEMORY_OWNERS_STORAGE_KEY,
  createMemoryPreferenceWriter<CopilotMemoryOwner>((value) =>
    storage.setItemNow(nonSessionStorageKey(COPILOT_MEMORY_OWNERS_STORAGE_KEY), value)
  ),
  () => storage.removeItem(nonSessionStorageKey(COPILOT_MEMORY_OWNERS_STORAGE_KEY))
)
const memoryTokens = createMirroredListAtom<CopilotMemoryStateToken>(
  COPILOT_MEMORY_TOKENS_STORAGE_KEY,
  createMemoryPreferenceWriter<CopilotMemoryStateToken>((value) =>
    storage.setItemNow(nonSessionStorageKey(COPILOT_MEMORY_TOKENS_STORAGE_KEY), value)
  ),
  () => storage.removeItem(nonSessionStorageKey(COPILOT_MEMORY_TOKENS_STORAGE_KEY)),
  parseCopilotMemoryStateTokens
)

export function readMyCopilots(): Promise<CopilotDetail[]> {
  return myCopilots.read()
}

export async function getCopilotName(copilotId: string): Promise<string | undefined> {
  return (await myCopilots.read()).find((copilot) => copilot.id === copilotId)?.name
}

export const reloadCopilotDefinitions = async (): Promise<void> => {
  await myCopilots.reload()
}

export const myCopilotsAtom = myCopilots.atom
export const copilotMemoryOwnersAtom = memoryOwners.atom
export const copilotMemoryTokensAtom = memoryTokens.atom

export const rendererMemoryService = new MemoryService({
  storage: {
    get: <T>(key: string) => storage.getItemRaw<T>(key),
    set: <T>(key: string, value: T): Promise<void> => {
      switch (key) {
        case AGENT_MEMORIES_STORAGE_KEY:
          return storage.setItemNow(nonSessionStorageKey(AGENT_MEMORIES_STORAGE_KEY), value)
        case COPILOT_MEMORIES_STORAGE_KEY:
          return storage.setItemNow(nonSessionStorageKey(COPILOT_MEMORIES_STORAGE_KEY), value)
        case COPILOT_MEMORY_OWNERS_STORAGE_KEY:
          return storage.setItemNow(nonSessionStorageKey(COPILOT_MEMORY_OWNERS_STORAGE_KEY), value)
        case COPILOT_MEMORY_TOKENS_STORAGE_KEY:
          return storage.setItemNow(nonSessionStorageKey(COPILOT_MEMORY_TOKENS_STORAGE_KEY), value)
        default:
          return Promise.reject(new Error('Unsupported memory storage key'))
      }
    },
  },
  preferenceLists: { owners: memoryOwners, tokens: memoryTokens },
})

let definitionMutation: Promise<unknown> = Promise.resolve()

export interface CopilotDefinitionStorageScope {
  reload(): Promise<void>
}

/** Serialize definition mutations and memory retirement. */
export function withCopilotDefinitionsLock<T>(
  operation: (scope: CopilotDefinitionStorageScope) => Promise<T>
): Promise<T> {
  const run = definitionMutation.then(async () => {
    await Promise.allSettled([myCopilots.read()])
    return operation({
      reload: async () => {
        await myCopilots.reload()
      },
    })
  })
  definitionMutation = run.catch(() => undefined)
  return run
}

export function addOrUpdateMyCopilot(target: CopilotDetail): Promise<void> {
  return withCopilotDefinitionsLock(() =>
    myCopilots.update((copilots) => {
      const existingIndex = copilots.findIndex((copilot) => copilot.id === target.id)
      if (existingIndex === -1) {
        return [{ ...target, createdAt: Date.now(), updatedAt: Date.now() }, ...copilots]
      }
      return copilots.map((copilot, index) =>
        index === existingIndex ? { ...copilot, ...target, updatedAt: Date.now() } : copilot
      )
    })
  )
}

export function removeMyCopilot(id: string): Promise<void> {
  return withCopilotDefinitionsLock(async () => {
    const previous = await myCopilots.read()
    await rendererMemoryService.retireCopilot(
      id,
      () => myCopilots.update((copilots) => copilots.filter((copilot) => copilot.id !== id)),
      async () => {
        await myCopilots.update(() => previous)
        await myCopilots.reload()
      }
    )
  })
}
