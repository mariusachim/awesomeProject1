import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App.tsx'

afterEach(() => {
  localStorage.clear()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

test('Pause, Walls and Mute show their keys, announced once through aria-keyshortcuts', () => {
  // when
  render(<App />)

  // then
  const keys = [
    ['Pause', 'P'],
    ['Walls: on', 'B'],
    ['Sound: on', 'M'],
  ]
  for (const [name, key] of keys) {
    const button = screen.getByRole('button', { name })
    expect(button.getAttribute('aria-keyshortcuts')).toBe(key)
    expect(button.querySelector('kbd')?.textContent).toBe(key)
  }
})

test('after game over the Restart button shows the R key, named Restart', () => {
  // given
  vi.useFakeTimers()
  vi.spyOn(Math, 'random').mockReturnValue(0)
  render(<App />)
  fireEvent.keyDown(window, { key: 'ArrowRight' })

  // when
  act(() => {
    vi.advanceTimersByTime(2000)
  })

  // then
  const restart = screen.getByRole('button', { name: 'Restart' })
  expect(restart.querySelector('kbd')?.textContent).toBe('R')
  expect(restart.getAttribute('aria-keyshortcuts')).toBe('R')
})

test('the footer names the P, R, B and M keys on two short lines for a narrow window, hidden from screen readers', () => {
  // when
  const { container } = render(<App />)

  // then
  const lines = [...container.querySelectorAll('.help .hint-narrow-keys')]
  expect(lines.map((l) => l.textContent)).toEqual(['P or Esc pauses · R restarts', 'B walls · M mute'])
  expect(lines.flatMap((l) => [...l.querySelectorAll('kbd')].map((k) => k.textContent))).toEqual(['P', 'Esc', 'R', 'B', 'M'])
  expect(lines.every((l) => l.closest('[aria-hidden="true"]') !== null)).toBe(true)
})

test('the footer names Esc and R on a desktop row of its own, hidden from screen readers', () => {
  // when
  const { container } = render(<App />)

  // then
  const row = container.querySelector('.help .hint-desktop-keys')
  expect(row?.textContent).toBe('Esc also pauses · R restarts')
  expect([...(row?.querySelectorAll('kbd') ?? [])].map((k) => k.textContent)).toEqual(['Esc', 'R'])
  expect(row?.closest('[aria-hidden="true"]')).not.toBeNull()
})
