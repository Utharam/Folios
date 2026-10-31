import { Loader, Stack, Text, UnstyledButton } from '@mantine/core'
import type { SessionMetaRecord } from '@shared/types'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { rendererApplication } from '@/app/renderer-application'

export interface DiscussionListProps {
  discussions: SessionMetaRecord[]
  isLoading: boolean
  activeRuleName: string
  onOpenDiscussion: (discussion: SessionMetaRecord) => void
}

interface DiscussionStats {
  turns: number
  lastActivityAt: number
}

/**
 * Discussion rows are titles only: last activity and the number of user turns,
 * never a message preview. Turn counts come from each session's header summary,
 * and last activity from the latest message timestamp when one exists.
 */
export default function DiscussionList({
  discussions,
  isLoading,
  activeRuleName,
  onOpenDiscussion,
}: DiscussionListProps) {
  const { t, i18n } = useTranslation()
  const [stats, setStats] = useState<Record<string, DiscussionStats>>({})

  useEffect(() => {
    let active = true
    const ids = new Set(discussions.map((discussion) => discussion.id))
    setStats((current) => {
      const next: Record<string, DiscussionStats> = {}
      for (const [id, value] of Object.entries(current)) {
        if (ids.has(id)) next[id] = value
      }
      return next
    })

    async function loadStats() {
      const entries = await Promise.all(
        discussions.map(async (discussion): Promise<readonly [string, DiscussionStats]> => {
          try {
            const [read, tail] = await Promise.all([
              rendererApplication.sessions.getSessionHeader(discussion.id),
              rendererApplication.sessions.readSessionTranscriptWindow({
                sessionId: discussion.id,
                limit: 1,
                origin: 'tail',
              }),
            ])
            const lastMessageAt = tail?.messages.at(-1)?.message.timestamp
            return [
              discussion.id,
              {
                turns: read?.summary.userMessageCount ?? 0,
                lastActivityAt: Math.max(discussion.createdAt, lastMessageAt ?? 0),
              },
            ]
          } catch (error) {
            console.error('DiscussionList: failed to load discussion stats', error)
            return [discussion.id, { turns: 0, lastActivityAt: discussion.createdAt }]
          }
        })
      )
      if (active) setStats(Object.fromEntries(entries))
    }

    if (discussions.length > 0) void loadStats()
    return () => {
      active = false
    }
  }, [discussions])

  if (isLoading) {
    return (
      <Stack align="center" py="xl">
        <Loader size="sm" />
      </Stack>
    )
  }

  if (discussions.length === 0) {
    return (
      <Text size="sm" c="chatbox-secondary" py="lg">
        {t('No discussions yet. Start one with {{rule}}.', { rule: activeRuleName })}
      </Text>
    )
  }

  return (
    <ul className="m-0 list-none p-0">
      {discussions.map((discussion) => {
        const discussionStats = stats[discussion.id]
        const lastActive = new Date(discussionStats?.lastActivityAt ?? discussion.createdAt).toLocaleDateString(
          i18n.language
        )

        return (
          <li key={discussion.id} className="border-0 border-b border-solid border-chatbox-border-primary">
            <UnstyledButton
              type="button"
              aria-label={discussion.name}
              onClick={() => onOpenDiscussion(discussion)}
              className="flex w-full items-center justify-between gap-md py-sm text-left text-chatbox-tint-primary hover:text-chatbox-tint-brand"
            >
              <Text component="span" className="min-w-0 truncate font-serif" fz="md">
                {discussion.name}
              </Text>
              <Text component="span" fz="xs" c="chatbox-tertiary" className="shrink-0">
                {discussionStats === undefined ? '' : t('{{count}} turns', { count: discussionStats.turns })}
              </Text>
            </UnstyledButton>
            <Text size="xs" c="chatbox-tertiary" pb="sm">
              {t('Last active {{date}}', { date: lastActive })}
            </Text>
          </li>
        )
      })}
    </ul>
  )
}
