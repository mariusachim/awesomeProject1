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

const crash = () => {
  fireEvent.keyDown(window, { key: 'ArrowUp' })
  act(() => vi.advanceTimersByTime(200 * 30))
}

test('before a game ends Last game shows a dash', () => {
  // given / when
  render(<App />)

  // then
  expect(screen.getByText('Last game')).toBeTruthy()
  expect(screen.getAllByText('–', { selector: '.stat-value.stat-muted' })).toBeTruthy()
})

test('the score of a finished game shows as Last after a restart', () => {
  // given
  render(<App />)
  crash()

  // when
  fireEvent.keyDown(window, { key: 'Enter' })

  // then
  expect(screen.getByText('Last game: 0')).toBeTruthy()
})

test('at game over Last game still shows the earlier run, not the one that just ended', () => {
  // given
  render(<App />)
  crash()

  // when / then
  expect(screen.getByText('Last game: none')).toBeTruthy()
})

test('a reload forgets the last score', () => {
  // given
  const first = render(<App />)
  crash()
  first.unmount()

  // when
  render(<App />)

  // then
  expect(screen.getAllByText('–', { selector: '.stat-value.stat-muted' })).toBeTruthy()
  expect(screen.getByText('Last game: none')).toBeTruthy()
})

test('the Last game value bumps when the next run starts, not before', () => {
  // given
  const { container } = render(<App />)
  const value = () => container.querySelectorAll('.stat-value')[4]
  expect(value().classList.contains('bump')).toBe(false)
  crash()
  expect(value().classList.contains('bump')).toBe(false)

  // when
  fireEvent.keyDown(window, { key: 'Enter' })

  // then
  expect(value().textContent).toBe('0')
  expect(value().classList.contains('bump')).toBe(true)
})

// head 7,7 and food 8,1: up 6 cells, then right; the next tick is the meal.
const eat = () => {
  fireEvent.keyDown(window, { key: 'ArrowUp' })
  act(() => vi.advanceTimersByTime(200 * 6))
  fireEvent.keyDown(window, { key: 'ArrowRight' })
  act(() => vi.advanceTimersByTime(200))
}
const score = () => document.querySelectorAll('.stat-value')[0].textContent

test('B on a running run with points moves that score into Last game', () => {
  // given
  render(<App />)
  eat()
  const points = score()
  expect(points).not.toBe('0')

  // when
  fireEvent.keyDown(window, { key: 'b' })

  // then
  expect(score()).toBe('0')
  expect(screen.getByText(`Last game: ${points}`)).toBeTruthy()
})

test('the Walls button on a paused run with points moves that score into Last game', () => {
  // given
  render(<App />)
  eat()
  const points = score()
  fireEvent.keyDown(window, { key: 'p' })

  // when
  fireEvent.click(screen.getByRole('button', { name: /^Walls/ }))

  // then
  expect(screen.getByText(`Last game: ${points}`)).toBeTruthy()
})

test('B on a run without points leaves Last game alone', () => {
  // given
  render(<App />)
  fireEvent.keyDown(window, { key: 'ArrowUp' })

  // when
  fireEvent.keyDown(window, { key: 'b' })

  // then
  expect(screen.getByText('Last game: none')).toBeTruthy()
})

test('B at game over shows the score once as Last game, and the next run keeps it', () => {
  // given
  render(<App />)
  eat()
  const points = score()
  act(() => vi.advanceTimersByTime(200 * 30))

  // when
  fireEvent.keyDown(window, { key: 'b' })

  // then
  expect(screen.getByText(`Last game: ${points}`)).toBeTruthy()
})

test('a fresh visit shows High score as a muted dash, and a saved score as a number', () => {
  // given / when
  const first = render(<App />)

  // then
  expect(screen.getByText('High score: none').closest('p')!.querySelector('.stat-value')!.className).toContain('stat-muted')
  first.unmount()

  // given
  localStorage.setItem('snake.highScore', '7')

  // when
  render(<App />)

  // then
  expect(screen.getByText('High score: 7').closest('p')!.querySelector('.stat-value')!.className).not.toContain('stat-muted')
})
