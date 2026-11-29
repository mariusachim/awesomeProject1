import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'

beforeEach(() => vi.useFakeTimers())
afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const size = () => parseFloat(screen.getByTestId('shrink-ring').style.width)

test('the shrink fruit ring is in its colour, hidden from readers, and shrinks each move', () => {
  // given: a meal one cell ahead, then a high roll that places a shrink fruit
  vi.spyOn(Math, 'random').mockReturnValueOnce(49.5 / 105).mockReturnValue(0.99)
  render(<App />)
  fireEvent.keyDown(window, { key: 'ArrowRight' })
  act(() => vi.advanceTimersByTime(200))
  const ring = screen.getByTestId('shrink-ring')
  const full = size()

  // when
  act(() => vi.advanceTimersByTime(200))

  // then
  expect(ring.getAttribute('aria-hidden')).toBe('true')
  expect(ring.style.borderColor).toBe('rgb(51, 153, 255)')
  expect(size()).toBeLessThan(full)
  expect(screen.queryByTestId('bonus-ring')).toBeNull()
  expect(screen.queryByTestId('food-ring')).toBeNull()
})
