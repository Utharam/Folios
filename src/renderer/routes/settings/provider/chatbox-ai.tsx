import { createFileRoute } from '@tanstack/react-router'
import { ChatboxAIProviderSettingsRedirect } from '../-legacy-redirects'

export const Route = createFileRoute('/settings/provider/chatbox-ai')({
  component: ChatboxAIProviderSettingsRedirect,
})
