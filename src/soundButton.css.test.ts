import { expect, it } from 'vitest'
import css from './index.css?raw'

// The desktop grid starts at its #877 comment; the phone grid (#883) comes earlier in the file.
const rule = (selector: string) =>
  new RegExp(`${selector.replace(/[.]/g, '\\.')}[^{}]*\\{([^}]*)\\}`).exec(css.slice(css.indexOf('(#877)')))?.[1] ?? ''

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

it('phone: the Walls dash and the Sound icon share the value line, before the value, under a centred name', () => {
  // given
  const phone = /@media \(max-width: 600px\) \{([\s\S]*?)\n\}\n/.exec(css)?.[1] ?? ''
  const phoneRule = (s: string) => new RegExp(`${s.replace(/[.]/g, '\\.')}[^{}]*\\{([^}]*)\\}`).exec(phone)?.[1] ?? ''

  // when
  const marks = ['.controls .walls .edge-mark', '.controls .mute .sound-icon'].map(phoneRule)
  const values = phoneRule('.controls .mode-value')
  const names = phoneRule('.controls .mode-name')

  // then
  expect(marks.map((m) => /grid-column:\s*1\b/.test(m) && /grid-row:\s*2\b/.test(m))).toEqual([true, true])
  expect(/grid-column:\s*2\b/.test(values) && /grid-row:\s*2\b/.test(values)).toBe(true)
  expect(/grid-column:\s*1\s*\/\s*-1/.test(names) && /text-align:\s*center/.test(names)).toBe(true)
})

it('desktop: the Walls and Sound values are bold, like the Start speed value (#912)', () => {
  // given
  const desktop = /@media \(min-width: 601px\) \{([\s\S]*?)\n\}\n/.exec(css)?.[1] ?? ''

  // when
  const bold = ['.walls', '.mute', '.start-speed'].map((b) =>
    new RegExp(`(^|[\\s,])\\${b} \\.mode-value[^{}]*\\{[^}]*font-weight:\\s*bold`).test(desktop),
  )

  // then
  expect(bold).toEqual([true, true, true])
})
