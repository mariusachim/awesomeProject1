import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'

const reduced = (matches: boolean) => vi.stubGlobal('matchMedia', () => ({ matches }))

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(Math, 'random').mockReturnValue(0)
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  localStorage.clear()
})

const key = (k: string) => fireEvent.keyDown(window, { key: k })
const tick = (ms = 200) => act(() => vi.advanceTimersByTime(ms))
const drawn = () => document.querySelector('.overlay-score')?.getAttribute('data-text')
// head 7,7 and food 8,1: one meal, then up into the wall.
const crashWithOne = () => {
  key('ArrowUp')
  for (let i = 0; i < 6; i++) tick()
  key('ArrowRight')
  tick()
  key('ArrowUp')
  while (!drawn()) tick()
}

test('the drawn score counts up from 0 and rests at the final score within 300 ms', () => {
  // given
  reduced(false)
  render(<App />)

  // when
  crashWithOne()

  // then
  expect(drawn()).toBe('Final score: 0')
  for (let i = 0; i < 8; i++) tick(37) // each step renders, as in a browser
  expect(drawn()).toBe('Final score: 1')
})

test('the screen reader text is final from the first frame', () => {
  // given
  reduced(false)
  render(<App />)

  // when
  crashWithOne()

  // then
  expect(screen.getByText('Final score: 1')).toBeTruthy()
})

test('reduced motion shows the final score at once', () => {
  // given
  reduced(true)
  render(<App />)

  // when
  crashWithOne()

  // then
  expect(drawn()).toBe('Final score: 1')
})

test('a score of 0 has no count', () => {
  // given
  reduced(false)
  render(<App />)

  // when
  key('ArrowUp')
  while (!drawn()) tick()

  // then
  expect(drawn()).toBe('Final score: 0')
})
