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

test('a zero-score wall crash shows the first-apple tip once and announces it', () => {
  // given
  const { container } = render(<App />)

  // when
  fireEvent.keyDown(window, { key: 'ArrowUp' })
  act(() => vi.advanceTimersByTime(200 * 30))

  // then
  const tip = 'Eat an apple to score.'
  expect(container.querySelectorAll('.tip-swatch[aria-hidden="true"]')).toHaveLength(1)
  expect(screen.getByRole('alert').textContent).toContain(tip)
})

test('the zero-score tip swatch is the golden apple when the board food is golden', () => {
  // given: the first roll places the food, the second makes it golden
  vi.spyOn(Math, 'random').mockReturnValueOnce(0).mockReturnValueOnce(0.95).mockReturnValue(0)
  const { container } = render(<App />)

  // when
  fireEvent.keyDown(window, { key: 'ArrowUp' })
  act(() => vi.advanceTimersByTime(200 * 30))

  // then
  const swatch = container.querySelector('.tip-swatch') as HTMLElement
  expect(swatch.className).toContain('golden-glow')
  expect(screen.getByRole('alert').textContent).toContain('Eat an apple to score.')
})
