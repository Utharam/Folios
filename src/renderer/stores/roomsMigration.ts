import { UNSORTED_ROOM_ID, UNSORTED_ROOM_NAME } from '@shared/folios'
import storage from '@/storage'
import { nonSessionStorageKey } from '@/storage/non-session-key'
import { addOrUpdateMyCopilot, readMyCopilots } from './memoryRuntime'
import { addOrUpdateRule, DEFAULT_RULE_ID, readRules } from './rulesStore'

export const FOLIOS_MIGRATION_KEY = 'folios-migration-v1'

/**
 * One-time migration from legacy per-copilot system prompts into shared Folios
 * rules and rooms. It only adds rule and room data beside the existing copilots:
 * sessions, messages, and memories are never touched, so the migration stays
 * safe to re-run (the flag short-circuits, and every step is idempotent).
 */
export async function migrateToFolios(): Promise<void> {
  if (await storage.getItem<boolean>(nonSessionStorageKey(FOLIOS_MIGRATION_KEY), false)) return

  // Seed the built-in rule before pointing rooms at it.
  await readRules()

  for (const copilot of await readMyCopilots()) {
    if (copilot.activeRuleId) continue
    if ((copilot.prompt ?? '').trim().length > 0) {
      const rule = await addOrUpdateRule({ id: `rule-${copilot.id}`, name: copilot.name, content: copilot.prompt })
      await addOrUpdateMyCopilot({ ...copilot, activeRuleId: rule.id })
    } else {
      await addOrUpdateMyCopilot({ ...copilot, activeRuleId: DEFAULT_RULE_ID })
    }
  }

  // Ensure the Unsorted room exists; a room a user already customized stays as is.
  if (!(await readMyCopilots()).some((room) => room.id === UNSORTED_ROOM_ID)) {
    await addOrUpdateMyCopilot({
      id: UNSORTED_ROOM_ID,
      name: UNSORTED_ROOM_NAME,
      prompt: '',
      activeRuleId: DEFAULT_RULE_ID,
    })
  }

  await storage.setItemNow(nonSessionStorageKey(FOLIOS_MIGRATION_KEY), true)
}
