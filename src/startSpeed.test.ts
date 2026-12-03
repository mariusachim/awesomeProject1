import { afterEach, expect, test, vi } from 'vitest'
import { tickMs } from './game.ts'
import { KEY, levelOf, loadStart, nextStart, paced, meterFill, parseStart, speedFill, saveStart } from './startSpeed.ts'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

test.each([[null, 'normal'], ['', 'normal'], ['FAST', 'normal'], ['slow', 'slow'], ['fast', 'fast'], ['normal', 'normal']])(
  'parses %j as %s',
  (raw, expected) => {
    // when / then
    expect(parseStart(raw)).toBe(expected)
  },
)

test('the button cycles normal, fast, slow', () => {
  // when / then
  expect([nextStart('normal'), nextStart('fast'), nextStart('slow')]).toEqual(['fast', 'slow', 'normal'])
})

test('fast is quicker and higher than normal, slow is slower', () => {
  // when / then
  expect(tickMs(paced(0, 'fast'))).toBeLessThan(tickMs(paced(0, 'normal')))
  expect(tickMs(paced(0, 'slow'))).toBeGreaterThan(tickMs(paced(0, 'normal')))
  expect(levelOf(0, 'fast')).toBeGreaterThan(levelOf(0, 'normal') as number)
  expect(levelOf(0, 'slow')).toBe(1)
})

test('saves and loads the start speed', () => {
  // given
  saveStart('fast')

  // when / then
  expect(loadStart()).toBe('fast')
  expect(localStorage.getItem(KEY)).toBe('fast')
})

test('a blocked storage reads normal and does not throw', () => {
  // given
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked') })
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked') })

  // when / then
  expect(loadStart()).toBe('normal')
  expect(() => saveStart('slow')).not.toThrow()
})

test('speedFill is mostly empty at level 1, grows with the level and is full at MAX', () => {
  // given
  const levels = [1, 2, 'MAX' as const]

  // when
  const [first, second, max] = levels.map(speedFill)

  // then
  expect(first).toBeLessThan(0.2)
  expect(second).toBeGreaterThan(first)
  expect(max).toBe(1)
})

test('meterFill shows a slow start as half of the first segment and keeps the other starts', () => {
  // given
  const full = speedFill(1)

  // when / then
  expect(meterFill(0, 'slow')).toBeCloseTo(full / 2)
  expect(meterFill(5, 'slow')).toBeCloseTo(full)
  expect(meterFill(0, 'normal')).toBeCloseTo(full)
  expect(meterFill(0, 'fast')).toBe(speedFill(levelOf(0, 'fast')))
  expect(meterFill(40, 'slow')).toBe(speedFill(levelOf(40, 'slow')))
})
