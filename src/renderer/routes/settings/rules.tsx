import type { CustomRule } from '@shared/types'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { useAtomValue } from 'jotai'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { RuleEditorModal } from '@/components/rules/RuleEditorModal'
import { RuleList } from '@/components/rules/RuleList'
import { SettingsPage } from '@/components/settings/SettingsLayout'
import { useMyCopilots } from '@/hooks/useCopilots'
import { readRules, rulesAtom } from '@/stores/rulesStore'

const searchSchema = z.object({
  /** Deep link: open the create editor once, then clear the flag. */
  new: z.string().optional(),
})

export const Route = createFileRoute('/settings/rules')({
  component: RouteComponent,
  validateSearch: zodValidator(searchSchema),
})

export function RouteComponent() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const search = Route.useSearch()
  const { copilots: rooms } = useMyCopilots()
  // Subscribing also hydrates the persisted list; readRules seeds the built-in rule.
  const rules = useAtomValue(rulesAtom)
  useEffect(() => {
    void readRules()
  }, [])

  const [editingRule, setEditingRule] = useState<CustomRule | undefined>(undefined)
  const [editorOpened, setEditorOpened] = useState(false)

  const openEditor = (rule?: CustomRule) => {
    setEditingRule(rule)
    setEditorOpened(true)
  }

  // `?new=1` opens the create editor once, then clears the flag.
  useEffect(() => {
    if (search.new !== '1') return
    navigate({ to: '/settings/rules', search: {}, replace: true })
    setEditingRule(undefined)
    setEditorOpened(true)
  }, [search.new, navigate])

  return (
    <SettingsPage
      title={t('Rules')}
      description={t('Rules are shared instructions every room can point at; exactly one rule is active per room.')}
    >
      <RuleList rules={rules} rooms={rooms} onNew={() => openEditor(undefined)} onEdit={(rule) => openEditor(rule)} />
      {/* Saved rules arrive through the rules atom; the editor closes itself. */}
      <RuleEditorModal
        opened={editorOpened}
        rule={editingRule}
        onClose={() => setEditorOpened(false)}
        onSaved={() => undefined}
      />
    </SettingsPage>
  )
}
