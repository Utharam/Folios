import { Button, Group, Paper, Stack, Text, Textarea } from '@mantine/core'
import { UNSORTED_ROOM_ID } from '@shared/folios'
import { createMessage } from '@shared/types'
import { IconArrowUpRight, IconSparkles } from '@tabler/icons-react'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useProviders } from '@/hooks/useProviders'
import { navigateToSettings } from '@/modals/settings-navigation'
import { submitNewUserMessage } from '@/stores/session/messages'
import { createRoomSession, NoModelConfiguredError } from '@/stores/session/roomSessions'

export interface QuickQuestionComposerProps {
  open: boolean
  onClose: () => void
  ruleName: string
  onChangeRule: () => void
}

/**
 * Compact question box anchored above the landing `+`. A question always starts
 * an unsorted discussion, and a missing model becomes a setup path instead of a
 * failed session.
 */
export default function QuickQuestionComposer({ open, onClose, ruleName, onChangeRule }: QuickQuestionComposerProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { providers } = useProviders()
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [setupRequired, setSetupRequired] = useState(false)

  if (!open) return null

  const handleSend = async () => {
    const question = text.trim()
    if (!question || sending) return

    setSetupRequired(false)
    if (providers.length === 0) {
      setSetupRequired(true)
      return
    }

    setSending(true)
    try {
      const session = await createRoomSession(UNSORTED_ROOM_ID)
      const newUserMsg = createMessage('user', question)
      void submitNewUserMessage(session.id, { newUserMsg, needGenerating: true }).catch((error: unknown) =>
        console.error('QuickQuestionComposer: failed to submit the quick question', error)
      )
      setText('')
      onClose()
      await navigate({ to: '/session/$sessionId', params: { sessionId: session.id } })
    } catch (error) {
      if (error instanceof NoModelConfiguredError) {
        setSetupRequired(true)
      } else {
        console.error('QuickQuestionComposer: failed to create the quick question session', error)
      }
    } finally {
      setSending(false)
    }
  }

  return (
    <Paper
      shadow="md"
      withBorder
      className="fixed right-4 z-50 w-[min(22rem,calc(100vw-2rem))] rounded-xl p-sm sm:right-6"
      style={{ bottom: 'calc(6rem + env(safe-area-inset-bottom, 0px))' }}
      role="dialog"
      aria-label={t('Quick question') ?? undefined}
    >
      <Stack gap="xs">
        <Text size="xs" c="chatbox-tertiary">
          {t('Ask a quick question in Unsorted.')}
        </Text>
        <Group justify="space-between" gap="xs" wrap="nowrap">
          <Text size="xs" c="chatbox-secondary" className="min-w-0 truncate">
            {t('Unsorted rule')}: <span data-testid="composer-rule-name">{ruleName}</span>
          </Text>
          <Button
            variant="subtle"
            size="compact-xs"
            onClick={onChangeRule}
            aria-label={t('Change Unsorted rule') ?? undefined}
          >
            {t('Change')}
          </Button>
        </Group>
        <Textarea
          aria-label={t('Question') ?? undefined}
          placeholder={t('What do you want to know?') ?? ''}
          value={text}
          onChange={(event) => setText(event.currentTarget.value)}
          autosize
          minRows={2}
          maxRows={6}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault()
              void handleSend()
            }
          }}
        />
        {setupRequired && (
          <Stack gap={4}>
            <Text size="xs" c="chatbox-secondary">
              {t('Set up a model before asking a question.')}
            </Text>
            <Button
              variant="light"
              size="xs"
              leftSection={<IconSparkles size={14} />}
              onClick={() => navigateToSettings('/provider')}
            >
              {t('Set up a model')}
            </Button>
          </Stack>
        )}
        <Group justify="flex-end" gap="xs">
          <Button variant="subtle" size="xs" onClick={onClose}>
            {t('Cancel')}
          </Button>
          <Button
            size="xs"
            onClick={() => void handleSend()}
            disabled={!text.trim() || sending}
            leftSection={<IconArrowUpRight size={14} />}
          >
            {t('Send')}
          </Button>
        </Group>
      </Stack>
    </Paper>
  )
}
