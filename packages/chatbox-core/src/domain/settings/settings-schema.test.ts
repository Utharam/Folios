import { describe, expect, it } from 'vitest'
import { sanitizeSessionSettings } from './selectable-provider'
import { createDefaultSettings } from './settings-defaults'
import {
  DocumentParserConfigSchema,
  ProviderSettingsSchema,
  SessionSettingsSchema,
  SettingsSchema,
} from './settings-schema'

describe('provider model groups', () => {
  it('accepts saved settings without groups and retains groups when present', () => {
    const provider = { models: [{ modelId: 'model' }], excludedModels: ['hidden'] }
    expect(ProviderSettingsSchema.parse(provider)).toEqual(provider)

    const grouped = { ...provider, modelGroups: [{ id: 'basic', modelIds: ['model'] }] }
    expect(ProviderSettingsSchema.parse(JSON.parse(JSON.stringify(grouped)))).toEqual(grouped)
  })

  it('drops malformed groups without discarding the configured models', () => {
    const parsed = ProviderSettingsSchema.parse({
      models: [{ modelId: 'model' }],
      modelGroups: [{ id: 'basic', modelIds: null }],
      excludedModels: ['hidden'],
    })

    expect(parsed).toEqual({ models: [{ modelId: 'model' }], modelGroups: undefined, excludedModels: ['hidden'] })
  })
})

describe('web search provider schema', () => {
  function parseWebSearch(webSearch: Record<string, unknown>) {
    const defaults = createDefaultSettings()
    return SettingsSchema.parse({
      ...defaults,
      extension: { ...defaults.extension, webSearch },
    }).extension.webSearch
  }

  it('defaults to the BYOK Tavily provider', () => {
    expect(createDefaultSettings().extension.webSearch).toEqual({
      provider: 'tavily',
      tavilyApiKey: '',
      serperApiKey: '',
      searxngBaseUrl: '',
    })
  })

  it.each(['tavily', 'serper', 'searxng'] as const)('accepts the supported %s provider', (provider) => {
    expect(parseWebSearch({ provider }).provider).toBe(provider)
  })

  it.each(['build-in', 'bing', 'bocha', 'querit', 'unknown'])(
    'falls back to Tavily for the removed %s provider',
    (provider) => {
      expect(parseWebSearch({ provider }).provider).toBe('tavily')
    }
  )

  it('keeps the Serper key and drops the removed provider fields', () => {
    const parsed = parseWebSearch({
      provider: 'serper',
      serperApiKey: 'serper-key',
      bochaApiKey: 'bocha-key',
      queritApiKey: 'querit-key',
      queritMaxResults: 5,
      queritTimeRange: 'd1',
    })

    expect(parsed).toMatchObject({ provider: 'serper', serperApiKey: 'serper-key' })
    expect(parsed).not.toHaveProperty('bochaApiKey')
    expect(parsed).not.toHaveProperty('queritApiKey')
    expect(parsed).not.toHaveProperty('queritMaxResults')
    expect(parsed).not.toHaveProperty('queritTimeRange')
  })
})

describe('removed Chatbox AI persisted defaults', () => {
  it('drops persisted Chatbox AI default model selections', () => {
    const parsed = SettingsSchema.parse({
      ...createDefaultSettings(),
      defaultChatModel: { provider: 'chatbox-ai', model: 'chatboxai-4' },
      threadNamingModel: { provider: 'chatbox-ai', model: 'chatboxai-3.5' },
      ocrModel: { provider: 'chatbox-ai', model: 'chatbox-ocr-1' },
      defaultEmbeddingModel: { provider: 'chatbox-ai', model: 'text-embedding-3-small' },
    })

    expect(parsed.defaultChatModel).toBeUndefined()
    expect(parsed.threadNamingModel).toBeUndefined()
    expect(parsed.ocrModel).toBeUndefined()
    expect(parsed.defaultEmbeddingModel).toBeUndefined()
  })

  it('keeps BYOK default model selections', () => {
    const parsed = SettingsSchema.parse({
      ...createDefaultSettings(),
      defaultChatModel: { provider: 'openai', model: 'gpt-5.4' },
    })

    expect(parsed.defaultChatModel).toEqual({ provider: 'openai', model: 'gpt-5.4' })
  })

  it('clears a legacy Chatbox AI session provider and its model id at read time', () => {
    const parsed = sanitizeSessionSettings(
      SessionSettingsSchema.parse({ provider: 'chatbox-ai', modelId: 'chatboxai-4' })
    )

    expect(parsed.provider).toBeUndefined()
    expect(parsed.modelId).toBeUndefined()
  })

  it('normalizes a legacy Chatbox AI document parser to local', () => {
    expect(DocumentParserConfigSchema.parse({ type: 'chatbox-ai' })).toEqual({ type: 'local' })
  })
})
