// @vitest-environment jsdom

import { render } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'

const { navigateMock, screenState } = vi.hoisted(() => ({
  navigateMock: vi.fn(),
  screenState: { isSmallScreen: false },
}))

vi.mock('@tanstack/react-router', () => ({
  createFileRoute: () => (config: unknown) => config,
  useNavigate: () => navigateMock,
}))
vi.mock('@tanstack/zod-adapter', () => ({
  zodValidator: (schema: unknown) => schema,
}))
vi.mock('@/hooks/useScreenChange', () => ({
  useIsSmallScreen: () => screenState.isSmallScreen,
}))

import { RouteComponent } from './index'

beforeEach(() => {
  navigateMock.mockReset()
  screenState.isSmallScreen = false
})

test('redirects the settings index to General on desktop', () => {
  render(<RouteComponent />)
  expect(navigateMock).toHaveBeenCalledWith({ to: '/settings/general', replace: true })
})

test('keeps the settings navigation list on small screens', () => {
  screenState.isSmallScreen = true
  render(<RouteComponent />)
  expect(navigateMock).not.toHaveBeenCalled()
})
