import { act, fireEvent, render } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import App from './App.tsx'

const help = (c: HTMLElement) => c.querySelector('.help') as HTMLElement

test('the footer hints are quiet only while the snake runs', () => {
  // given
  const { container } = render(<App />)
  expect(help(container).className).not.toContain('help-quiet')

  // when
  fireEvent.keyDown(window, { key: 'ArrowUp' })

  // then
  expect(help(container).className).toContain('help-quiet')
  fireEvent.keyDown(window, { key: 'p' })
  expect(help(container).className).not.toContain('help-quiet')
  fireEvent.keyDown(window, { key: ' ' })
  expect(help(container).className).toContain('help-quiet')
})

test('the footer is not quiet while the colour name shows', () => {
  // given
  const { container } = render(<App />)
  fireEvent.keyDown(window, { key: 'ArrowUp' })

  // when
  fireEvent.keyDown(window, { key: 'c' })

  // then
  expect(help(container).className).not.toContain('help-quiet')
})

test('after game over the footer does not name the restart key again (#852)', () => {
  // given
  vi.useFakeTimers()
  const { container } = render(<App />)
  expect(help(container).textContent).toContain('Esc also pauses')

  // when
  fireEvent.keyDown(window, { key: 'ArrowUp' })
  act(() => vi.advanceTimersByTime(200 * 30))

  // then
  vi.useRealTimers()
  expect(help(container).textContent).not.toMatch(/paus/i)
  expect(help(container).textContent).not.toContain('restarts')
})

test('after game over the empty restart row keeps the footer two lines high (#835)', () => {
  // given
  vi.useFakeTimers()
  const { container } = render(<App />)

  // when
  fireEvent.keyDown(window, { key: 'ArrowUp' })
  act(() => vi.advanceTimersByTime(200 * 30))

  // then
  vi.useRealTimers()
  expect(help(container).querySelector('.hint-restart-keys')?.textContent).toBe('\u00a0')
})

test('while paused the footer names the resume keys, not pausing', () => {
  // given
  const { container } = render(<App />)
  fireEvent.keyDown(window, { key: 'ArrowUp' })

  // when
  fireEvent.keyDown(window, { key: 'p' })

  // then
  expect(help(container).textContent).not.toMatch(/paus/i)
  expect(help(container).textContent).toContain('Space or P resumes · R restarts')
})

test('while paused the footer marks all lines but the resume line to dim (#914)', () => {
  // given
  const { container } = render(<App />)
  fireEvent.keyDown(window, { key: 'ArrowUp' })
  expect(help(container).className).not.toContain('help-paused')

  // when
  fireEvent.keyDown(window, { key: 'p' })

  // then
  expect(help(container).className).toContain('help-paused')
  expect(help(container).querySelector('.hint-restart-keys')?.textContent).toContain('resumes')
  fireEvent.keyDown(window, { key: ' ' })
  expect(help(container).className).not.toContain('help-paused')
})
