import { Popover, Stack, Text, UnstyledButton } from '@mantine/core'
import type { CustomRule } from '@shared/types'
import { IconCheck, IconChevronDown, IconScale } from '@tabler/icons-react'
import { useAtomValue } from 'jotai'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { DEFAULT_RULE, rulesAtom } from '@/stores/rulesStore'

export interface RuleSwitcherProps {
  roomId: string
  activeRuleId: string
  onSelect: (ruleId: string) => void
}

/** The built-in rule stays selectable even before any read seeded the list. */
function selectableRules(rules: CustomRule[]): CustomRule[] {
  return rules.some((rule) => rule.id === DEFAULT_RULE.id) ? rules : [DEFAULT_RULE, ...rules]
}

/**
 * Controlled rule switcher for the room header. The room page owns persistence;
 * this component only presents the shared rules and reports the chosen id.
 */
export default function RuleSwitcher({ roomId, activeRuleId, onSelect }: RuleSwitcherProps) {
  const { t } = useTranslation()
  const [opened, setOpened] = useState(false)
  const rules = useAtomValue(rulesAtom)
  const options = selectableRules(rules)
  const activeRule = options.find((rule) => rule.id === activeRuleId) ?? DEFAULT_RULE

  const selectRule = (rule: CustomRule): void => {
    setOpened(false)
    onSelect(rule.id)
  }

  return (
    <Popover width={240} position="bottom-start" withArrow shadow="md" opened={opened} onChange={setOpened}>
      <Popover.Target>
        <UnstyledButton
          type="button"
          className="flex h-6 min-w-0 max-w-[200px] shrink-0 items-center gap-1 rounded-full border border-solid border-chatbox-border-primary bg-chatbox-background-secondary px-2 text-chatbox-tint-secondary hover:bg-chatbox-background-secondary-hover"
          data-testid="room-rule-switcher"
          data-room-id={roomId}
          aria-label={t('Change the rule this room follows') ?? undefined}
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
          {options.map((rule) => {
            const isActive = rule.id === activeRule.id
            return (
              <UnstyledButton
                key={rule.id}
                type="button"
                role="menuitemradio"
                aria-checked={isActive}
                data-rule-id={rule.id}
                data-active={isActive ? 'true' : undefined}
                className="flex min-w-0 items-center gap-2 rounded px-2 py-1 text-chatbox-tint-primary hover:bg-chatbox-background-secondary-hover"
                data-testid={`room-rule-switcher-option-${rule.id}`}
                title={rule.content}
                onClick={() => selectRule(rule)}
              >
                <Text component="span" fz="xs" truncate className="min-w-0 flex-1">
                  {rule.name}
                </Text>
                {isActive && <IconCheck size={12} stroke={2.2} className="shrink-0 text-chatbox-tint-brand" />}
              </UnstyledButton>
            )
          })}
        </Stack>
      </Popover.Dropdown>
    </Popover>
  )
}
