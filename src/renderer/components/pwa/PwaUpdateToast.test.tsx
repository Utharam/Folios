// @vitest-environment jsdom
import { render } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import PwaUpdateToast from './PwaUpdateToast'

// vi.mock factories are hoisted above top-level declarations, so the mocks must
// be created with vi.hoisted to be referenceable inside the factory.
const { updateServiceWorker, toast } = vi.hoisted(() => {
  // A full sonner surface: the production component calls toast.dismiss to clear
  // stale prompts, so the mock must expose it instead of only the callable toast.
  const dismiss = vi.fn()
  const toast = Object.assign(
    vi.fn((...args: unknown[]) => String(args.length)),
    { dismiss }
  )
  return { updateServiceWorker: vi.fn(), toast }
})

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [true],
    offlineReady: [false],
    updateServiceWorker,
  }),
}))
vi.mock('sonner', () => ({ toast }))

beforeEach(() => vi.clearAllMocks())

test('offers an update and applies it only after the user accepts', () => {
  render(<PwaUpdateToast />)
  expect(toast).toHaveBeenCalledWith(
    'A new version of Folios is available.',
    expect.objectContaining({ action: expect.objectContaining({ label: 'Reload' }) })
  )
  expect(updateServiceWorker).not.toHaveBeenCalled()
  const options = toast.mock.calls[0][1] as { action: { onClick: () => void } }
  options.action.onClick()
  expect(updateServiceWorker).toHaveBeenCalledWith(true)
})
