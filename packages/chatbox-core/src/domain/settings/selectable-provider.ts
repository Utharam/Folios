import { ModelProviderEnum } from '../../types/provider'

/** Chatbox AI is no longer registered as a selectable provider. */
export function isChatboxAIProvider(provider: string | undefined | null): boolean {
  return provider === ModelProviderEnum.ChatboxAI
}

/**
 * Drops a persisted model selection that points at the removed Chatbox AI
 * provider so callers fall back to their normal no-model/setup path instead of
 * throwing ModelProviderNotFoundError at send time.
 */
export function sanitizeProviderSelection<T extends { provider?: string }>(
  selection: T | undefined | null
): T | undefined {
  if (!selection || isChatboxAIProvider(selection.provider)) {
    return undefined
  }
  return selection
}

/** Removes both the Chatbox AI provider and its model id from persisted session settings. */
export function sanitizeSessionSettings<T extends { provider?: string; modelId?: string }>(settings: T): T {
  if (!isChatboxAIProvider(settings.provider)) {
    return settings
  }
  const { provider: _provider, modelId: _modelId, ...rest } = settings
  return rest as T
}
