import { act, fireEvent, render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import App from './App.tsx'

test('at Length 2 the last cell is the narrow tail and the cell before it is a full body cell', () => {
  // given
  vi.useFakeTimers()
  vi.spyOn(Math, 'random').mockReturnValue(0)
  render(<App />)
  const tick = (n: number) => { for (let i = 0; i < n; i++) act(() => vi.advanceTimersByTime(200)) }
  fireEvent.keyDown(window, { key: 'ArrowUp' })
  tick(6)
  fireEvent.keyDown(window, { key: 'ArrowRight' })

  // when
  tick(1)
  const body = screen.getAllByTestId('snake') as HTMLElement[]
  vi.useRealTimers()
  vi.restoreAllMocks()

  // then
  const tail = body[body.length - 1]
  expect(tail.style.transform).toMatch(/scale[XY]\(0.72\)/)
  expect(body[0].style.transform).toBe('')
  expect(body[0].style.borderRadius).toBe('30%')
})

test('at Length 1 both cells behind the head are narrow', () => {
  // given
  render(<App />)

  // when
  const body = screen.getAllByTestId('snake') as HTMLElement[]

  // then
  expect(body).toHaveLength(2)
  expect(body.map((b) => b.style.transform)).toEqual(['scaleY(0.72)', 'scaleY(0.72)'])
})
