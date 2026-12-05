import { fireEvent, render, screen } from '@testing-library/react'
import { act } from 'react'
import { afterEach, expect, test, vi } from 'vitest'
import App from './App.tsx'
import { KEY, SKINS, type Skin } from './skin.ts'

afterEach(() => localStorage.clear())

const bg = (id: string) => (screen.getAllByTestId(id)[0] as HTMLElement).style.background
const press = () => fireEvent.keyDown(window, { key: 'c' })
// The browser normalises colours, so compare through an element.
function css(colour: string) {
  const el = document.createElement('div')
  el.style.background = colour
  return el.style.background
}
const head = (n: Skin) => css(SKINS[n].head)
const body = (n: Skin) => css(SKINS[n].body)

test('C cycles the colours and wraps to green', () => {
  // given
  render(<App />)
  const seen = [bg('head')]

  // when
  for (let i = 0; i < 4; i++) {
    press()
    seen.push(bg('head'))
  }

  // then
  expect(seen).toEqual((['green', 'blue', 'purple', 'orange', 'green'] as Skin[]).map(head))
})

test('the body and the head outline follow the colour', () => {
  // given
  render(<App />)

  // when
  press()

  // then
  expect(bg('snake')).toBe(body('blue'))
  expect(screen.getByTestId('head').style.outline).toContain('2px solid')
})

test('the colour is remembered after a reload', () => {
  // given
  const first = render(<App />)
  press()
  first.unmount()

  // when
  render(<App />)

  // then
  expect(localStorage.getItem(KEY)).toBe('blue')
  expect(bg('head')).toBe(head('blue'))
})

test('an unknown stored value gives green', () => {
  // given
  localStorage.setItem(KEY, 'pink')

  // when
  render(<App />)

  // then
  expect(bg('head')).toBe(head('green'))
})

test('C does not start or change the game', () => {
  // given
  render(<App />)
  const before = screen.getByTestId('board-overlay').textContent

  // when
  press()

  // then
  expect(screen.getByText('Press an arrow key or WASD to start')).toBeTruthy()
  expect(screen.getByTestId('board-overlay').textContent).toBe(before)
})

const HELP = 'Arrows or WASD move, C changes the snake colour, swipe on the board to turn'

test('the help text mentions the C key', () => {
  // when
  render(<App />)

  // then
  expect(screen.getByText(HELP)).toBeTruthy()
})

test('the footer names the move keys before the C key, once for a screen reader', () => {
  // when
  const { container } = render(<App />)

  // then
  expect(container.querySelector('.help')?.textContent).toBe(HELP + 'Arrows or WASD moveC changes the snake colourEsc also pauses · R restartsP or Esc pauses · R restartsB walls · M muteSwipe on the board to turn')
  expect(container.querySelector('.help [aria-hidden="true"]')?.classList.contains('hint-keys')).toBe(true)
})

test('the footer carries the swipe hint, hidden from a screen reader', () => {
  // when
  const { container } = render(<App />)

  // then
  const hint = container.querySelector('.help .hint-touch')
  expect(hint?.textContent).toBe('Swipe on the board to turn')
  expect(hint?.getAttribute('aria-hidden')).toBe('true')
})

test('the C hint shows the key as a badge', () => {
  // when
  const { container } = render(<App />)

  // then
  const badge = [...container.querySelectorAll('.help kbd')][2]
  expect(badge?.textContent).toBe('C')
  expect(badge?.closest('[aria-hidden="true"]')).toBeTruthy()
})

const DEFAULT = 'Arrows or WASD moveC changes the snake colourEsc also pauses · R restartsP or Esc pauses · R restartsB walls · M mute'
const visible = (c: HTMLElement) => c.querySelector('.help [aria-hidden="true"]')?.textContent

test('C names the new colour in the hint and the status region, then the hint returns', () => {
  // given
  vi.useFakeTimers()
  const { container } = render(<App />)

  // when
  press()

  // then
  expect(visible(container)).toBe('Snake colour: blue')
  expect(screen.getByText('Snake colour: blue', { selector: '[role="status"]' })).toBeTruthy()

  // when
  act(() => void vi.advanceTimersByTime(1500))

  // then
  expect(visible(container)).toBe(DEFAULT)
  vi.useRealTimers()
})

test('quick presses show the latest name until 1.5 s after the last press', () => {
  // given
  vi.useFakeTimers()
  const { container } = render(<App />)

  // when
  press()
  act(() => void vi.advanceTimersByTime(1000))
  press()
  press()
  act(() => void vi.advanceTimersByTime(1499))

  // then
  expect(visible(container)).toBe('Snake colour: orange')

  // when
  act(() => void vi.advanceTimersByTime(1))

  // then
  expect(visible(container)).toBe(DEFAULT)
  vi.useRealTimers()
})

test('the footer swatch shows the head colour, hidden from screen readers', () => {
  // given
  render(<App />)
  const swatch = () => screen.getByTestId('skin-swatch')
  const first = swatch().style.background

  // when
  press()

  // then
  expect(first).toBe(head('green'))
  expect(swatch().style.background).toBe(head('blue'))
  expect(swatch().getAttribute('aria-hidden')).toBe('true')
})

test('the footer swatch pulses on each C press and restarts on the next', () => {
  // given
  render(<App />)
  const before = screen.getByTestId('skin-swatch')

  // when
  press()
  const first = screen.getByTestId('skin-swatch')
  press()
  const second = screen.getByTestId('skin-swatch')

  // then
  expect(before.classList.contains('pulse')).toBe(false)
  expect(first.classList.contains('pulse')).toBe(true)
  expect(second.classList.contains('pulse')).toBe(true)
  expect(second).not.toBe(first)
})

test('the footer swatch sits directly after the C key, not after Arrows', () => {
  // given
  const { container } = render(<App />)

  // when
  const swatch = screen.getByTestId('skin-swatch')

  // then
  expect(swatch.previousElementSibling?.textContent).toBe('C')
  expect(container.querySelector('.hint-idea:first-child [data-testid="skin-swatch"]')).toBeNull()
})
