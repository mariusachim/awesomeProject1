import { fireEvent, render } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App.tsx'

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
})

const line = (c: HTMLElement) => c.querySelector('.overlay-resume.hint-keys') as HTMLElement
const pausedGame = () => {
  const view = render(<App />)
  fireEvent.keyDown(window, { key: 'ArrowRight' })
  fireEvent.keyDown(window, { key: 'p' })
  return view.container
}

test('Esc while paused pulses the resume line and the game stays paused', () => {
  // given
  const c = pausedGame()
  expect(line(c).className).not.toContain('resume-nudge')

  // when
  fireEvent.keyDown(window, { key: 'Escape' })

  // then
  expect(line(c).className).toContain('resume-nudge')
  expect(c.querySelector('.overlay-resume')).not.toBeNull()
})

test('a second Esc replays the pulse on a fresh element', () => {
  // given
  const c = pausedGame()
  fireEvent.keyDown(window, { key: 'Escape' })
  const first = line(c)

  // when
  fireEvent.keyDown(window, { key: 'Escape' })

  // then
  expect(line(c)).not.toBe(first)
  expect(line(c).className).toContain('resume-nudge')
})

test('P resumes without a pulse, and a later pause starts clean', () => {
  // given
  const c = pausedGame()
  fireEvent.keyDown(window, { key: 'Escape' })

  // when
  fireEvent.keyDown(window, { key: 'p' })
  fireEvent.keyDown(window, { key: 'p' })

  // then
  expect(line(c).className).not.toContain('resume-nudge')
})
