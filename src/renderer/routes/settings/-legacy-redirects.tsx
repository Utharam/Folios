import { Navigate } from '@tanstack/react-router'

/** Old Chatbox AI settings links land on the General settings page. */
export function ChatboxAISettingsRedirect() {
  return <Navigate to="/settings/general" replace />
}

/** Old Chatbox AI provider links land on the provider list. */
export function ChatboxAIProviderSettingsRedirect() {
  return <Navigate to="/settings/provider" replace />
}
