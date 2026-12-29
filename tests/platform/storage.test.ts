import { readFileSync } from 'node:fs'
import { expect, it, vi } from 'vitest'
import { createStorage, importFile, SAVE_KEY } from '../../src/platform/storage'
import { newGame } from '../../src/rules/game'
import { encode } from '../../src/rules/save'

const memory = (start: Record<string, string> = {}) => {
  const data = new Map(Object.entries(start))
  return {
    data,
    getItem: vi.fn((k: string) => data.get(k) ?? null),
    setItem: vi.fn((k: string, v: string) => { data.set(k, v) }),
    removeItem: vi.fn((k: string) => { data.delete(k) }),
  } as unknown as Storage & { data: Map<string, string>; setItem: ReturnType<typeof vi.fn> }
}
const withPhoto = () => {
  const s = newGame(1)
  s.listings.push({ id: 'l', itemId: s.items[0]!.id, photo: 'data:big', photoScore: 1, tone: 'honest', title: 'x', price: 100, postedAt: 480, status: 'live', ships: false, again: false })
  return s
}

it('saves and loads', () => {
  const store = createStorage(memory()); const s = newGame(3)
  expect(store.works).toBe(true)
  expect(store.load()).toBeNull()
  expect(store.save(s)).toBe(true)
  expect(store.load()).toEqual(s)
  expect(store.loadProblem).toBeNull()
})

it('keeps running when the browser blocks storage', () => {
  const boom = () => { throw new DOMException('no', 'SecurityError') }
  const store = createStorage({ getItem: boom, setItem: boom, removeItem: boom } as unknown as Storage)
  expect(store.works).toBe(false)
  expect(store.save(newGame(1))).toBe(false)
  expect(store.load()).toBeNull()
  expect(() => store.clear()).not.toThrow()
})

it('retries without photos when storage is full', () => {
  const m = memory(); const store = createStorage(m)
  m.setItem.mockImplementationOnce(() => { throw new DOMException('full', 'QuotaExceededError') })
  const s = withPhoto()
  expect(store.save(s)).toBe(true)
  expect(store.load()!.listings[0]!.photo).toBeNull()
  expect(s.listings[0]!.photo).toBe('data:big')
})

it('copies an unreadable save aside before anything overwrites it', () => {
  const m = memory({ [SAVE_KEY]: '{oops' }); const store = createStorage(m)
  expect(store.load()).toBeNull()
  expect(store.loadProblem).toBe('corrupt')
  store.save(newGame(1))
  expect(m.data.get(`${SAVE_KEY}-broken`)).toBe('{oops')
})

it('leaves a save from a newer version alone', () => {
  const text = JSON.stringify({ ...JSON.parse(encode(newGame(1))), version: 9 })
  const m = memory({ [SAVE_KEY]: text }); const store = createStorage(m)
  expect(store.load()).toBeNull()
  expect(store.loadProblem).toBe('newer')
  expect(m.data.get(SAVE_KEY)).toBe(text)
  store.save(newGame(1))
  expect(m.data.get(`${SAVE_KEY}-broken`)).toBe(text)
})

it('reads a save file and rejects a bad one', async () => {
  const s = newGame(4)
  await expect(importFile(new File([encode(s)], 'a.json'))).resolves.toEqual(s)
  await expect(importFile(new File(['hello'], 'b.json'))).rejects.toThrow('That file is not a save from this game.')
})

it('notices when storage fills up later, and when there is room again', () => {
  const m = memory(); const store = createStorage(m)
  expect(store.works).toBe(true)
  m.setItem.mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError') })
  expect(store.save(newGame(1))).toBe(false); expect(store.works).toBe(false)
  m.setItem.mockImplementation((k: string, v: string) => { m.data.set(k, v) })
  expect(store.save(newGame(1))).toBe(true); expect(store.works).toBe(true)
})

it('keeps a spare of a save from an older version', () => {
  const m = memory(); const store = createStorage(m)
  const old = readFileSync('tests/fixtures/save-v1-booked.json', 'utf8')
  m.data.set('the-shed/save', old)
  expect(store.load()!.version).toBe(3)
  expect(m.data.get('the-shed/save-v1')).toBe(old)
})
