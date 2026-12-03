import { afterEach, expect, test, vi } from 'vitest'
import { KEY, SKINS, type Skin, bodyShade, loadSkin, nextSkin, parseSkin, saveSkin } from './skin.ts'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

test.each([
  [null, 'green'],
  ['', 'green'],
  ['red', 'green'],
  ['BLUE', 'green'],
  ['blue', 'blue'],
  ['purple', 'purple'],
  ['orange', 'orange'],
])('parses %j as %s', (raw, expected) => {
  // when / then
  expect(parseSkin(raw)).toBe(expected)
})

test('cycles through the list and wraps to the first', () => {
  // given
  const seen: Skin[] = ['green']

  // when
  for (let i = 0; i < 4; i++) seen.push(nextSkin(seen[i]))

  // then
  expect(seen).toEqual(['green', 'blue', 'purple', 'orange', 'green'])
})

test('every skin has its own body and a head outline apart from the head', () => {
  // when / then
  expect(new Set(Object.values(SKINS).map((s) => s.body)).size).toBe(4)
  for (const s of Object.values(SKINS)) {
    expect(s.head).not.toBe(s.body)
    expect(s.outline).not.toBe(s.head)
  }
})

test('the body shade keeps the base next to the head and fades to the floor at the tail', () => {
  // given
  const base = SKINS.green.body

  // when
  const first = bodyShade(base, 1, 6)
  const last = bodyShade(base, 5, 6)

  // then
  expect(first).toBe(base)
  expect(last).toBe('rgb(29, 145, 29)')
  expect(bodyShade(base, 3, 6)).not.toBe(first)
  expect(bodyShade(base, 9, 6)).toBe(last)
})

test('saves and loads a skin', () => {
  // given
  saveSkin('purple')

  // when / then
  expect(loadSkin()).toBe('purple')
  expect(localStorage.getItem(KEY)).toBe('purple')
})

test('loads green and does not throw when the storage is blocked', () => {
  // given
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
    throw new Error('denied')
  })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('denied')
  })

  // when / then
  expect(loadSkin()).toBe('green')
  expect(() => saveSkin('blue')).not.toThrow()
})

const lum = (rgb: number[]) => {
  const [r, g, b] = rgb.map((v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

test.each(Object.keys(SKINS) as Skin[])('the darkest %s snake cell keeps 3:1 on the lighter board cell', (skin) => {
  // given
  const board = lum([44, 44, 44])

  // when
  const tail = bodyShade(SKINS[skin].body, 9, 10).match(/\d+/g)!.map(Number)

  // then
  expect((lum(tail) + 0.05) / (board + 0.05)).toBeGreaterThanOrEqual(3)
})
