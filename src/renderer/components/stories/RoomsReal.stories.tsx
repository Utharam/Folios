import NiceModal from '@ebay/nice-modal-react'
import { Box, Paper, Stack, Text } from '@mantine/core'
import type { CopilotDetail } from '@shared/types'
import type { Meta, StoryObj } from '@storybook/react-vite'
import { useEffect } from 'react'
import CopilotSettingsModal from '@/components/rooms/CopilotSettingsModal'

NiceModal.register('copilot-settings', CopilotSettingsModal)

const meta: Meta = {
  title: 'Real Components/Rooms',
  decorators: [
    (Story) => (
      <NiceModal.Provider>
        <Box p="lg" bg="var(--chatbox-background-primary)" style={{ maxWidth: 960, minHeight: 560 }}>
          <Story />
        </Box>
      </NiceModal.Provider>
    ),
  ],
}

export default meta

const room: CopilotDetail = {
  id: 'local-deep-work',
  name: 'Deep Work',
  description: 'A room for long-form research and focused writing.',
  prompt: '',
  activeRuleId: 'default-researcher',
  createdAt: Date.now() - 1000 * 60 * 60 * 24 * 3,
}

export const RoomSettingsModalStates: StoryObj = {
  name: 'Room settings create and edit form states',
  parameters: {
    uiInventoryTargets: ['src/renderer/components/rooms/CopilotSettingsModal'],
  },
  render: () => <RoomSettingsFixture />,
}

function RoomSettingsFixture() {
  useEffect(() => {
    void NiceModal.show('copilot-settings', {
      copilot: room,
      mode: 'edit',
      onSave: () => undefined,
      onDelete: () => undefined,
    })
    void NiceModal.show('copilot-settings', {
      mode: 'create',
      onSave: () => undefined,
    })
  }, [])

  return (
    <Stack gap="lg">
      <Paper withBorder radius="md" p="md" h={360}>
        <Text fw={700}>CopilotSettingsModal</Text>
        <Text size="sm" c="dimmed">
          Actual room editor with title, icon and background uploads, description, active rule, room memory, cancel, and
          save actions.
        </Text>
      </Paper>
    </Stack>
  )
}
