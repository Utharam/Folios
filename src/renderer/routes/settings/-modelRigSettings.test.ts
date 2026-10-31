import type { Settings } from '@shared/types'
import { ModelProviderEnum } from '@shared/types'
import { describe, expect, test } from 'vitest'
import {
  applyAllPresetsExtension,
  applyAllPresetsSettings,
  customParserTypes,
  effectiveParserType,
  getSlotModelRef,
  isSlotPresetOn,
  PARSER_CUSTOM_FALLBACK,
  SEARCH_CUSTOM_FALLBACK,
  settingsPatchForModelSlot,
} from './-modelRigSettings'
import { runSlotTest } from './-modelRigTest'

function settings(overrides: Partial<Settings> = {}): Settings {
  return {
    extension: {
      webSearch: {
        provider: 'tavily',
        tavilyApiKey: 'test-key',
      },
    },
    ...overrides,
  } as Settings
}

describe('model rig slot settings', () => {
  test('treats an unset chat model as a Chatbox preset', () => {
    expect(isSlotPresetOn('llm', settings())).toBe(true)
  })

  test('treats a Chatbox AI chat model as a Chatbox preset', () => {
    expect(
      isSlotPresetOn(
        'llm',
        settings({ defaultChatModel: { provider: ModelProviderEnum.ChatboxAI, model: 'chatboxai-4' } })
      )
    ).toBe(true)
  })

  test('treats a third-party chat model as a custom part', () => {
    expect(isSlotPresetOn('llm', settings({ defaultChatModel: { provider: 'openai', model: 'gpt-4.1' } }))).toBe(false)
  })

  test('fast model preset follows the title model', () => {
    expect(isSlotPresetOn('fast', settings())).toBe(true)
    expect(
      isSlotPresetOn(
        'fast',
        settings({
          threadNamingModel: { provider: 'openai', model: 'gpt-4.1-mini' },
          searchTermConstructionModel: { provider: 'openai', model: 'gpt-4.1-mini' },
        })
      )
    ).toBe(false)
  })

  test('writes the fast model into the title model setting', () => {
    expect(settingsPatchForModelSlot('fast', { provider: 'openai', model: 'gpt-4.1-mini' })).toEqual({
      threadNamingModel: { provider: 'openai', model: 'gpt-4.1-mini' },
    })
  })

  test('reads the fast model from the title model setting', () => {
    expect(
      getSlotModelRef(
        'fast',
        settings({
          threadNamingModel: { provider: 'openai', model: 'naming' },
          searchTermConstructionModel: { provider: 'deepseek', model: 'search' },
        })
      )
    ).toEqual({ provider: 'openai', model: 'naming' })
  })

  test('ignores a saved search model when the fast model is automatic', () => {
    const saved = settings({ searchTermConstructionModel: { provider: 'openai', model: 'search' } })
    expect(isSlotPresetOn('fast', saved)).toBe(true)
    expect(getSlotModelRef('fast', saved)).toBeUndefined()
  })

  test('parser and search have no Chatbox presets', () => {
    expect(isSlotPresetOn('parser', settings())).toBe(false)
    expect(
      isSlotPresetOn(
        'parser',
        settings({ extension: { webSearch: { provider: 'tavily' }, documentParser: { type: 'chatbox-ai' } } })
      )
    ).toBe(false)
    expect(
      isSlotPresetOn(
        'parser',
        settings({ extension: { webSearch: { provider: 'tavily' }, documentParser: { type: 'local' } } })
      )
    ).toBe(false)
    expect(isSlotPresetOn('search', settings())).toBe(false)
    expect(isSlotPresetOn('search', settings({ extension: { webSearch: { provider: 'tavily' } } }))).toBe(false)
  })

  test('unset parser type follows the local platform default', () => {
    expect(effectiveParserType(settings(), 'local')).toBe('local')
    expect(customParserTypes({ isDesktopLike: false })).toEqual(['local'])
    expect(customParserTypes({ isDesktopLike: true })).toEqual(['local', 'mineru'])
  })

  test('image preset only follows a missing picture model', () => {
    expect(isSlotPresetOn('image', settings())).toBe(true)
    expect(isSlotPresetOn('image', settings(), { provider: ModelProviderEnum.ChatboxAI, modelId: 'flux' })).toBe(false)
    expect(isSlotPresetOn('image', settings(), { provider: 'openai', modelId: 'gpt-image-1' })).toBe(false)
  })

  test('applying Chatbox presets clears custom models and restores local parsing only', () => {
    const current = settings({
      defaultChatModel: { provider: 'openai', model: 'gpt-4.1' },
      extension: {
        webSearch: { provider: 'tavily', tavilyApiKey: 'secret' },
        documentParser: { type: 'mineru' },
      },
    })
    expect(applyAllPresetsSettings()).toEqual({
      defaultChatModel: undefined,
      threadNamingModel: undefined,
      searchTermConstructionModel: undefined,
      ocrModel: undefined,
      defaultEmbeddingModel: undefined,
      defaultRerankModel: undefined,
    })
    // Search has no app-provided preset; presets reset the provider to the BYOK
    // Tavily default instead.
    expect(applyAllPresetsExtension(current).webSearch.provider).toBe('tavily')
    expect(applyAllPresetsExtension(current).documentParser?.type).toBe('local')
    expect(applyAllPresetsExtension(current).webSearch.tavilyApiKey).toBe('secret')
  })

  test('coming-soon slots stay off the Chatbox preset', () => {
    expect(isSlotPresetOn('asr', settings())).toBe(false)
    expect(isSlotPresetOn('tts', settings())).toBe(false)
  })

  test('custom fallbacks use the local parser and BYOK search defaults', () => {
    expect(PARSER_CUSTOM_FALLBACK).toBe('local')
    expect(SEARCH_CUSTOM_FALLBACK).toBe('tavily')
  })
})

describe('model rig slot tests', () => {
  test('future slots fail immediately with a coming-soon hint', async () => {
    const result = await runSlotTest('asr', {
      settings: settings(),
      configuredProviderIds: new Set(),
      hasLicense: true,
      isDesktopLike: true,
      pingChat: async () => undefined,
      testMineru: async () => true,
      searchWeb: async () => undefined,
    })
    expect(result.status).toBe('fail')
    expect(result.error).toMatch(/not available/i)
  })

  test('fast helper auto mode passes without a network ping', async () => {
    const result = await runSlotTest('fast', {
      settings: settings(),
      configuredProviderIds: new Set(),
      hasLicense: false,
      isDesktopLike: true,
      pingChat: () => Promise.reject(new Error('should not ping')),
      testMineru: async () => true,
      searchWeb: async () => undefined,
    })
    expect(result).toEqual({ status: 'ok', latencyMs: 0 })
  })

  test('automatic chat selection checks configuration without testing an unrelated model', async () => {
    const result = await runSlotTest('llm', {
      settings: settings(),
      configuredProviderIds: new Set(),
      hasLicense: true,
      isDesktopLike: true,
      pingChat: () => Promise.reject(new Error('should not ping')),
      testMineru: async () => true,
      searchWeb: async () => undefined,
    })
    expect(result).toEqual({ status: 'ok', latencyMs: 0 })
  })

  test('chat slot pings the selected model', async () => {
    const pinged: string[] = []
    const result = await runSlotTest('llm', {
      settings: settings({ defaultChatModel: { provider: 'openai', model: 'gpt-4.1' } }),
      configuredProviderIds: new Set(),
      hasLicense: false,
      isDesktopLike: true,
      pingChat: (provider, model) => {
        pinged.push(`${provider}/${model}`)
        return Promise.resolve()
      },
      testMineru: async () => true,
      searchWeb: async () => undefined,
    })
    expect(result.status).toBe('ok')
    expect(pinged).toEqual(['openai/gpt-4.1'])
  })

  test('web search slot tests the configured provider without a license', async () => {
    const result = await runSlotTest('search', {
      settings: settings({ extension: { webSearch: { provider: 'tavily', tavilyApiKey: 'test-key' } } }),
      configuredProviderIds: new Set(['openai']),
      hasLicense: false,
      isDesktopLike: true,
      pingChat: async () => undefined,
      testMineru: async () => true,
      searchWeb: async () => undefined,
    })
    expect(result).toEqual({ status: 'ok', latencyMs: 0 })
  })

  test('web search slot reports a missing Serper key', async () => {
    const result = await runSlotTest('search', {
      settings: settings({ extension: { webSearch: { provider: 'serper' } } }),
      configuredProviderIds: new Set(),
      hasLicense: false,
      isDesktopLike: true,
      pingChat: async () => undefined,
      testMineru: async () => true,
      searchWeb: async () => {
        throw new Error('search should not run without a key')
      },
    })
    expect(result.status).toBe('fail')
    expect(result.error).toMatch(/Serper API key/i)
  })

  test('web search slot reports a missing SearXNG URL', async () => {
    const result = await runSlotTest('search', {
      settings: settings({ extension: { webSearch: { provider: 'searxng' } } }),
      configuredProviderIds: new Set(),
      hasLicense: false,
      isDesktopLike: true,
      pingChat: async () => undefined,
      testMineru: async () => true,
      searchWeb: () => Promise.reject(new Error('search should not run without a URL')),
    })
    expect(result.status).toBe('fail')
    expect(result.error).toMatch(/SearXNG URL/i)
  })

  test('local document parser passes without a network call', async () => {
    const result = await runSlotTest('parser', {
      settings: settings({
        extension: { webSearch: { provider: 'tavily' }, documentParser: { type: 'local' } },
      }),
      configuredProviderIds: new Set(),
      hasLicense: false,
      isDesktopLike: true,
      pingChat: () => Promise.reject(new Error('should not ping')),
      testMineru: async () => true,
      searchWeb: async () => undefined,
    })
    expect(result).toEqual({ status: 'ok', latencyMs: 0 })
  })
})

describe('model configuration availability', () => {
  test.each(['embedding', 'rerank', 'image'] as const)(
    '%s requires a configured provider despite saved models',
    async (slotId) => {
      const ref = { provider: 'openai', model: 'saved-model' }
      const deps = {
        settings: settings({
          providers: { openai: { apiKey: '', models: [{ modelId: 'saved-model' }] } },
          defaultEmbeddingModel: ref,
          defaultRerankModel: ref,
        }),
        picture: { provider: 'openai', modelId: 'saved-model' },
        configuredProviderIds: new Set<string>(),
        hasLicense: false,
        isDesktopLike: true,
        pingChat: async () => undefined,
        testMineru: async () => true,
        searchWeb: async () => undefined,
      }
      expect((await runSlotTest(slotId, deps)).status).toBe('fail')
      deps.configuredProviderIds.add('openai')
      expect((await runSlotTest(slotId, deps)).status).toBe('ok')
    }
  )
})

describe('helper model connections', () => {
  test.each([
    [undefined, { provider: 'openai', model: 'search' }, []],
    [{ provider: 'openai', model: 'titles' }, { provider: 'openai', model: 'search' }, ['titles']],
    [{ provider: 'openai', model: 'same' }, { provider: 'openai', model: 'same' }, ['same']],
  ])('tests only the selected fast model', async (threadNamingModel, searchTermConstructionModel, expected) => {
    const pinged: string[] = []
    await runSlotTest('fast', {
      settings: settings({ threadNamingModel, searchTermConstructionModel }),
      configuredProviderIds: new Set(['openai']),
      hasLicense: false,
      isDesktopLike: true,
      pingChat: async (_provider, model) => {
        pinged.push(model)
      },
      testMineru: async () => true,
      searchWeb: async () => undefined,
    })
    expect(pinged).toEqual(expected)
  })
})
