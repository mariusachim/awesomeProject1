import { expect, it } from 'vitest'
import css from './index.css?raw'

it('a disabled button has a 1px border like the enabled ones, and the padding keeps its size', () => {
  // given
  const rule = /^button:disabled\s*\{([^}]*)\}/m.exec(css)?.[1] ?? ''

  // when
  const border = /border:\s*([^;]+);/.exec(rule)?.[1]
  const padding = /padding:\s*([^;]+);/.exec(rule)?.[1]

  // then
  expect(border).toBe('1px solid #4a4a4a')
  expect(padding).toBe('11px 21px')
})
