import { Button, Flex, Stack, Text, Textarea, TextInput } from '@mantine/core'
import { COPILOT_PROMPT_MAX_CHARS, type CustomRule } from '@shared/types'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AdaptiveModal } from '@/components/common/AdaptiveModal'
import { addOrUpdateRule } from '@/stores/rulesStore'

export interface RuleEditorModalProps {
  opened: boolean
  rule?: CustomRule
  onClose: () => void
  onSaved: (rule: CustomRule) => void
}

/**
 * Create-or-edit sheet for one shared rule. The modal holds no persistence of
 * its own: it saves through the rules store and reports the saved rule (with
 * fresh id/createdAt/updatedAt) to `onSaved`.
 */
export function RuleEditorModal({ opened, rule, onClose, onSaved }: RuleEditorModalProps) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [content, setContent] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  // The draft follows whichever rule the caller opened; creating starts blank.
  useEffect(() => {
    if (!opened) return
    setName(rule?.name ?? '')
    setContent(rule?.content ?? '')
    setErrors({})
  }, [opened, rule])

  const handleSave = async () => {
    if (saving) return
    const trimmedName = name.trim()
    const trimmedContent = content.trim()
    const nextErrors: Record<string, string> = {}
    if (!trimmedName) nextErrors.name = t('cannot be empty')
    if (!trimmedContent) {
      nextErrors.content = t('cannot be empty')
    } else if (trimmedContent.length > COPILOT_PROMPT_MAX_CHARS) {
      nextErrors.content = t('Rule content cannot exceed {{max}} characters', { max: COPILOT_PROMPT_MAX_CHARS })
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSaving(true)
    try {
      // Editing keeps the same id, so the store preserves the rule's createdAt.
      const saved = await addOrUpdateRule({ id: rule?.id, name: trimmedName, content: trimmedContent })
      onSaved(saved)
      onClose()
    } catch (error) {
      console.error('RuleEditorModal: failed to save rule', error)
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdaptiveModal opened={opened} onClose={onClose} title={rule ? t('Edit rule') : t('New rule')} size="sm">
      <Stack gap="md">
        <TextInput
          aria-label={t('Rule name') ?? undefined}
          label={
            <Text size="sm" fw={500}>
              {t('Rule name')}
              <Text component="span" c="red">
                *
              </Text>
            </Text>
          }
          placeholder={t('Rule name') || ''}
          value={name}
          onChange={(e) => setName(e.currentTarget.value)}
          error={errors.name}
        />
        <Textarea
          aria-label={t('Rule content') ?? undefined}
          label={
            <Text size="sm" fw={500}>
              {t('Rule content')}
              <Text component="span" c="red">
                *
              </Text>
            </Text>
          }
          placeholder={t('Instructions every discussion under this rule should follow') || ''}
          value={content}
          onChange={(e) => setContent(e.currentTarget.value)}
          error={errors.content}
          description={t('{{count}} / {{max}} characters', { count: content.length, max: COPILOT_PROMPT_MAX_CHARS })}
          minRows={6}
          maxRows={14}
          autosize
        />
      </Stack>
      <Flex justify="flex-end" align="center" gap="sm" mt="lg">
        <Button variant="outline" onClick={onClose}>
          {t('cancel')}
        </Button>
        <Button loading={saving} onClick={() => void handleSave()}>
          {t('save')}
        </Button>
      </Flex>
    </AdaptiveModal>
  )
}
