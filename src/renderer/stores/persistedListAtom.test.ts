import { getDefaultStore } from 'jotai'
import { RESET } from 'jotai/utils'
import { beforeEach, describe, expect, test, vi } from 'vitest'

interface Item {
  id: string
}

const { getItem, removeItem, setItemNow, values } = vi.hoisted(() => ({
  getItem: vi.fn(),
  removeItem: vi.fn(),
  setItemNow: vi.fn(),
  values: new Map<string, unknown>(),
}))

vi.mock('@/storage', () => ({
  default: {
    getItem,
    removeItem,
    setItemNow,
  },
}))

import { createMemoryPreferenceWriter, createMirroredListAtom } from './persistedListAtom'

function item(id: string): Item {
  return { id }
}

function persist(value: Item[]): Promise<void> {
  return setItemNow('items', value)
}

function remove(): Promise<void> {
  return removeItem('items')
}

function deferred() {
  let resolve!: () => void
  const promise = new Promise<void>((finish) => {
    resolve = finish
  })
  return { promise, resolve }
}

function deferredValue<T>() {
  let resolve!: (value: T) => void
  const promise = new Promise<T>((finish) => {
    resolve = finish
  })
  return { promise, resolve }
}

beforeEach(() => {
  values.clear()
  getItem
    .mockReset()
    .mockImplementation((key: string, initialValue: unknown) =>
      Promise.resolve(values.has(key) ? values.get(key) : initialValue)
    )
  setItemNow.mockReset().mockImplementation((key: string, value: unknown) => {
    values.set(key, value)
    return Promise.resolve()
  })
  removeItem.mockReset().mockImplementation((key: string) => {
    values.delete(key)
    return Promise.resolve()
  })
})

describe('createMirroredListAtom', () => {
  test('reads the persisted list once and keeps the mirror current', async () => {
    values.set('items', [item('a')])
    const list = createMirroredListAtom<Item>('items', persist, remove)

    await expect(list.read()).resolves.toEqual([item('a')])
    await expect(list.read()).resolves.toEqual([item('a')])
    expect(getItem).toHaveBeenCalledTimes(1)
    expect(list.peek()).toEqual([item('a')])
  })

  test('parses the persisted value before exposing it', async () => {
    values.set('items', [{ id: 'a' }, null, { id: 2 }, { id: 'b' }])
    const list = createMirroredListAtom<Item>('items', persist, remove, (value) =>
      Array.isArray(value) ? value.filter((entry): entry is Item => typeof (entry as Item | null)?.id === 'string') : []
    )

    await expect(list.read()).resolves.toEqual([item('a'), item('b')])
  })

  test('keeps a write that lands while hydration is still reading', async () => {
    const finishRead = deferredValue<Item[]>()
    getItem.mockImplementationOnce(() => finishRead.promise)
    const list = createMirroredListAtom<Item>('items', persist, remove)

    const hydrating = list.read()
    await getDefaultStore().set(list.atom, [item('fresh')])
    finishRead.resolve([item('stale')])

    await expect(hydrating).resolves.toEqual([item('fresh')])
    expect(list.peek()).toEqual([item('fresh')])
  })

  test('serializes writes while updates read the live mirror', async () => {
    const firstWrite = deferred()
    const writes: string[][] = []
    const write = vi.fn(async (value: Item[]) => {
      writes.push(value.map((entry) => entry.id))
      if (writes.length === 1) await firstWrite.promise
    })
    const list = createMirroredListAtom<Item>('items', createMemoryPreferenceWriter(write), remove)

    const first = list.update((items) => [...items, item('a')])
    const second = list.update((items) => [...items, item('b')])

    await vi.waitFor(() => expect(writes).toEqual([['a']]))
    expect(list.peek()?.map((entry) => entry.id)).toEqual(['a', 'b'])

    firstWrite.resolve()
    await Promise.all([first, second])
    expect(writes).toEqual([['a'], ['a', 'b']])
  })

  test('reloads from storage without echoing the reload back to storage', async () => {
    values.set('items', [item('a')])
    const write = vi.fn(async () => {})
    const list = createMirroredListAtom<Item>('items', write, remove)
    await list.read()

    values.set('items', [item('b')])
    await expect(list.reload()).resolves.toEqual([item('b')])
    await expect(list.read()).resolves.toEqual([item('b')])
    expect(write).not.toHaveBeenCalled()
  })

  test('clearing the atom empties the mirror and removes the stored list', async () => {
    values.set('items', [item('a')])
    const list = createMirroredListAtom<Item>('items', persist, remove)
    await list.read()

    await getDefaultStore().set(list.atom, RESET)

    expect(list.peek()).toEqual([])
    expect(removeItem).toHaveBeenCalledTimes(1)
    expect(values.has('items')).toBe(false)
  })
})
