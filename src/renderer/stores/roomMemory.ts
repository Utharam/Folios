import {
  type CopilotMemorySelection,
  sessionPromptContextSnapshotMatchesMemoryState,
} from '@chatbox/core/application/memory'
import { UNSORTED_ROOM_ID } from '@shared/folios'
import type { SessionPromptContextSnapshot } from '@shared/types'
import { combineMemoryStateTokens, type MemoryScope } from '@shared/types/agent-persona'
import { getCopilotMemorySelection } from './copilotStore'

export interface SessionMemoryGlobalSettings {
  memoryEnabled?: boolean
  memoryStateToken?: string
}

/** Accept settings directly or as a getter read after the async selection. */
export type SessionMemoryGlobalSettingsSource = SessionMemoryGlobalSettings | (() => SessionMemoryGlobalSettings)

function readGlobalSettings(source: SessionMemoryGlobalSettingsSource): SessionMemoryGlobalSettings {
  return typeof source === 'function' ? source() : source
}

export interface SessionMemoryState {
  memoryScope: MemoryScope
  memoryEnabled: boolean
  memoryStateToken: string
}

/** Regular rooms are copilot-backed; Unsorted and non-room sessions are not. */
export function isRegularRoom(copilotId: string | undefined): boolean {
  return Boolean(copilotId) && copilotId !== UNSORTED_ROOM_ID
}

/**
 * Effective memory switch for a session: a regular room needs its own Copilot
 * memory; Unsorted and non-room sessions follow the global switch.
 */
export function resolveSessionMemoryEnabled(
  copilotId: string | undefined,
  memoryScope: MemoryScope,
  globalMemoryEnabled: boolean | undefined
): boolean {
  return isRegularRoom(copilotId)
    ? memoryScope.type === 'copilot'
    : memoryScope.type === 'copilot' || globalMemoryEnabled !== false
}

/**
 * Resolve the memory source for a session. Unsorted is the shared global bucket,
 * never a hidden Copilot memory store keyed by its id.
 */
export function getSessionMemorySelection(copilotId: string | undefined): Promise<CopilotMemorySelection> {
  return getCopilotMemorySelection(isRegularRoom(copilotId) ? copilotId : undefined)
}

/** Resolve the live scope, effective switch, and state token for one generation. */
export async function resolveSessionMemoryState(
  copilotId: string | undefined,
  globalSettings: SessionMemoryGlobalSettingsSource
): Promise<SessionMemoryState> {
  const selection = await getSessionMemorySelection(copilotId)
  const memoryScope = selection.scope
  const liveGlobalSettings = readGlobalSettings(globalSettings)
  return {
    memoryScope,
    memoryEnabled: resolveSessionMemoryEnabled(copilotId, memoryScope, liveGlobalSettings.memoryEnabled),
    memoryStateToken: combineMemoryStateTokens(
      selection.memoryStateToken,
      memoryScope.type === 'global' ? liveGlobalSettings.memoryStateToken : ''
    ),
  }
}

/**
 * Whether a captured snapshot still describes the live memory source. Shared by
 * the generation harness and the late-persist guard so the two cannot drift.
 */
export async function snapshotMatchesLiveSessionMemory(
  copilotId: string | undefined,
  snapshot: SessionPromptContextSnapshot,
  globalSettings: SessionMemoryGlobalSettingsSource
): Promise<boolean> {
  const { memoryScope, memoryEnabled, memoryStateToken } = await resolveSessionMemoryState(copilotId, globalSettings)
  return sessionPromptContextSnapshotMatchesMemoryState(snapshot, memoryScope, memoryEnabled, memoryStateToken)
}
