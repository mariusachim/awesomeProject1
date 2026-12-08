import { expect, it } from 'vitest'
import css from './index.css?raw'

const rule = (selector: string) =>
  new RegExp(`${selector.replace(/[.]/g, '\\.')}[^{}]*\\{([^}]*)\\}`).exec(css)?.[1] ?? ''

it('Walls and Sound share one grid: icon in column 1, name over value in column 2, badge in column 3', () => {
  // given
  const cols = [
    ['.controls .walls .edge-mark', '.controls .mute .sound-icon'],
    ['.controls .walls-text', '.controls .mute .mode-text'],
    ['.controls .walls kbd', '.controls .mute kbd'],
  ]

  // when
  const found = cols.map((pair, i) => pair.map((p) => new RegExp(`grid-column:\\s*${i + 1}\\b`).test(rule(p))))

  // then
  expect(found).toEqual([[true, true], [true, true], [true, true]])
})
