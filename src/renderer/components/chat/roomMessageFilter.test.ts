import { describe, expect, test } from 'vitest'
import { filterRoomPromptMessages } from './roomMessageFilter'

describe('filterRoomPromptMessages', () => {
  const messages = [
    { id: 'sys', role: 'system' },
    { id: 'u1', role: 'user' },
    { id: 'a1', role: 'assistant' },
    { id: 'u2', role: 'user' },
  ]

  test('drops system messages from a room transcript', () => {
    expect(filterRoomPromptMessages(messages, true).map((message) => message.id)).toEqual(['u1', 'a1', 'u2'])
  })

  test('drops the leading system prompt a room session would otherwise render', () => {
    expect(filterRoomPromptMessages(messages, true)[0]).toEqual({ id: 'u1', role: 'user' })
  })

  test('keeps the list unchanged for a non-room transcript', () => {
    expect(filterRoomPromptMessages(messages, false)).toBe(messages)
  })

  test('handles empty lists in both modes', () => {
    expect(filterRoomPromptMessages([], true)).toEqual([])
    expect(filterRoomPromptMessages([], false)).toEqual([])
  })

  test('keeps a room transcript untouched when it has no system message', () => {
    const plain = [
      { id: 'u1', role: 'user' },
      { id: 'a1', role: 'assistant' },
    ]
    expect(filterRoomPromptMessages(plain, true)).toEqual(plain)
  })
})
