import { buildImageModelGroups, type ImageModelGroup } from '@chatbox/core/application/image-generation'
import { ModelProviderEnum, type ProviderSettings } from '@shared/types'
import { useQuery } from '@tanstack/react-query'
import { useMemo } from 'react'
import { type ImageModelOption, providerImageModelsQueryOptions } from '@/packages/image-model-catalog'
import platform from '@/platform'
import { useLanguage, useSettingsStore } from '@/stores/settingsStore'
import { useProviders } from './useProviders'

export type { ImageModelGroup } from '@chatbox/core/application/image-generation'

export function useProviderImageModels(
  provider: ModelProviderEnum,
  enabled: boolean,
  providerSettings?: ProviderSettings
): ImageModelOption[] {
  const language = useLanguage()
  const { data } = useQuery({
    ...providerImageModelsQueryOptions(provider, {
      apiKey: provider === ModelProviderEnum.OpenRouter ? providerSettings?.apiKey : undefined,
      language,
    }),
    enabled,
  })

  return data || []
}

export function useImageModelGroups(): ImageModelGroup[] {
  const { providers } = useProviders()
  const providerSettingsMap = useSettingsStore((state) => state.providers)

  // Only OpenRouter exposes a browser-callable image catalog. Other providers
  // use manually configured image models; no Chatbox manifest is consulted.
  const openRouterProvider = providers.find((p) => p.id === ModelProviderEnum.OpenRouter)
  const openRouterImageModels = useProviderImageModels(
    ModelProviderEnum.OpenRouter,
    !!openRouterProvider,
    providerSettingsMap?.[ModelProviderEnum.OpenRouter]
  )

  return useMemo(
    () =>
      buildImageModelGroups({
        providers,
        settings: { providers: providerSettingsMap },
        platform: platform.type,
        remoteModels: {
          [ModelProviderEnum.OpenRouter]: openRouterImageModels,
        },
      }),
    [providers, providerSettingsMap, openRouterImageModels]
  )
}
