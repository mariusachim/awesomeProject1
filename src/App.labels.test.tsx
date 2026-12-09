import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import App from './App.tsx'

test('the board names the snake head and the red apple for screen readers', () => {
  // given
  vi.spyOn(Math, 'random').mockReturnValue(0)
  render(<App />)

  // when
  const head = screen.getByRole('img', { name: 'Snake head' })
  const apple = screen.getByRole('img', { name: 'Apple, grows the snake' })

  // then
  expect(head.getAttribute('data-testid')).toBe('head')
  expect(apple.getAttribute('data-testid')).toBe('food')
})

test('a golden apple keeps its own name', () => {
  // given
  vi.spyOn(Math, 'random').mockReturnValue(0.999)
  render(<App />)

  // when / then
  expect(screen.getByRole('img', { name: 'Golden apple' })).toBeTruthy()
})
