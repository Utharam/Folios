// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('./web_logger', () => ({
  default: { init: vi.fn(() => Promise.resolve()), log: vi.fn(), exportLogs: vi.fn(), clearLogs: vi.fn() },
}))
vi.mock('./storages', () => ({ IndexedDBStorage: class {} }))
vi.mock('./web_exporter', () => ({ default: class {} }))
vi.mock('./web_platform_utils', () => ({ parseFileLocallyInBrowser: vi.fn() }))
vi.mock('../packages/navigator', () => ({ getBrowser: () => 'test-browser', getOS: () => 'test-os' }))
vi.mock('@/i18n/parser', () => ({ parseLocale: vi.fn((locale: string) => locale) }))
vi.mock('@/storage/ImageGenerationStorage', () => ({ IndexedDBImageGenerationStorage: class {} }))
vi.mock('@/storage/SessionMetaStorage', () => ({ IndexedDBSessionMetaStorage: class {} }))
vi.mock('@/storage/SessionRowStorage', () => ({ IndexedDBSessionRowStore: class {} }))
vi.mock('localforage', () => ({ default: { createInstance: vi.fn(() => ({})), getItem: vi.fn(), setItem: vi.fn() } }))

import WebPlatform from './web_platform'

function platformWithoutConstructor(): WebPlatform {
  // trackingEvent is state-free; avoid constructing the IndexedDB/logger host.
  return Object.create(WebPlatform.prototype) as WebPlatform
}

describe('web tracking without the GTM script', () => {
  beforeEach(() => {
    delete (window as Window & { gtag?: unknown }).gtag
  })

  it('does not throw from a room-save tracking event when gtag is missing', () => {
    const platform = platformWithoutConstructor()

    expect(() => platform.trackingEvent('create_copilot', { event_category: 'user' })).not.toThrow()
  })

  it('does not initialize tracking when gtag is missing', async () => {
    const platform = platformWithoutConstructor()

    await expect(platform.initTracking()).resolves.toBeUndefined()
  })

  it('still forwards events when gtag exists', () => {
    const gtag = vi.fn()
    ;(window as Window & { gtag?: unknown }).gtag = gtag
    const platform = platformWithoutConstructor()

    platform.trackingEvent('create_copilot', { event_category: 'user' })

    expect(gtag).toHaveBeenCalledWith('event', 'create_copilot', { event_category: 'user' })
  })
})
