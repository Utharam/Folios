// @vitest-environment jsdom

import { render } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'

vi.mock('@tanstack/react-router', () => ({
  Navigate: ({ to, replace }: { to: string; replace?: boolean }) => (
    <div data-testid="navigate" data-to={to} data-replace={String(replace)} />
  ),
}))

import { ChatboxAIProviderSettingsRedirect, ChatboxAISettingsRedirect } from './-legacy-redirects'

describe('legacy Chatbox AI settings redirects', () => {
  test('redirects /settings/chatbox-ai to General settings', () => {
    const { getByTestId } = render(<ChatboxAISettingsRedirect />)
    const target = getByTestId('navigate')
    expect(target.getAttribute('data-to')).toBe('/settings/general')
    expect(target.getAttribute('data-replace')).toBe('true')
  })

  test('redirects /settings/provider/chatbox-ai to the provider list', () => {
    const { getByTestId } = render(<ChatboxAIProviderSettingsRedirect />)
    const target = getByTestId('navigate')
    expect(target.getAttribute('data-to')).toBe('/settings/provider')
    expect(target.getAttribute('data-replace')).toBe('true')
  })
})
