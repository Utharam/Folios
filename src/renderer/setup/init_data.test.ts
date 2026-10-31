import { describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  createSessionRows: vi.fn(),
  getAllTotal: vi.fn(),
  createMany: vi.fn(),
}))

vi.mock('@/adapters/CurrentSessionRepository', () => ({
  CurrentSessionRepository: class {
    createSessionRows = mocks.createSessionRows
  },
}))

vi.mock('@/packages/initial_data', () => ({
  defaultSessionsForCN: [{ id: 'demo-cn', name: 'Demo CN', messages: [], type: 'chat' }],
  defaultSessionsForEN: [{ id: 'demo-en', name: 'Demo EN', messages: [], type: 'chat' }],
}))

vi.mock('@/platform', () => ({
  default: {
    getLocale: vi.fn(() => Promise.resolve('en')),
  },
}))

vi.mock('@/stores/sessionHelpers', () => ({
  getMetaStorage: vi.fn(() => Promise.resolve({ getAllTotal: mocks.getAllTotal, createMany: mocks.createMany })),
  getSessionMeta: vi.fn(),
}))

import { initData } from './init_data'

describe('initData', () => {
  it('does not seed demo sessions on a Folios new install', async () => {
    await initData()

    expect(mocks.getAllTotal).not.toHaveBeenCalled()
    expect(mocks.createSessionRows).not.toHaveBeenCalled()
    expect(mocks.createMany).not.toHaveBeenCalled()
  })
})
