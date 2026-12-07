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

const key = (k: string) => fireEvent.keyDown(window, { key: k })
const eyeColor = () => screen.getAllByTestId('eye')[0].style.background

test('the head eyes are white on the crashed head and dark again after a restart', () => {
  // given
  render(<App />)
  key('ArrowUp')
  expect(eyeColor()).not.toBe('rgb(255, 255, 255)')

  // when
  act(() => vi.advanceTimersByTime(200 * 40))

  // then
  expect(screen.getAllByTestId('eye').length).toBeGreaterThan(0)
  expect(eyeColor()).toBe('rgb(255, 255, 255)')

  // when
  key('Enter')

  // then
  expect(eyeColor()).not.toBe('rgb(255, 255, 255)')
})

test('the board names the wall the snake hit, and drops it on restart', () => {
  // given
  render(<App />)
  key('ArrowUp')
  expect(screen.getByTestId('board').dataset.hitWall).toBeUndefined()

  // when
  act(() => vi.advanceTimersByTime(200 * 40))

  // then
  expect(screen.getByTestId('board').dataset.hitWall).toBe('up')

  // when
  key('Enter')

  // then
  expect(screen.getByTestId('board').dataset.hitWall).toBeUndefined()
})

test('a hidden bar marks the edge the head hit, only for a wall crash, and goes on restart', () => {
  // given
  render(<App />)
  key('ArrowUp')
  const bar = () => screen.getByTestId('board').querySelector('.hit-bar')
  expect(bar()).toBeNull()

  // when
  act(() => vi.advanceTimersByTime(200 * 40))

  // then
  expect(bar()?.getAttribute('aria-hidden')).toBe('true')
  expect(bar()?.getAttribute('data-side')).toBe('up')

  // when
  key('Enter')

  // then
  expect(bar()).toBeNull()
})
