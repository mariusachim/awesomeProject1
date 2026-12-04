import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App.tsx'

beforeEach(() => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }))
})
afterEach(() => {
  vi.unstubAllGlobals()
  localStorage.clear()
})

const mark = () => screen.getByRole('button', { name: /^Walls/ }).querySelector('.edge-mark')

test('the Walls button draws a solid mark for on and a dashed one for off, hidden from screen readers', () => {
  // given
  render(<App />)

  // when / then
  expect(mark()?.getAttribute('aria-hidden')).toBe('true')
  expect(mark()?.classList.contains('edge-dashed')).toBe(false)

  // when
  fireEvent.click(screen.getByRole('button', { name: 'Walls: on' }))

  // then
  expect(mark()?.classList.contains('edge-dashed')).toBe(true)
  expect(screen.getByRole('button', { name: 'Walls: off' })).toBeTruthy()
})
