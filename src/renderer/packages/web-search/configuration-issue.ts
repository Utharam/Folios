import type { WebSearchProviderValue } from './constants'

type WebSearchConfiguration = {
  provider: WebSearchProviderValue
  tavilyApiKey?: string
  serperApiKey?: string
  searxngBaseUrl?: string
}

export type WebSearchConfigurationIssue = 'tavily-api-key' | 'serper-api-key' | 'searxng-instance'

export function getWebSearchConfigurationIssue(
  configuration: WebSearchConfiguration
): WebSearchConfigurationIssue | null {
  switch (configuration.provider) {
    case 'tavily':
      return configuration.tavilyApiKey?.trim() ? null : 'tavily-api-key'
    case 'serper':
      return configuration.serperApiKey?.trim() ? null : 'serper-api-key'
    case 'searxng':
      return configuration.searxngBaseUrl?.trim() ? null : 'searxng-instance'
  }
}
