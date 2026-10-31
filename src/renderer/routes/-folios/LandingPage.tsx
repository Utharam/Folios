import NiceModal from '@ebay/nice-modal-react'
import { ActionIcon, Stack, Text, UnstyledButton } from '@mantine/core'
import { UNSORTED_ROOM_ID, UNSORTED_ROOM_NAME } from '@shared/folios'
import type { CopilotDetail } from '@shared/types'
import { IconPlus, IconSparkles } from '@tabler/icons-react'
import { Link, useNavigate } from '@tanstack/react-router'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import FoliosHeader from '@/components/folios/FoliosHeader'
import QuickQuestionComposer from '@/components/folios/QuickQuestionComposer'
import { LizaPanel } from '@/components/liza/LizaPanel'
import { useMyCopilots } from '@/hooks/useCopilots'
import { useCreateFolioRoom } from '@/hooks/useCreateFolioRoom'
import { DEFAULT_RULE, getActiveRuleForRoom } from '@/stores/rulesStore'

/**
 * Rooms-first landing. The index shows names only; a quick question starts an
 * Unsorted discussion, and Liza is always one corner action away.
 */
export function LandingPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { copilots } = useMyCopilots()
  const createRoom = useCreateFolioRoom()
  const [composerOpen, setComposerOpen] = useState(false)
  const [lizaOpen, setLizaOpen] = useState(false)
  const [unsortedRuleName, setUnsortedRuleName] = useState(DEFAULT_RULE.name)

  const rooms = useMemo(() => copilots.filter((room) => room.id !== UNSORTED_ROOM_ID), [copilots])

  useEffect(() => {
    let active = true
    getActiveRuleForRoom(UNSORTED_ROOM_ID)
      .then((rule) => {
        if (active) setUnsortedRuleName(rule.name)
      })
      .catch((error) => console.error('LandingPage: failed to load the Unsorted rule', error))
    return () => {
      active = false
    }
  }, [])

  const handleCreateRoom = useCallback(() => {
    void NiceModal.show('copilot-settings', {
      mode: 'create',
      onSave: async (room: CopilotDetail) => {
        try {
          await createRoom(room)
          await navigate({ to: '/rooms/$roomId', params: { roomId: room.id } })
        } catch (error) {
          console.error('LandingPage: failed to create room', error)
        }
      },
    })
  }, [createRoom, navigate])

  const handleChangeUnsortedRule = useCallback(() => {
    setComposerOpen(false)
    void navigate({ to: '/rooms/$roomId', params: { roomId: UNSORTED_ROOM_ID } })
  }, [navigate])

  return (
    <div className="flex h-full flex-col">
      <FoliosHeader
        title={t('Folios')}
        right={
          <Text data-testid="room-count" size="xs" c="chatbox-tertiary" className="shrink-0">
            {rooms.length === 1 ? t('1 room') : t('{{count}} rooms', { count: rooms.length })}
          </Text>
        }
      />
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto flex min-h-full w-full max-w-2xl flex-col px-6 pb-40 pt-16 sm:pt-24">
          <Stack gap="xs">
            <Text component="h2" className="font-serif" fw={500} fz={40} lh={1.1}>
              {t('Continue.')}
            </Text>
            <Text size="sm" c="chatbox-secondary" lh={1.6}>
              {t('Open a room to see its discussions. Or start a question with +.')}
            </Text>
          </Stack>

          <nav aria-label={t('Rooms') ?? undefined} className="mt-12">
            <ol className="m-0 list-none p-0">
              {rooms.map((room, index) => (
                <li key={room.id} className="border-0 border-b border-solid border-chatbox-border-primary">
                  <Link
                    to="/rooms/$roomId"
                    params={{ roomId: room.id }}
                    className="flex min-h-12 items-center gap-md py-sm text-chatbox-tint-primary"
                  >
                    <Text component="span" fz="xs" c="chatbox-tertiary" className="w-5 shrink-0 tabular-nums">
                      {index + 1}
                    </Text>
                    <Text component="span" className="min-w-0 truncate font-serif" fz="lg">
                      {room.name}
                    </Text>
                  </Link>
                </li>
              ))}
            </ol>

            <Link
              to="/rooms/$roomId"
              params={{ roomId: UNSORTED_ROOM_ID }}
              className="flex min-h-12 items-center gap-md border-0 border-b border-solid border-chatbox-border-primary py-sm text-chatbox-tint-secondary"
            >
              <span className="w-5 shrink-0" />
              <Text component="span" className="min-w-0 truncate font-serif" fz="md">
                {UNSORTED_ROOM_NAME}
              </Text>
              <Text
                component="span"
                data-testid="unsorted-rule-name"
                fz="xs"
                c="chatbox-tertiary"
                className="ml-auto min-w-0 truncate"
              >
                {unsortedRuleName}
              </Text>
            </Link>

            <UnstyledButton
              type="button"
              onClick={handleCreateRoom}
              className="flex min-h-12 items-center gap-md py-sm text-chatbox-tint-secondary hover:text-chatbox-tint-primary"
            >
              <IconPlus size={16} stroke={1.8} className="ml-1 shrink-0" />
              <Text component="span" fz="md">
                {t('Create a room')}
              </Text>
            </UnstyledButton>
          </nav>
        </div>

        <QuickQuestionComposer
          open={composerOpen}
          onClose={() => setComposerOpen(false)}
          ruleName={unsortedRuleName}
          onChangeRule={handleChangeUnsortedRule}
        />
        <LizaPanel open={lizaOpen} onClose={() => setLizaOpen(false)} />

        <div
          className="fixed left-4 z-40 sm:left-6"
          style={{ bottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <UnstyledButton
            type="button"
            aria-label={t('Ask Liza') ?? undefined}
            onClick={() => setLizaOpen(true)}
            className="flex h-10 items-center gap-1.5 rounded-full border border-solid border-chatbox-border-primary bg-chatbox-background-primary px-4 text-chatbox-tint-secondary shadow-sm hover:text-chatbox-tint-primary"
          >
            <IconSparkles size={15} stroke={1.8} />
            <Text component="span" fz="sm">
              {t('Ask Liza')}
            </Text>
          </UnstyledButton>
        </div>

        <div
          className="fixed right-4 z-40 sm:right-6"
          style={{ bottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
        >
          <ActionIcon
            aria-label={t('Quick question') ?? undefined}
            size={48}
            radius="xl"
            variant="filled"
            className="shadow-md"
            onClick={() => setComposerOpen(true)}
          >
            <IconPlus size={22} stroke={1.8} />
          </ActionIcon>
        </div>
      </div>
    </div>
  )
}

export default LandingPage
