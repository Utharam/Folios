import NiceModal from '@ebay/nice-modal-react'
import { Group, Stack, Text } from '@mantine/core'
import type { CopilotDetail } from '@shared/types'
import { IconFileText, IconMessageCircle2, IconSettings } from '@tabler/icons-react'
import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { AdaptiveModal } from '@/components/common/AdaptiveModal'
import { useCreateFolioRoom } from '@/hooks/useCreateFolioRoom'
import { navigateToSettings } from '@/modals/settings-navigation'
import { LizaAction } from './LizaAction'

export interface LizaPanelProps {
  open: boolean
  onClose: () => void
  /** The room Liza was opened from, if any; reserved for room-specific setup. */
  roomId?: string
}

/**
 * Liza is a deterministic setup assistant, not a room or a research chat. Every
 * action opens an existing flow or settings screen; nothing calls a model.
 */
export function LizaPanel({ open, onClose }: LizaPanelProps) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const createRoom = useCreateFolioRoom()

  const handleSaveRoom = async (room: CopilotDetail) => {
    try {
      await createRoom(room)
      onClose()
    } catch (error) {
      console.error('LizaPanel: failed to create room', error)
    }
  }

  const handleCreateRoom = () => {
    void NiceModal.show('copilot-settings', {
      mode: 'create',
      onSave: handleSaveRoom,
    })
  }

  const handleCreateRule = () => {
    onClose()
    void navigate({ to: '/settings/rules', search: { new: '1' } })
  }

  const handleExplainSetting = () => {
    onClose()
    navigateToSettings('/general')
  }

  return (
    <AdaptiveModal
      opened={open}
      onClose={onClose}
      centered
      size="sm"
      title={
        <Group gap="sm" wrap="nowrap">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-solid border-chatbox-border-primary font-serif text-sm font-semibold text-chatbox-tint-primary">
            L
          </div>
          <Stack gap={0}>
            <Text component="span" fz="sm" fw={600} lh={1.2}>
              {t('Liza')}
            </Text>
            <Text component="span" fz="xs" c="chatbox-tertiary" lh={1.2}>
              {t('Setup assistant')}
            </Text>
          </Stack>
        </Group>
      }
    >
      <Stack gap="md">
        <Text size="sm" c="chatbox-secondary" lh={1.55}>
          {t('I can set up a room or a rule. I don’t answer research questions.')}
        </Text>
        <Stack gap={2}>
          <LizaAction
            icon={IconMessageCircle2}
            title={t('Create a room')}
            description={t('Name it and pick the rule it follows.')}
            onClick={handleCreateRoom}
            testId="liza-create-room"
          />
          <LizaAction
            icon={IconFileText}
            title={t('Create a rule')}
            description={t('Write shared instructions rooms can follow.')}
            onClick={handleCreateRule}
            testId="liza-create-rule"
          />
          <LizaAction
            icon={IconSettings}
            title={t('Explain a setting')}
            description={t('Open settings to see what an option does.')}
            onClick={handleExplainSetting}
            testId="liza-explain-setting"
          />
        </Stack>
      </Stack>
    </AdaptiveModal>
  )
}
