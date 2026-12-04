import { fireEvent, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import App from './App.tsx'

test('the stats row is dimmed while paused and back to normal on resume', () => {
  // given
  render(<App />)
  fireEvent.keyDown(window, { key: 'ArrowUp' })
  const stats = screen.getByRole('group', { name: 'Game stats' })
  expect(stats.className).not.toContain('stats-paused')

  // when
  fireEvent.keyDown(window, { key: 'p' })

  // then
  expect(stats.className).toContain('stats-paused')
  fireEvent.keyDown(window, { key: 'p' })
  expect(stats.className).not.toContain('stats-paused')
})

test('the Score stat stays out of the dimming while paused', () => {
  // given
  render(<App />)
  fireEvent.keyDown(window, { key: 'ArrowUp' })

  // when
  fireEvent.keyDown(window, { key: 'p' })

  // then
  expect(screen.getByText('Score: 0').closest('p')!.className).toContain('stat-keep')
  expect(screen.getByText('Speed 1').closest('p')!.className).not.toContain('stat-keep')
})
