import { ActionIcon, Badge, Button, Flex, Text } from '@mantine/core'
import type { CopilotDetail, CustomRule } from '@shared/types'
import { IconFileText, IconPencil, IconPlus, IconTrash } from '@tabler/icons-react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { ScalableIcon } from '@/components/common/ScalableIcon'
import { SettingsListItem, SettingsSection } from '@/components/settings/SettingsLayout'
import { DEFAULT_RULE_ID, deleteRule, isRuleInUse } from '@/stores/rulesStore'

/** Excerpt keeps the first line that fits, collapsing all whitespace. */
function ruleExcerpt(content: string, limit = 96): string {
  const condensed = content.trim().replace(/\s+/g, ' ')
  if (condensed.length <= limit) return condensed
  return `${condensed.slice(0, limit - 1)}…`
}

export interface RuleListProps {
  rules: CustomRule[]
  /** Rooms, so usage counts and the in-use toast can name them. */
  rooms: Pick<CopilotDetail, 'id' | 'name' | 'activeRuleId'>[]
  onNew: () => void
  onEdit: (rule: CustomRule) => void
}

/** Rows for every shared rule with usage and last-edit context, plus the actions. */
export function RuleList({ rules, rooms, onNew, onEdit }: RuleListProps) {
  const { t, i18n } = useTranslation()

  const roomsUsing = (ruleId: string) => rooms.filter((room) => room.activeRuleId === ruleId)

  const handleDelete = async (rule: CustomRule) => {
    const using = roomsUsing(rule.id)
    try {
      if (await isRuleInUse(rule.id)) {
        const roomNames = using.map((room) => room.name).filter(Boolean)
        if (roomNames.length > 0) {
          toast.error(
            t('This rule is in use by: {{rooms}}. Point those room(s) at another rule before deleting.', {
              rooms: roomNames.join(', '),
            })
          )
        } else {
          toast.error(t('This rule is in use by a room. Point that room at another rule before deleting.'))
        }
        return
      }
      await deleteRule(rule.id)
      toast.success(t('Rule deleted'))
    } catch (error) {
      // The store also rejects the built-in rule and races on in-use checks.
      toast.error(error instanceof Error ? error.message : t('Failed to delete rule'))
    }
  }

  return (
    <SettingsSection
      title={t('Rules')}
      action={
        <Button
          size="xs"
          variant="light"
          color="chatbox-secondary"
          leftSection={<ScalableIcon icon={IconPlus} size={14} />}
          data-testid="rules-new"
          onClick={onNew}
        >
          {t('New rule')}
        </Button>
      }
    >
      {rules.length === 0 ? (
        <SettingsListItem className="!items-center !py-8 text-center">
          <Flex justify="center">
            <ScalableIcon icon={IconFileText} size={20} className="text-chatbox-tint-tertiary" />
          </Flex>
          <Text size="sm" fw={500} mt="xs">
            {t('No rules yet')}
          </Text>
          <Text size="xs" c="chatbox-tertiary" mt={4}>
            {t('Write persistent instructions and pick one as the active rule of a room.')}
          </Text>
        </SettingsListItem>
      ) : (
        rules.map((rule) => {
          const using = roomsUsing(rule.id)
          return (
            <SettingsListItem key={rule.id} testId="rules-item">
              <div className="flex min-w-0 items-center gap-3 self-stretch">
                <div className="flex min-w-0 flex-1 flex-col gap-0.5 py-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <Text fz={14} fw={500} lh="20px" lineClamp={1} className="min-w-0">
                      {rule.name}
                    </Text>
                    {rule.id === DEFAULT_RULE_ID && (
                      <Badge size="xs" variant="light" color="gray" radius="lg">
                        {t('Built-in')}
                      </Badge>
                    )}
                  </div>
                  <Text fz={12} c="chatbox-tertiary" lh="18px" lineClamp={2}>
                    {ruleExcerpt(rule.content)}
                  </Text>
                  <Text fz={12} c="chatbox-tertiary" lh="16px">
                    {using.length > 0
                      ? t('Used in {{count}} room(s)', { count: using.length })
                      : t('Not used by any room')}
                    {rule.updatedAt
                      ? ` · ${t('Edited {{date}}', {
                          date: new Date(rule.updatedAt).toLocaleDateString(i18n.language),
                        })}`
                      : ''}
                  </Text>
                </div>
                <div className="flex flex-none items-center gap-1">
                  <ActionIcon
                    variant="subtle"
                    color="chatbox-tertiary"
                    size="md"
                    aria-label={`${t('Edit')} ${rule.name}`}
                    onClick={() => onEdit(rule)}
                  >
                    <ScalableIcon icon={IconPencil} size={16} />
                  </ActionIcon>
                  <ActionIcon
                    variant="subtle"
                    color="chatbox-error"
                    size="md"
                    aria-label={`${t('Delete')} ${rule.name}`}
                    onClick={() => void handleDelete(rule)}
                  >
                    <ScalableIcon icon={IconTrash} size={16} />
                  </ActionIcon>
                </div>
              </div>
            </SettingsListItem>
          )
        })
      )}
    </SettingsSection>
  )
}
