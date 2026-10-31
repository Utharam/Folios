// @vitest-environment jsdom

import { MantineProvider } from '@mantine/core'
import type { CustomRule } from '@shared/types'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
  addOrUpdateRule: vi.fn(),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: Record<string, unknown>) => {
      if (!options) return key
      let text = key
      for (const [name, value] of Object.entries(options)) text = text.replaceAll(`{{${name}}}`, String(value))
      return text
    },
  }),
}))
vi.mock('@/hooks/useScreenChange', () => ({ useIsSmallScreen: () => false }))
vi.mock('@/components/common/AdaptiveModal', () => {
  const AdaptiveModal = ({ children, opened, title }: { children: ReactNode; opened: boolean; title?: string }) =>
    opened ? (
      <div role="dialog">
        {title}
        {children}
      </div>
    ) : null
  return { AdaptiveModal }
})
vi.mock('@/stores/rulesStore', () => ({ addOrUpdateRule: mocks.addOrUpdateRule }))

import { RuleEditorModal } from './RuleEditorModal'

const savedRule: CustomRule = {
  id: 'rule-1',
  name: 'Socratic critic',
  content: 'Ask a question first.',
  createdAt: 100,
  updatedAt: 200,
}

beforeEach(() => {
  mocks.addOrUpdateRule.mockReset()
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(() => false),
    })),
  })
})

afterEach(() => {
  cleanup()
})

function nameField() {
  return screen.getByRole('textbox', { name: 'Rule name' }) as HTMLInputElement
}

function contentField() {
  return screen.getByRole('textbox', { name: 'Rule content' }) as HTMLTextAreaElement
}

function saveButton() {
  return screen.getByRole('button', { name: 'save' })
}

function renderEditor(props?: Partial<Parameters<typeof RuleEditorModal>[0]>) {
  const handleClose = vi.fn()
  const handleSaved = vi.fn()
  render(
    <MantineProvider>
      <RuleEditorModal opened onClose={handleClose} onSaved={handleSaved} {...props} />
    </MantineProvider>
  )
  return { handleClose, handleSaved }
}

test('empty name or content shows validation errors and saves nothing', async () => {
  const { handleClose, handleSaved } = renderEditor()

  await act(async () => {
    fireEvent.click(saveButton())
  })

  expect(await screen.getAllByText('cannot be empty')).toHaveLength(2)
  expect(mocks.addOrUpdateRule).not.toHaveBeenCalled()
  expect(handleSaved).not.toHaveBeenCalled()
  expect(handleClose).not.toHaveBeenCalled()
})

test('a valid save passes trimmed values to the store and reports the saved rule', async () => {
  mocks.addOrUpdateRule.mockResolvedValue(savedRule)
  const { handleClose, handleSaved } = renderEditor()

  fireEvent.change(nameField(), { target: { value: '  Socratic critic  ' } })
  fireEvent.change(contentField(), { target: { value: '  Ask a question first.  ' } })
  await act(async () => {
    fireEvent.click(saveButton())
  })

  expect(mocks.addOrUpdateRule).toHaveBeenCalledTimes(1)
  expect(mocks.addOrUpdateRule).toHaveBeenCalledWith({
    id: undefined,
    name: 'Socratic critic',
    content: 'Ask a question first.',
  })
  expect(handleSaved).toHaveBeenCalledWith(savedRule)
  expect(handleClose).toHaveBeenCalled()
})

test('content beyond the character limit is rejected without saving', async () => {
  const { handleClose, handleSaved } = renderEditor()

  fireEvent.change(nameField(), { target: { value: 'Long rule' } })
  fireEvent.change(contentField(), { target: { value: 'x'.repeat(40_001) } })
  await act(async () => {
    fireEvent.click(saveButton())
  })

  expect(screen.getByText('Rule content cannot exceed 40000 characters')).toBeTruthy()
  expect(mocks.addOrUpdateRule).not.toHaveBeenCalled()
  expect(handleSaved).not.toHaveBeenCalled()
  expect(handleClose).not.toHaveBeenCalled()
})

test('editing pre-fills the rule and keeps its id on save', async () => {
  const existing: CustomRule = {
    id: 'rule-9',
    name: 'Draft rule',
    content: 'Draft content.',
    createdAt: 5,
    updatedAt: 6,
  }
  mocks.addOrUpdateRule.mockResolvedValue({ ...existing, name: 'Renamed rule', updatedAt: 7 })
  const { handleClose, handleSaved } = renderEditor({ rule: existing })

  expect(nameField().value).toBe('Draft rule')
  expect(contentField().value).toBe('Draft content.')

  fireEvent.change(nameField(), { target: { value: '  Renamed rule  ' } })
  await act(async () => {
    fireEvent.click(saveButton())
  })

  expect(mocks.addOrUpdateRule).toHaveBeenCalledWith({ id: 'rule-9', name: 'Renamed rule', content: 'Draft content.' })
  expect(handleSaved).toHaveBeenCalledWith(expect.objectContaining({ id: 'rule-9', createdAt: 5 }))
  expect(handleClose).toHaveBeenCalled()
})

test('cancel closes without saving', async () => {
  const { handleClose, handleSaved } = renderEditor()

  fireEvent.click(screen.getByRole('button', { name: 'cancel' }))

  expect(handleClose).toHaveBeenCalled()
  expect(mocks.addOrUpdateRule).not.toHaveBeenCalled()
  expect(handleSaved).not.toHaveBeenCalled()
})

test('a closed modal renders nothing', () => {
  renderEditor({ opened: false })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(screen.queryByRole('textbox')).toBeNull()
})
