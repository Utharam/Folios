import { getDefaultStore } from 'jotai'
import { beforeEach, expect, test } from 'vitest'
import { addOrUpdateMyCopilot } from './memoryRuntime'
import {
  addOrUpdateRule,
  DEFAULT_RULE_ID,
  deleteRule,
  getActiveRuleForRoom,
  getRule,
  isRuleInUse,
  readRules,
  rulesAtom,
} from './rulesStore'

beforeEach(async () => {
  getDefaultStore().set(rulesAtom, [])
})

test('seeds the default rule and returns it for an unassigned room', async () => {
  expect((await readRules()).some((rule) => rule.id === DEFAULT_RULE_ID)).toBe(true)
  expect((await getActiveRuleForRoom('missing')).id).toBe(DEFAULT_RULE_ID)
})

test('creates, updates, and reads a rule', async () => {
  const created = await addOrUpdateRule({ name: 'Socratic critic', content: 'Ask a question first.' })
  expect((await getRule(created.id))?.name).toBe('Socratic critic')
  await addOrUpdateRule({ id: created.id, name: 'Steelman first', content: 'Steelman first.' })
  expect((await getRule(created.id))?.name).toBe('Steelman first')
})

test('blocks deleting a rule used by a room and the built-in rule', async () => {
  const rule = await addOrUpdateRule({ name: 'Room rule', content: 'Be brief.' })
  await addOrUpdateMyCopilot({ id: 'room-1', name: 'Room 1', prompt: '', activeRuleId: rule.id })
  await expect(isRuleInUse(rule.id)).resolves.toBe(true)
  await expect(deleteRule(rule.id)).rejects.toThrow('in use')
  await expect(deleteRule(DEFAULT_RULE_ID)).rejects.toThrow('built-in')
})
