import { Popover, Stack, Text, UnstyledButton } from '@mantine/core'
import { IconArchive, IconMenu2, IconSearch, IconSettings } from '@tabler/icons-react'
import { useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { navigateToSettings } from '@/modals/settings-navigation'
import { useUIStore } from '@/stores/uiStore'

const rowClassName =
  'flex min-w-0 items-center gap-2 rounded px-2 py-1 text-chatbox-tint-primary hover:bg-chatbox-background-secondary-hover'

/**
 * Quiet overflow menu for the Folios shell. It travels with every header and
 * keeps the app actions reachable without the old session sidebar: settings,
 * search, and the archived discussions. No persistent bottom bar.
 */
export default function FoliosMenu() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [opened, setOpened] = useState(false)
  const setOpenSearchDialog = useUIStore((s) => s.setOpenSearchDialog)

  return (
    <Popover width={200} position="bottom-end" withArrow shadow="md" opened={opened} onChange={setOpened}>
      <Popover.Target>
        <UnstyledButton
          type="button"
          className="flex h-8 w-8 items-center justify-center rounded-full text-chatbox-tint-secondary hover:bg-chatbox-background-secondary-hover hover:text-chatbox-tint-primary"
          data-testid="folios-menu"
          aria-label={t('Menu') ?? undefined}
          onClick={() => setOpened((current) => !current)}
        >
          <IconMenu2 size={16} stroke={1.8} />
        </UnstyledButton>
      </Popover.Target>
      <Popover.Dropdown p="xs">
        <Stack gap={2}>
          <UnstyledButton
            type="button"
            className={rowClassName}
            data-testid="folios-menu-settings"
            onClick={() => {
              setOpened(false)
              navigateToSettings()
            }}
          >
            <IconSettings size={14} stroke={1.8} className="shrink-0" />
            <Text component="span" fz="xs">
              {t('Settings')}
            </Text>
          </UnstyledButton>
          <UnstyledButton
            type="button"
            className={rowClassName}
            data-testid="folios-menu-search"
            onClick={() => {
              setOpened(false)
              setOpenSearchDialog(true)
            }}
          >
            <IconSearch size={14} stroke={1.8} className="shrink-0" />
            <Text component="span" fz="xs">
              {t('Search')}
            </Text>
          </UnstyledButton>
          <UnstyledButton
            type="button"
            className={rowClassName}
            data-testid="folios-menu-archived"
            onClick={() => {
              setOpened(false)
              void navigate({ to: '/settings/archive' })
            }}
          >
            <IconArchive size={14} stroke={1.8} className="shrink-0" />
            <Text component="span" fz="xs">
              {t('Archived')}
            </Text>
          </UnstyledButton>
        </Stack>
      </Popover.Dropdown>
    </Popover>
  )
}
