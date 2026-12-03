import { expect, test } from 'vitest'
import css from './index.css?raw'

test('the phone legend can wrap, so it stays inside the capped paused panel (#764)', () => {
  // given
  const legendBlock = css.match(/@media \(max-width: 600px\) \{\s*\.legend \{[^}]*\}/)?.[0]
  // when / then
  expect(legendBlock).toBeTruthy()
  expect(legendBlock).not.toContain('white-space')
})
