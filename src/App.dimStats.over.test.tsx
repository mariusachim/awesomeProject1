import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(Math, 'random').mockReturnValue(0)
})
afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const key = (k: string) => fireEvent.keyDown(window, { key: k })
const tick = (n: number) => act(() => vi.advanceTimersByTime(200 * n))
const stats = () => screen.getByRole('group', { name: 'Game stats' })

test('the stats row is dimmed at game over and back to normal on restart', () => {
  // given
  render(<App />)
  key('ArrowUp')
  expect(stats().className).not.toContain('stats-paused')

  // when
  tick(40)

  // then
  expect(stats().className).toContain('stats-paused')
  key('Enter')
  expect(stats().className).not.toContain('stats-paused')
})

test('on a new record the high score stat stays out of the dimming', () => {
  // given
  render(<App />)
  key('ArrowUp')
  tick(7)
  key('ArrowRight')

  // when
  tick(40)

  // then
  expect(stats().className).toContain('stats-record')
  expect(screen.getByText('High score: 1').closest('p')!.className).toContain('stat-keep')
})
