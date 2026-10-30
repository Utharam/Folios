/**
 * Folios: the Chatbox AI point-balance reminder is retired. Chatbox AI is no
 * longer an app-funded service and the reminder would otherwise poll
 * api.chatboxai.app for license quota on startup. Kept as a no-op so the
 * legacy Sidebar keeps compiling; the rooms plan removes the Sidebar later.
 */
export function SidebarLowQuotaReminder() {
  return null
}
