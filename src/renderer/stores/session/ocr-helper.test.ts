import type { ModelInterface } from '@shared/models/types'
import type { Message } from '@shared/types'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const { getImageMock, getModelMock } = vi.hoisted(() => ({
  getImageMock: vi.fn(),
  getModelMock: vi.fn((settings: { provider: string; modelId: string }) => ({
    id: `${settings.provider}:${settings.modelId}`,
  })),
}))

vi.mock('@/adapters', () => ({
  createModelDependencies: vi.fn(async () => ({ storage: { getImage: getImageMock } })),
}))

vi.mock('@shared/models', () => ({ getModel: getModelMock }))

import type { Settings } from '@shared/types'
import { getOCRModel, ocrImagesInMessages } from './ocr-helper'

describe('getOCRModel', () => {
  const dependencies = {} as Parameters<typeof getOCRModel>[2]

  it('returns null for a legacy license unless the user configured an OCR model', () => {
    const settings = {
      licenseKey: 'legacy-license',
      providers: {},
    } as unknown as Settings

    expect(getOCRModel(settings, { uuid: 'install' }, dependencies)).toBeNull()
  })

  it('uses the user-configured BYOK OCR model', () => {
    const settings = {
      ocrModel: { provider: 'openai', model: 'gpt-4o-mini' },
      providers: { openai: { apiKey: 'user-key' } },
    } as unknown as Settings

    const result = getOCRModel(settings, { uuid: 'install' }, dependencies)

    expect(result).toMatchObject({ providerName: 'openai' })
  })
})

describe('ocrImagesInMessages', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getImageMock.mockResolvedValue('data:image/png;base64,aW1hZ2U=')
  })

  it('passes the owning session id to each OCR request', async () => {
    const chatMock = vi.fn().mockResolvedValue({ contentParts: [{ type: 'text', text: 'OCR result' }] })
    const model = { chat: chatMock } as unknown as ModelInterface
    const messages: Message[] = [
      { id: 'user-1', role: 'user', contentParts: [{ type: 'image', storageKey: 'image-1' }] },
    ]

    await ocrImagesInMessages(messages, model, 'session-1')

    expect(chatMock).toHaveBeenCalledWith(expect.any(Array), { sessionId: 'session-1' })
    expect(messages[0].contentParts[0]).toMatchObject({ type: 'image', ocrResult: 'OCR result' })
  })
})
