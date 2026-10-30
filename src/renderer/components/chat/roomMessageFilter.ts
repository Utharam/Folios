/**
 * A Folios room's rule reaches the model as a hidden persona captured in the
 * prompt-context snapshot, never as a transcript message. Room transcripts
 * therefore drop legacy visible system prompts before rendering, while plain
 * chats (which may legitimately carry a system message) keep theirs.
 */
export function filterRoomPromptMessages<T extends { role: string }>(messages: T[], isRoom: boolean): T[] {
  if (!isRoom) return messages
  return messages.filter((message) => message.role !== 'system')
}
