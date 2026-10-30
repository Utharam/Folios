// @vitest-environment jsdom

import { LAST_USED_MODEL_PERSIST_KEY } from '@chatbox/react/stores'
import { beforeEach, expect, test, vi } from 'vitest'

beforeEach(() => {
  localStorage.clear()
  vi.resetModules()
})

test('drops persisted Chatbox AI last-used chat and task models during hydration', async () => {
  localStorage.setItem(
    LAST_USED_MODEL_PERSIST_KEY,
    JSON.stringify({
      state: {
        chat: { provider: 'chatbox-ai', modelId: 'chatboxai-4' },
        picture: { provider: 'openai', modelId: 'gpt-image-1' },
        task: { provider: 'chatbox-ai', modelId: 'chatboxai-3.5' },
      },
      version: 0,
    })
  )

  const { initLastUsedModelStore, lastUsedModelStore } = await import('./lastUsedModelStore')
  await initLastUsedModelStore()

  expect(lastUsedModelStore.getState().chat).toBeUndefined()
  expect(lastUsedModelStore.getState().task).toBeUndefined()
  expect(lastUsedModelStore.getState().picture).toEqual({ provider: 'openai', modelId: 'gpt-image-1' })
})
