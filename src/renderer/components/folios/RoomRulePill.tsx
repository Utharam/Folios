import { Popover, Stack, Text, UnstyledButton } from '@mantine/core'
import type { CustomRule } from '@shared/types'
import { IconCheck, IconChevronDown, IconScale } from '@tabler/icons-react'
import { useAtomValue } from 'jotai'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { addOrUpdateMyCopilot, myCopilotsAtom } from '@/stores/copilotStore'
import { DEFAULT_RULE, rulesAtom } from '@/stores/rulesStore'

interface RoomRulePillProps {
  roomId: string
  className?: string
}

/** The rules a room can switch to; the built-in rule stays selectable even before any read seeded the list. */
function selectableRules(rules: CustomRule[]): CustomRule[] {
  return rules.some((rule) => rule.id === DEFAULT_RULE.id) ? rules : [DEFAULT_RULE, ...rules]
}

/**
 * Quiet header pill for a room session: shows the room's active rule and opens
 * a small switcher. The active rule is sent to the model as a hidden persona;
 * switching it applies from the next generation on.
 */
export default function RoomRulePill({ roomId, className }: RoomRulePillProps) {
  const { t } = useTranslation()
  const [opened, setOpened] = useState(false)
  const rooms = useAtomValue(myCopilotsAtom)
  const rules = useAtomValue(rulesAtom)

  const room = rooms.find((room) => room.id === roomId)
  const activeRule =
    (room?.activeRuleId ? rules.find((rule) => rule.id === room.activeRuleId) : undefined) ?? DEFAULT_RULE

  if (!room) {
    // No room record behind this session; there is nothing to present or switch.
    return null
  }

  const selectRule = (rule: CustomRule): void => {
    setOpened(false)
    void addOrUpdateMyCopilot({ ...room, activeRuleId: rule.id }).catch((error) =>
      console.error('RoomRulePill: failed to save the room rule', error)
    )
  }

  return (
    <Popover width={240} position="bottom-start" withArrow shadow="md" opened={opened} onChange={setOpened}>
      <Popover.Target>
        <UnstyledButton
          type="button"
          className={`flex h-6 min-w-0 max-w-[200px] shrink-0 items-center gap-1 rounded-full border border-solid border-chatbox-border-primary bg-chatbox-background-secondary px-2 text-chatbox-tint-secondary hover:bg-chatbox-background-secondary-hover ${className ?? ''}`}
          data-testid="room-rule-pill"
          aria-label={t('Change the rule this room follows')}
          onClick={() => setOpened((current) => !current)}
        >
          <IconScale size={12} stroke={1.8} className="shrink-0" />
          <Text component="span" fz="xs" lh={1} truncate className="min-w-0 flex-1">
            {activeRule.name}
          </Text>
          <IconChevronDown size={10} stroke={2} className="shrink-0" />
        </UnstyledButton>
      </Popover.Target>
      <Popover.Dropdown p="xs">
        <Stack gap={2}>
          {selectableRules(rules).map((rule) => (
            <UnstyledButton
              key={rule.id}
              type="button"
              className="flex min-w-0 items-center gap-2 rounded px-2 py-1 text-chatbox-tint-primary hover:bg-chatbox-background-secondary-hover"
              data-testid={`room-rule-option-${rule.id}`}
              title={rule.content}
              onClick={() => selectRule(rule)}
            >
              <Text component="span" fz="xs" truncate className="min-w-0 flex-1">
                {rule.name}
              </Text>
              {rule.id === activeRule.id && (
                <IconCheck size={12} stroke={2.2} className="shrink-0 text-chatbox-tint-brand" />
              )}
            </UnstyledButton>
          ))}
        </Stack>
      </Popover.Dropdown>
    </Popover>
  )
}
