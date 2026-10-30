import { getDefaultStore } from 'jotai'
import { atomWithStorage } from 'jotai/utils'
import storage from '@/storage'

/**
 * An `atomWithStorage` that also keeps its current value in a module-level mirror.
 * The atom only touches storage once a React component subscribes, so non-React
 * callers resolving a session's memory scope read the mirror to see UI edits
 * while their persistence is still pending.
 */
export function createMirroredListAtom<T>(
  key: string,
  write: (value: T[]) => Promise<void>,
  remove: () => Promise<void>,
  parse?: (value: unknown) => T[]
) {
  let current: T[] | undefined
  let pendingRead: Promise<T[]> | undefined
  let replacingFromStorage = false

  /** Load the persisted list once; a write landing meanwhile is newer and wins. */
  const read = (storageKey: string = key, initialValue: T[] = []): Promise<T[]> => {
    if (current !== undefined) return Promise.resolve(current)
    pendingRead ??= storage
      .getItem<unknown>(storageKey, initialValue, { persistInitialValue: true })
      .then((stored) => {
        if (current === undefined) current = parse ? parse(stored) : (stored as T[])
        return current
      })
      .finally(() => {
        pendingRead = undefined
      })
    return pendingRead
  }

  const listAtom = atomWithStorage<T[]>(key, [], {
    getItem: read,
    setItem(_storageKey: string, value: T[]): Promise<void> {
      current = value
      if (replacingFromStorage) return Promise.resolve()
      return write(value)
    },
    removeItem(): Promise<void> {
      current = []
      return remove()
    },
  })

  const update = (updater: (items: T[]) => T[]): Promise<void> => {
    const store = getDefaultStore()
    if (current !== undefined) return store.set(listAtom, updater(current))
    // One hydration read resolves for every mutation waiting on it, so build on the
    // mirror rather than that shared value: otherwise the second mutation restarts
    // from the pre-hydration list and drops the first.
    return read().then((items) => store.set(listAtom, updater(current ?? items)))
  }

  const reload = async (): Promise<T[]> => {
    await pendingRead?.catch(() => undefined)
    current = undefined
    const value = await read()
    replacingFromStorage = true
    try {
      await getDefaultStore().set(listAtom, value)
    } finally {
      replacingFromStorage = false
    }
    return value
  }
  return { atom: listAtom, read, update, reload, peek: () => current }
}

/** Keep preference writes durable and ordered. */
export function createMemoryPreferenceWriter<T>(write: (value: T[]) => Promise<void>): (value: T[]) => Promise<void> {
  let pending: Promise<void> = Promise.resolve()
  return (value) => {
    const written = pending.then(() => write(value))
    pending = written.catch(() => undefined)
    return written
  }
}
