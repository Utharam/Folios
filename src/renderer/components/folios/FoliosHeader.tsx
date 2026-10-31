import { Flex, Text } from '@mantine/core'
import { IconArrowLeft } from '@tabler/icons-react'
import { Link } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { PageHeader } from '@/components/layout/Page'
import FoliosMenu from './FoliosMenu'

export interface FoliosHeaderProps {
  backTo?: string
  title: string
  right?: ReactNode
}

/**
 * Quiet Folios header: the product name, the date, an optional back action, and
 * the overflow menu that keeps settings, search, and archived discussions
 * reachable without the old session sidebar.
 */
export default function FoliosHeader({ backTo, title, right }: FoliosHeaderProps) {
  const { t, i18n } = useTranslation()
  const date = new Intl.DateTimeFormat(i18n.language, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date())

  return (
    <PageHeader
      left={
        backTo ? (
          <Link
            to={backTo as never}
            aria-label={t('Back to rooms') ?? undefined}
            className="flex h-7 w-7 items-center justify-center rounded-full text-chatbox-tint-secondary hover:bg-chatbox-background-secondary-hover hover:text-chatbox-tint-primary"
          >
            <IconArrowLeft size={16} stroke={1.8} />
          </Link>
        ) : undefined
      }
      title={
        <div className="flex min-w-0 items-baseline gap-sm">
          <Text component="h1" fw={600} fz={20} lh={1.2} truncate className="min-w-0 font-serif">
            {title}
          </Text>
          <Text component="span" fz="xs" c="chatbox-tertiary" className="shrink-0">
            {date}
          </Text>
        </div>
      }
      right={
        <Flex align="center" gap="xs">
          {right}
          <FoliosMenu />
        </Flex>
      }
    />
  )
}
