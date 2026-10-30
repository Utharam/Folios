import {
  createLastUsedModelStore,
  type LastUsedModel,
  type LastUsedModelState,
  type LastUsedModelStoreState,
  useLastUsedModelStore as useSharedLastUsedModelStore,
} from '@chatbox/react/stores'
import { sanitizeProviderSelection } from '@chatbox/core/domain/settings'
import { getSafeStorage } from './safeStorage'

export const lastUsedModelStore = createLastUsedModelStore({
  storage: getSafeStorage(),
  skipHydration: true,
})

function sanitizeLastUsedModel(model: LastUsedModel | undefined): LastUsedModel | undefined {
  return sanitizeProviderSelection(model)
}

let initLastUsedModelStorePromise: Promise<LastUsedModelState> | undefined
export function initLastUsedModelStore(): Promise<LastUsedModelState> {
  if (!initLastUsedModelStorePromise) {
    initLastUsedModelStorePromise = new Promise<LastUsedModelState>((resolve) => {
      const unsubscribe = lastUsedModelStore.persist.onFinishHydration((state) => {
        unsubscribe()
        const chat = sanitizeLastUsedModel(state.chat)
        const picture = sanitizeLastUsedModel(state.picture)
        const task = sanitizeLastUsedModel(state.task)
        if (chat === state.chat && picture === state.picture && task === state.task) {
          resolve(state)
          return
        }
        lastUsedModelStore.setState({ chat, picture, task })
        resolve({ ...state, chat, picture, task })
      })
      void lastUsedModelStore.persist.rehydrate()
    })
  }
  return initLastUsedModelStorePromise
}

export function useLastUsedModelStore<T>(selector: (state: LastUsedModelStoreState) => T): T {
  return useSharedLastUsedModelStore(lastUsedModelStore, selector)
}
