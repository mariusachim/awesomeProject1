import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { KEY } from './startSpeed.ts'

afterEach(() => {
  vi.useRealTimers()
  localStorage.clear()
})

const btn = (label: string) => screen.getByRole('button', { name: `Start speed: ${label}` })

test('a first visit reads Start speed: normal and the button cycles', () => {
  // given
  render(<App />)

  // when / then
  fireEvent.click(btn('normal'))
  expect(btn('fast')).toBeTruthy()
  fireEvent.click(btn('fast'))
  expect(btn('slow')).toBeTruthy()
  fireEvent.click(btn('slow'))
  expect(btn('normal')).toBeTruthy()
})

test('the choice is remembered on the next visit', () => {
  // given
  const first = render(<App />)
  fireEvent.click(btn('normal'))
  first.unmount()

  // when
  render(<App />)

  // then
  expect(btn('fast')).toBeTruthy()
})

test('a damaged saved value reads normal', () => {
  // given
  localStorage.setItem(KEY, 'warp')

  // when
  render(<App />)

  // then
  expect(btn('normal')).toBeTruthy()
})

test('fast shows a higher speed level once the game runs, and the button is disabled', () => {
  // given
  render(<App />)
  fireEvent.click(btn('normal'))

  // when
  fireEvent.keyDown(window, { key: 'ArrowUp' })

  // then
  expect(screen.getByText('Speed 6')).toBeTruthy()
  expect((screen.getByRole('button', { name: 'Started at: fast' }) as HTMLButtonElement).disabled).toBe(true)
})

test('the start panel shows no Start speed line, whatever the button says', () => {
  // given
  render(<App />)
  const line = () => Array.from(screen.getByTestId('board-overlay').querySelectorAll('[data-text]')).map((e) => e.getAttribute('data-text'))
  expect(line().some((t) => t?.startsWith('Start speed'))).toBe(false)

  // when
  fireEvent.click(btn('normal'))

  // then
  expect(line().some((t) => t?.startsWith('Start speed'))).toBe(false)
  expect(btn('fast')).toBeTruthy()
})

test('the button label reads Start speed over the value, and its name stays Start speed: normal', () => {
  // given
  render(<App />)

  // when
  const button = btn('normal')

  // then
  expect(button.textContent).toBe('Start speed: normal')
})

test('Walls and Speed keep their full text and put the value in its own element', () => {
  // given
  render(<App />)
  // when
  const walls = screen.getByRole('button', { name: 'Walls: solid' })
  // then
  expect(walls.textContent).toContain('Walls: solid')
  expect(walls.querySelector('.mode-value')?.textContent).toBe('solid')
  expect(screen.getByRole('button', { name: 'Start speed: normal' }).querySelector('.mode-value')?.textContent).toBe('normal')
})

test('a locked speed button says why, and the reason is gone on the start screen', () => {
  // given
  render(<App />)
  const reason = 'Pick the start speed before the first move or after game over'

  // when / then
  expect(btn('normal').getAttribute('title')).toBeNull()
  expect(btn('normal').getAttribute('aria-describedby')).toBeNull()
  fireEvent.keyDown(window, { key: 'ArrowRight' })
  const locked = screen.getByRole('button', { name: 'Started at: normal' })
  expect(locked.getAttribute('title')).toBe(reason)
  expect(locked).toHaveProperty('disabled', true)
  expect(screen.getByRole('button', { name: 'Started at: normal', description: reason })).toBeTruthy()
})

test('the button reads Start speed on the start screen and Started at once locked', () => {
  // given
  render(<App />)

  // when / then
  expect(btn('normal').textContent).toBe('Start speed: normal')
  fireEvent.keyDown(window, { key: 'ArrowRight' })
  expect(screen.getByRole('button', { name: 'Started at: normal' }).textContent).toBe('Started at: normal')
  fireEvent.keyDown(window, { key: 'p' })
  expect(screen.getByRole('button', { name: 'Started at: normal' })).toBeTruthy()
})

const crash = () => {
  fireEvent.keyDown(window, { key: 'ArrowRight' })
  act(() => vi.advanceTimersByTime(20000))
}

test('at game over the button is enabled, cycles, and the next run starts at the new speed', () => {
  // given
  vi.useFakeTimers()
  render(<App />)
  crash()
  const dead = screen.getByText(/^Speed \d+$/).textContent

  // when
  fireEvent.click(btn('normal'))

  // then
  expect(btn('fast')).toHaveProperty('disabled', false)
  expect(screen.getByText(dead!)).toBeTruthy()
  fireEvent.click(btn('fast'))
  expect(btn('slow')).toBeTruthy()
  fireEvent.click(btn('slow'))
  expect(btn('normal')).toBeTruthy()
  fireEvent.click(btn('normal'))
  fireEvent.keyDown(window, { key: 'r' })
  expect(screen.getByText('Speed 6')).toBeTruthy()
})

test('changing the speed at game over survives blocked storage', () => {
  // given
  vi.useFakeTimers()
  render(<App />)
  crash()
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('blocked')
  })

  // when / then
  expect(() => fireEvent.click(btn('normal'))).not.toThrow()
  expect(btn('fast')).toBeTruthy()
})

test('each press bumps the new value word once, and a fresh load does not', () => {
  // given
  render(<App />)
  const word = () => btn(screen.getByRole('button', { name: /Start speed/ }).getAttribute('aria-label')!.split(': ')[1]).querySelector('.mode-value')!
  expect(word().classList.contains('bump')).toBe(false)

  // when
  fireEvent.click(btn('normal'))

  // then
  expect(word().textContent).toBe('fast')
  expect(word().classList.contains('bump')).toBe(true)
})
