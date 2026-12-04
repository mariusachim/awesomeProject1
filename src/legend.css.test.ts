import { expect, test } from 'vitest'
import css from './index.css?raw'

test('the phone legend can wrap, so it stays inside the capped paused panel (#764)', () => {
  // given
  const legendBlock = css.match(/@media \(max-width: 600px\) \{\s*\.legend \{[^}]*\}/)?.[0]
  // when / then
  expect(legendBlock).toBeTruthy()
  expect(legendBlock).not.toContain('white-space')
})

test('the phone legend text and swatches are 14 px, the page minimum (#792)', () => {
  // given
  const phone = css.match(/@media \(max-width: 600px\) \{\s*\.legend \{[\s\S]*?\.legend-swatch \{[^}]*\}/)?.[0]
  // when / then
  expect(phone).toMatch(/font-size: 0\.875rem/)
  expect(phone).toMatch(/width: 0\.875rem;\s*height: 0\.875rem/)
})
