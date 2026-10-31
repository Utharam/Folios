import NiceModal from '@ebay/nice-modal-react'
import { Button, Flex, Loader, Stack, Text } from '@mantine/core'
import type { CopilotDetail } from '@shared/types'
import { IconPlus } from '@tabler/icons-react'
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useAtomValue } from 'jotai'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import DiscussionList from '@/components/folios/DiscussionList'
import FoliosHeader from '@/components/folios/FoliosHeader'
import RoomHeader from '@/components/folios/RoomHeader'
import { useRoom } from '@/hooks/useRoom'
import { useRoomDiscussions } from '@/hooks/useRoomDiscussions'
import { navigateToSettings } from '@/modals/settings-navigation'
import { addOrUpdateMyCopilot } from '@/stores/copilotStore'
import { DEFAULT_RULE, readRules, rulesAtom } from '@/stores/rulesStore'
import { createRoomSession, NoModelConfiguredError } from '@/stores/session/roomSessions'

export const Route = createFileRoute('/rooms/$roomId')({
  component: RoomPage,
})

export function RoomPage() {
  const { t } = useTranslation()
  const { roomId } = Route.useParams()
  const { room, isLoading } = useRoom(roomId)

  if (isLoading) {
    return (
      <div className="flex h-full flex-col">
        <FoliosHeader backTo="/" title={t('Folios')} />
        <div
          role="status"
          aria-label={t('Loading room') ?? undefined}
          className="flex min-h-0 flex-1 items-center justify-center"
        >
          <Loader size="sm" />
        </div>
      </div>
    )
  }

  if (!room) {
    return (
      <div className="flex h-full flex-col">
        <FoliosHeader backTo="/" title={t('Room not found')} />
        <div className="min-h-0 flex-1 overflow-auto">
          <div className="mx-auto flex min-h-[60vh] w-full max-w-xl flex-col items-center justify-center px-6 text-center">
            <Text component="h2" className="font-serif" fw={500} fz={28}>
              {t('Room not found')}
            </Text>
            <Text size="sm" c="chatbox-secondary" mt="xs">
              {t('This room is no longer in your library.')}
            </Text>
            <Link
              to="/"
              className="mt-md rounded-full border border-solid border-chatbox-border-primary px-4 py-2 text-sm text-chatbox-tint-primary hover:bg-chatbox-background-secondary-hover"
            >
              {t('Back to rooms')}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return <RoomPageContent room={room} />
}

function RoomPageContent({ room }: { room: CopilotDetail }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { discussions, isLoading } = useRoomDiscussions(room.id)
  const rules = useAtomValue(rulesAtom)
  const [setupRequired, setSetupRequired] = useState(false)
  const activeRule =
    (room.activeRuleId ? rules.find((rule) => rule.id === room.activeRuleId) : undefined) ?? DEFAULT_RULE

  useEffect(() => {
    void readRules().catch((error) => console.error('RoomPage: failed to load rules', error))
  }, [])

  const handleSelectRule = async (ruleId: string) => {
    try {
      await addOrUpdateMyCopilot({ ...room, activeRuleId: ruleId })
    } catch (error) {
      console.error('RoomPage: failed to save the room rule', error)
    }
  }

  const handleNewDiscussion = async () => {
    setSetupRequired(false)
    try {
      const session = await createRoomSession(room.id)
      await navigate({ to: '/session/$sessionId', params: { sessionId: session.id } })
    } catch (error) {
      if (error instanceof NoModelConfiguredError) {
        setSetupRequired(true)
      } else {
        console.error('RoomPage: failed to create a discussion', error)
      }
    }
  }

  const handleOpenSettings = () => {
    void NiceModal.show('copilot-settings', {
      mode: 'edit',
      copilot: room,
      onSave: (saved: CopilotDetail) => {
        void addOrUpdateMyCopilot(saved).catch((error) =>
          console.error('RoomPage: failed to save room settings', error)
        )
      },
    })
  }

  return (
    <div className="flex h-full flex-col">
      <RoomHeader
        room={room}
        onSelectRule={(ruleId) => {
          void handleSelectRule(ruleId)
        }}
        onOpenSettings={handleOpenSettings}
      />
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col px-6 pb-16 pt-10">
          <Flex align="center" justify="space-between" gap="md">
            <Text component="h2" className="font-serif" fw={500} fz={26}>
              {t('Discussions')}
            </Text>
            <Button
              variant="subtle"
              size="sm"
              leftSection={<IconPlus size={15} stroke={1.8} />}
              onClick={() => void handleNewDiscussion()}
            >
              {t('New discussion')}
            </Button>
          </Flex>

          {setupRequired && (
            <Stack
              gap="xs"
              mt="md"
              className="rounded-lg border border-solid border-chatbox-border-primary bg-chatbox-background-secondary p-sm"
            >
              <Text size="sm" c="chatbox-secondary">
                {t('Set up a model before starting a discussion.')}
              </Text>
              <Button variant="light" size="xs" w="fit-content" onClick={() => navigateToSettings('/provider')}>
                {t('Set up a model')}
              </Button>
            </Stack>
          )}

          <div className="mt-md">
            <DiscussionList
              discussions={discussions}
              isLoading={isLoading}
              activeRuleName={activeRule.name}
              onOpenDiscussion={(discussion) => {
                void navigate({ to: '/session/$sessionId', params: { sessionId: discussion.id } })
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
