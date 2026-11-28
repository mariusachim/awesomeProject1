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
  const tip = 'Steer to the apple to score your first point.'
  expect(container.querySelectorAll(`.overlay-detail[data-text="${tip}"]`)).toHaveLength(1)
  expect(screen.getByRole('alert').textContent).toContain(tip)
})
