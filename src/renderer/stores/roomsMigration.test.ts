import { UNSORTED_ROOM_ID, UNSORTED_ROOM_NAME } from '@shared/folios'
import { getDefaultStore } from 'jotai'
import { beforeEach, expect, test, vi } from 'vitest'

const { getItem, removeItem, setItemNow, persisted } = vi.hoisted(() => ({
  getItem: vi.fn(),
  removeItem: vi.fn(),
  setItemNow: vi.fn(),
  persisted: new Map<string, unknown>(),
}))

vi.mock('@/storage', () => ({
  default: {
    getItem,
    removeItem,
    setItemNow,
  },
}))

import { addOrUpdateMyCopilot, myCopilotsAtom, readMyCopilots } from './memoryRuntime'
import { migrateToFolios } from './roomsMigration'
import { DEFAULT_RULE_ID, readRules, rulesAtom } from './rulesStore'

beforeEach(async () => {
  persisted.clear()
  getItem.mockReset().mockImplementation((key: string, initialValue: unknown) =>
    Promise.resolve(persisted.has(key) ? persisted.get(key) : initialValue)
  )
  removeItem.mockReset().mockImplementation(async (key: string) => {
    persisted.delete(key)
  })
  setItemNow.mockReset().mockImplementation(async (key: string, value: unknown) => {
    persisted.set(key, value)
  })
  await getDefaultStore().set(rulesAtom, [])
  await getDefaultStore().set(myCopilotsAtom, [])
})

test('migrates a copilot with a prompt into a rule and an active rule id', async () => {
  await addOrUpdateMyCopilot({ id: 'copilot-1', name: 'Socratic tutor', prompt: 'Ask one focused question at a time.' })
  await migrateToFolios()

  const rules = await readRules()
  expect(rules.find((rule) => rule.id === 'rule-copilot-1')).toMatchObject({
    name: 'Socratic tutor',
    content: 'Ask one focused question at a time.',
  })
  expect((await readMyCopilots()).find((room) => room.id === 'copilot-1')?.activeRuleId).toBe('rule-copilot-1')
})

test('assigns the default rule to a copilot without a prompt', async () => {
  await addOrUpdateMyCopilot({ id: 'copilot-2', name: 'Blank room', prompt: '   ' })
  await migrateToFolios()

  expect((await readMyCopilots()).find((room) => room.id === 'copilot-2')?.activeRuleId).toBe(DEFAULT_RULE_ID)
  expect((await readRules()).some((rule) => rule.id === 'rule-copilot-2')).toBe(false)
})

test('keeps an existing activeRuleId untouched', async () => {
  await addOrUpdateMyCopilot({ id: 'copilot-3', name: 'Assigned', prompt: 'Never copied into a rule.', activeRuleId: 'preset-rule' })
  await migrateToFolios()

  expect((await readMyCopilots()).find((room) => room.id === 'copilot-3')?.activeRuleId).toBe('preset-rule')
  expect((await readRules()).some((rule) => rule.id === 'rule-copilot-3')).toBe(false)
})

test('creates the Unsorted room exactly once with the default rule', async () => {
  await migrateToFolios()

  const unsorted = (await readMyCopilots()).filter((room) => room.id === UNSORTED_ROOM_ID)
  expect(unsorted).toHaveLength(1)
  expect(unsorted[0]).toMatchObject({
    name: UNSORTED_ROOM_NAME,
    prompt: '',
    activeRuleId: DEFAULT_RULE_ID,
  })
})

test('leaves a pre-existing Unsorted room untouched', async () => {
  await addOrUpdateMyCopilot({ id: UNSORTED_ROOM_ID, name: 'My box', prompt: 'kept', activeRuleId: 'custom-rule' })
  await migrateToFolios()

  const rooms = (await readMyCopilots()).filter((room) => room.id === UNSORTED_ROOM_ID)
  expect(rooms).toHaveLength(1)
  expect(rooms[0]).toMatchObject({ name: 'My box', prompt: 'kept', activeRuleId: 'custom-rule' })
})

test('a second migration run is a no-op', async () => {
  await addOrUpdateMyCopilot({ id: 'copilot-1', name: 'Early', prompt: 'Be brief.' })
  await migrateToFolios()
  const roomsBeforeLate = await readMyCopilots()

  // A copilot created after the first run must not be migrated by the flag short-circuit.
  await addOrUpdateMyCopilot({ id: 'copilot-late', name: 'Late', prompt: 'Ignored on re-run.' })
  await migrateToFolios()

  const rooms = await readMyCopilots()
  expect(persisted.get('folios-migration-v1')).toBe(true)
  expect(rooms).toHaveLength(roomsBeforeLate.length + 1)
  expect(rooms.find((room) => room.id === 'copilot-late')?.activeRuleId).toBeUndefined()
  expect(rooms.find((room) => room.id === 'copilot-1')?.activeRuleId).toBe('rule-copilot-1')
  expect((await readRules()).some((rule) => rule.id === 'rule-copilot-late')).toBe(false)
  expect(rooms.filter((room) => room.id === UNSORTED_ROOM_ID)).toHaveLength(1)
})
