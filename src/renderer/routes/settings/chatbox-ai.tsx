import { createFileRoute } from '@tanstack/react-router'
import { ChatboxAISettingsRedirect } from './-legacy-redirects'

export const Route = createFileRoute('/settings/chatbox-ai')({
  component: ChatboxAISettingsRedirect,
})
