import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  bootstrap: vi.fn(),
  initSettingsStore: vi.fn(),
  getBuiltinServerConfig: vi.fn(),
}))

vi.mock('@/packages/mcp/builtin', () => ({ getBuiltinServerConfig: mocks.getBuiltinServerConfig }))
vi.mock('@/packages/mcp/controller', () => ({
  mcpController: { bootstrap: mocks.bootstrap, servers: new Map() },
}))
vi.mock('@/platform', () => ({ default: { type: 'web' } }))
vi.mock('@/stores/settingsStore', () => ({ initSettingsStore: mocks.initSettingsStore }))
vi.mock('@/variables', () => ({ NODE_ENV: 'test' }))

const customServer = {
  id: 'custom-server',
  name: 'Custom server',
  url: 'https://example.com/mcp',
  enabled: true,
}

describe('MCP bootstrap', () => {
  beforeEach(() => {
    vi.resetModules()
    mocks.bootstrap.mockReset()
    mocks.initSettingsStore.mockReset()
    mocks.getBuiltinServerConfig.mockReset()
  })

  it('starts only user-defined MCP servers, never Chatbox built-ins', async () => {
    mocks.initSettingsStore.mockResolvedValue({
      mcp: {
        enabledBuiltinServers: ['fetch', 'arxiv'],
        servers: [customServer],
      },
      licenseKey: 'legacy-license',
    })

    await import('./mcp_bootstrap')

    await vi.waitFor(() => expect(mocks.bootstrap).toHaveBeenCalledTimes(1))
    expect(mocks.bootstrap).toHaveBeenCalledWith([customServer])
    expect(mocks.getBuiltinServerConfig).not.toHaveBeenCalled()
  })
})
