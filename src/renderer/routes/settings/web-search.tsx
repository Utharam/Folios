import { Flex, Text } from '@mantine/core'
import type { Settings } from '@shared/types'
import { IconCheck, IconX } from '@tabler/icons-react'
import { createFileRoute } from '@tanstack/react-router'
import { ofetch } from 'ofetch'
import { useTranslation } from 'react-i18next'
import { AdaptiveSelect } from '@/components/AdaptiveSelect'
import { CheckedFieldRow } from '@/components/settings/CheckedFieldRow'
import { SettingRow, SettingsPage, SettingsSection } from '@/components/settings/SettingsLayout'
import { PROVIDERS_WITH_PARSE_LINK } from '@/packages/web-search'
import { WEB_SEARCH_PROVIDERS, type WebSearchProviderValue } from '@/packages/web-search/constants'
import { SearxngSearch } from '@/packages/web-search/searxng'
import { useSettingsStore } from '@/stores/settingsStore'

export const Route = createFileRoute('/settings/web-search')({
  component: RouteComponent,
})

type WebSearchSettings = Settings['extension']['webSearch']

async function checkTavily(apiKey: string) {
  await ofetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: { query: 'Folios', search_depth: 'basic', include_domains: [], exclude_domains: [] },
  })
}

async function checkSerper(apiKey: string) {
  await ofetch('https://google.serper.dev/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-API-KEY': apiKey },
    body: { q: 'Folios' },
  })
}

function ProvidedTools({ provider }: { provider: WebSearchProviderValue }) {
  const { t } = useTranslation()
  const tools = [
    { label: t('Web Search'), supported: true },
    { label: t('Read Webpage'), supported: PROVIDERS_WITH_PARSE_LINK.has(provider) },
  ]
  return (
    <Flex gap="sm" wrap="wrap" align="center" mt={2}>
      <Text fz={12} lh="18px" c="chatbox-tertiary">
        {t('Provided tools')}
      </Text>
      {tools.map(({ label, supported }) => (
        <Flex key={label} align="center" gap={4}>
          {supported ? (
            <IconCheck size={14} className="text-chatbox-tint-success" />
          ) : (
            <IconX size={14} className="text-chatbox-tint-tertiary" />
          )}
          <Text fz={12} lh="18px" c={supported ? 'chatbox-secondary' : 'chatbox-tertiary'}>
            {label}
          </Text>
        </Flex>
      ))}
    </Flex>
  )
}

export function RouteComponent() {
  const { t } = useTranslation()
  const setSettings = useSettingsStore((state) => state.setSettings)
  const extension = useSettingsStore((state) => state.extension)
  const webSearch = extension.webSearch
  const provider = webSearch.provider

  const updateWebSearch = (patch: Partial<WebSearchSettings>) =>
    setSettings({ extension: { ...extension, webSearch: { ...webSearch, ...patch } } })

  return (
    <SettingsPage
      title={t('Web Search')}
      description={t(
        'Search is off until you add your own provider key or SearXNG URL. Folios does not provide search.'
      )}
    >
      <SettingsSection title={t('Search Provider')}>
        <SettingRow
          id="search-provider"
          label={t('Search Provider')}
          status={<ProvidedTools provider={provider} />}
          controlLayout="block"
          control={(fieldId) => (
            <AdaptiveSelect
              id={fieldId}
              comboboxProps={{ withinPortal: true, withArrow: true }}
              aria-label={t('Search Provider') ?? undefined}
              data={WEB_SEARCH_PROVIDERS.map((p) => ({ value: p.value, label: p.label }))}
              value={provider}
              onChange={(value) => value && updateWebSearch({ provider: value as WebSearchProviderValue })}
            />
          )}
        />
        {provider === 'searxng' && (
          <CheckedFieldRow
            key="searxng"
            id="searxng-url"
            label={t('SearXNG Instance URL')}
            description={t('The SearXNG instance must enable JSON output format in search settings.')}
            value={webSearch.searxngBaseUrl}
            onChange={(searxngBaseUrl) => updateWebSearch({ searxngBaseUrl })}
            placeholder="https://searx.example.com"
            check={async (url) => {
              await new SearxngSearch(url).search('Folios')
            }}
            failureMessage={t('Connection failed!')}
          />
        )}
        {provider === 'tavily' && (
          <CheckedFieldRow
            key="tavily"
            id="tavily-api-key"
            label={t('Tavily API Key')}
            secret
            value={webSearch.tavilyApiKey}
            onChange={(tavilyApiKey) => updateWebSearch({ tavilyApiKey })}
            check={checkTavily}
            failureMessage={t('API key invalid!')}
            getKeyUrl="https://app.tavily.com"
          />
        )}
        {provider === 'serper' && (
          <CheckedFieldRow
            key="serper"
            id="serper-api-key"
            label={t('Serper API Key')}
            secret
            value={webSearch.serperApiKey}
            onChange={(serperApiKey) => updateWebSearch({ serperApiKey })}
            check={checkSerper}
            failureMessage={t('API key invalid!')}
            getKeyUrl="https://serper.dev"
          />
        )}
      </SettingsSection>
    </SettingsPage>
  )
}
