import { ActionIcon, Flex, Text } from '@mantine/core'
import type { CopilotDetail } from '@shared/types'
import { IconArrowLeft, IconSettings } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/layout/Page'
import { useRoomMemory } from '@/hooks/useRoomMemory'
import { DEFAULT_RULE_ID } from '@/stores/rulesStore'
import FoliosMenu from './FoliosMenu'
import RuleSwitcher from './RuleSwitcher'

export interface RoomHeaderProps {
  room: CopilotDetail
  onSelectRule: (ruleId: string) => void
  onOpenSettings: () => void
}

/**
 * Room header: back to the index, the room name with its active-rule pill, the
 * memory count, and the room settings gear.
 */
export default function RoomHeader({ room, onSelectRule, onOpenSettings }: RoomHeaderProps) {
  const { t } = useTranslation()
  const { count } = useRoomMemory(room.id)

  return (
    <PageHeader
      left={
        <Link
          to="/"
          aria-label={t('Back to rooms') ?? undefined}
          className="flex h-7 w-7 items-center justify-center rounded-full text-chatbox-tint-secondary hover:bg-chatbox-background-secondary-hover hover:text-chatbox-tint-primary"
        >
          <IconArrowLeft size={16} stroke={1.8} />
        </Link>
      }
      title={
        <Flex align="center" gap="xs" miw={0}>
          <Text component="h1" fw={600} fz={20} lh={1.2} truncate className="min-w-0 font-serif">
            {room.name}
          </Text>
          <RuleSwitcher roomId={room.id} activeRuleId={room.activeRuleId ?? DEFAULT_RULE_ID} onSelect={onSelectRule} />
        </Flex>
      }
      right={
        <Flex align="center" gap="xs">
          <Text size="xs" c="chatbox-tertiary" className="hidden sm:block">
            {count === 1 ? t('1 memory') : t('{{count}} memories', { count })}
          </Text>
          <ActionIcon
            variant="subtle"
            color="chatbox-secondary"
            aria-label={t('Room settings') ?? undefined}
            onClick={onOpenSettings}
          >
            <IconSettings size={17} stroke={1.7} />
          </ActionIcon>
          <FoliosMenu />
        </Flex>
      }
    />
  )
}
