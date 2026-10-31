import { ActionIcon, Flex, Text, UnstyledButton } from '@mantine/core'
import { IconArrowLeft, IconHistory } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import FoliosMenu from '@/components/folios/FoliosMenu'

/**
 * Quiet back affordance shared with the Folios headers: returns to the rooms
 * landing, which carries the full overflow menu.
 */
export function BackToRooms() {
  const { t } = useTranslation()
  return (
    <Link
      to="/"
      aria-label={t('Back to rooms') ?? undefined}
      className="flex h-7 w-7 items-center justify-center rounded-full text-chatbox-tint-secondary hover:bg-chatbox-background-secondary-hover hover:text-chatbox-tint-primary"
    >
      <IconArrowLeft size={16} stroke={1.8} />
    </Link>
  )
}

/**
 * Image creator header right area: the history control it has always had, next
 * to the shared Folios menu, so the tool page keeps Settings/Search/Archived
 * reachable without the old session sidebar.
 */
export function ImageCreatorHeaderRight(props: {
  isSmallScreen: boolean
  showHistory: boolean
  onToggleHistory: () => void
  onShowMobileHistory: () => void
}) {
  const { t } = useTranslation()

  return (
    <Flex align="center" gap="xs" className="controls">
      {props.isSmallScreen ? (
        <ActionIcon
          variant="subtle"
          color="gray"
          size="md"
          radius="lg"
          aria-label={t('History') ?? undefined}
          onClick={props.onShowMobileHistory}
          className="controls"
        >
          <IconHistory size={20} />
        </ActionIcon>
      ) : (
        <UnstyledButton
          onClick={props.onToggleHistory}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg ${
            props.showHistory ? 'bg-[var(--chatbox-background-tertiary)]' : 'bg-[var(--chatbox-background-secondary)]'
          }`}
        >
          <IconHistory size={18} className="text-[var(--chatbox-tint-secondary)]" />
          <Text size="sm" className="text-[var(--chatbox-tint-secondary)]">
            {t('History')}
          </Text>
        </UnstyledButton>
      )}
      <FoliosMenu />
    </Flex>
  )
}
