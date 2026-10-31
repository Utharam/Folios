import { Stack, Text, UnstyledButton } from '@mantine/core'
import type { TablerIcon } from '@tabler/icons-react'
import { ScalableIcon } from '@/components/common/ScalableIcon'

export interface LizaActionProps {
  icon: TablerIcon
  title: string
  description: string
  onClick: () => void
  testId?: string
}

/**
 * One deterministic action row in Liza's panel. Actions never stream or call a
 * model; they open an existing flow or settings screen.
 */
export function LizaAction({ icon, title, description, onClick, testId }: LizaActionProps) {
  return (
    <UnstyledButton
      type="button"
      onClick={onClick}
      data-testid={testId}
      className="flex w-full items-start gap-3 rounded-lg px-3 py-2.5 text-left outline-none hover:bg-chatbox-background-secondary-hover focus-visible:ring-2 focus-visible:ring-[var(--chatbox-border-brand)]"
    >
      <ScalableIcon icon={icon} size={18} stroke={1.7} className="mt-0.5 shrink-0 text-chatbox-tint-secondary" />
      <Stack gap={1} className="min-w-0">
        <Text component="span" fz="sm" fw={500} lh={1.35}>
          {title}
        </Text>
        <Text component="span" fz="xs" c="chatbox-tertiary" lh={1.4}>
          {description}
        </Text>
      </Stack>
    </UnstyledButton>
  )
}
