import type { CustomRule } from '@shared/types'
import { v4 as uuidv4 } from 'uuid'
import storage from '@/storage'
import { nonSessionStorageKey } from '@/storage/non-session-key'
import { readMyCopilots } from './memoryRuntime'
import { createMemoryPreferenceWriter, createMirroredListAtom } from './persistedListAtom'

export const DEFAULT_RULE_ID = 'default-researcher'

export const DEFAULT_RULE: CustomRule = {
  id: DEFAULT_RULE_ID,
  name: 'Default researcher',
  content:
    'You are a careful research assistant. Be direct and precise, distinguish evidence from inference, state uncertainty when it matters, and ask a focused question when the request is ambiguous. Prefer depth over agreeable summaries.',
  createdAt: 0,
  updatedAt: 0,
}

const RULES_STORAGE_KEY = 'folios-rules'

const rules = createMirroredListAtom<CustomRule>(
  RULES_STORAGE_KEY,
  createMemoryPreferenceWriter<CustomRule>((value) =>
    storage.setItemNow(nonSessionStorageKey(RULES_STORAGE_KEY), value)
  ),
  () => storage.removeItem(nonSessionStorageKey(RULES_STORAGE_KEY))
)

export const rulesAtom = rules.atom

export interface RuleInput {
  id?: string
  name: string
  content: string
}

/** Read the shared rules, seeding the built-in rule on first use. */
export async function readRules(): Promise<CustomRule[]> {
  const current = await rules.read()
  if (current.some((rule) => rule.id === DEFAULT_RULE_ID)) return current
  await rules.update((items) => (items.some((rule) => rule.id === DEFAULT_RULE_ID) ? items : [DEFAULT_RULE, ...items]))
  return rules.read()
}

export async function getRule(id: string | undefined): Promise<CustomRule | undefined> {
  if (!id) return undefined
  return (await readRules()).find((rule) => rule.id === id)
}

export async function addOrUpdateRule(input: RuleInput): Promise<CustomRule> {
  const current = await readRules()
  const id = input.id ?? uuidv4()
  const now = Date.now()
  const existing = current.find((rule) => rule.id === id)
  const saved: CustomRule = existing
    ? { ...existing, name: input.name, content: input.content, updatedAt: now }
    : { id, name: input.name, content: input.content, createdAt: now, updatedAt: now }
  await rules.update((items) => {
    const index = items.findIndex((rule) => rule.id === id)
    if (index === -1) return [...items, saved]
    return items.map((rule, ruleIndex) => (ruleIndex === index ? saved : rule))
  })
  return saved
}

export async function deleteRule(id: string): Promise<void> {
  if (id === DEFAULT_RULE_ID) throw new Error('The built-in rule cannot be deleted')
  if (await isRuleInUse(id)) throw new Error('Rule is in use by a room')
  await rules.update((current) => current.filter((rule) => rule.id !== id))
}

export async function isRuleInUse(id: string): Promise<boolean> {
  const rooms = await readMyCopilots()
  return rooms.some((room) => room.activeRuleId === id)
}

export async function getActiveRuleForRoom(roomId: string): Promise<CustomRule> {
  const room = (await readMyCopilots()).find((copilot) => copilot.id === roomId)
  return (room?.activeRuleId ? await getRule(room.activeRuleId) : undefined) ?? DEFAULT_RULE
}
