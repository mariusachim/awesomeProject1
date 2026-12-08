import { expect, it } from 'vitest'
import css from './index.css?raw'

const rule = (selector: string) =>
  new RegExp(`${selector.replace(/[.]/g, '\\.')}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? ''

it('the Sound button puts the icon, the value and the M badge on the row under the name', () => {
  // given
  const parts = ['.controls .mute .sound-icon', '.controls .mute .mode-value', '.controls .mute kbd']

  // when
  const rows = parts.map((p) => /grid-row:\s*2/.test(rule(p)))

  // then
  expect(rows).toEqual([true, true, true])
})
