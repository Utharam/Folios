import { ModelProviderEnum } from '@shared/types'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { GenericProviderRows } from './GenericProviderRows'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'en' } }),
}))
vi.mock('./ModelRow', () => ({
  ModelRow: ({ detail }: { detail: { name: string } }) => <button>{detail.name}</button>,
}))
vi.mock('./ProviderRowHeader', () => ({
  ProviderRowHeader: ({ provider }: { provider: { name: string } }) => <header>{provider.name}</header>,
}))

const chatboxProvider = { id: ModelProviderEnum.ChatboxAI, name: 'Chatbox AI' }
const openaiProvider = { id: ModelProviderEnum.OpenAI, name: 'OpenAI' }
const model = { modelId: 'cached-chat', nickname: 'Cached Chat' }
const noop = () => undefined

function renderRows(favoriteOnly: boolean, withByok = false) {
  return renderToStaticMarkup(
    <GenericProviderRows
      favoriteOnly={favoriteOnly}
      genericProviders={[
        { ...chatboxProvider, isCustom: false, models: [model] },
        ...(withByok ? [{ ...openaiProvider, isCustom: false, models: [{ modelId: 'byok-chat' }] }] : []),
      ]}
      favoritedModels={[
        { provider: chatboxProvider, model },
        { provider: openaiProvider, model: { modelId: 'byok-chat' } },
      ]}
      collapsedProviders={{}}
      search=""
      isMobile={false}
      isFavorited={() => true}
      onToggleProvider={noop}
      onSelect={noop}
      onToggleFavorite={noop}
      onShowMobileDetail={noop}
      onDesktopDetailOpen={noop}
      onDesktopDetailClose={noop}
      onDisabledSelect={noop}
    />
  )
}

describe('GenericProviderRows', () => {
  it.each([false, true])('never renders a Chatbox AI row, favoriteOnly=%s', (favoriteOnly) => {
    const html = renderRows(favoriteOnly)
    expect(html).not.toContain('Cached Chat')
    expect(html).not.toContain('Chatbox AI')
  })

  it('renders the remaining BYOK provider when Chatbox AI is also passed', () => {
    const html = renderRows(false, true)
    expect(html).toContain('byok-chat')
    expect(html).not.toContain('Chatbox AI')
  })
})
