import { sanitizeProviderSelection } from '@chatbox/core/domain/settings'
import type { SessionHeader, SessionSettings } from '@shared/types'
import { rendererApplication } from '@/app/renderer-application'
import { lastUsedModelStore } from '@/stores/lastUsedModelStore'
import { settingsStore } from '@/stores/settingsStore'

/** Raised when a room action needs a model but no usable provider is configured. */
export class NoModelConfiguredError extends Error {
  readonly name = 'NoModelConfiguredError'

  constructor() {
    super('No chat model is configured')
  }
}

/**
 * Resolve the model a new room discussion starts with. The explicit default
 * wins; the last used chat model is only a fallback. ChatboxAI is never a valid
 * choice for Folios, even when it is the stored default.
 */
export function resolveDefaultSessionSettings(): SessionSettings {
  const settings = settingsStore.getState().getSettings()
  const configured = sanitizeProviderSelection(settings.defaultChatModel)
  if (configured) {
    return { provider: configured.provider, modelId: configured.model }
  }

  const lastUsed = sanitizeProviderSelection(lastUsedModelStore.getState().chat)
  if (lastUsed) {
    return { provider: lastUsed.provider, modelId: lastUsed.modelId }
  }

  throw new NoModelConfiguredError()
}

/**
 * Create an empty chat session in a room. The room's active rule is resolved
 * from the room record at generation time, so no rule text is written into the
 * session and no system message is stored.
 */
export function createRoomSession(roomId: string): Promise<SessionHeader> {
  try {
    const settings = resolveDefaultSessionSettings()
    return rendererApplication.sessions.createSession({
      name: 'Untitled',
      type: 'chat',
      threadName: '',
      copilotId: roomId,
      messages: [],
      settings,
    })
  } catch (error) {
    return Promise.reject(error)
  }
}
