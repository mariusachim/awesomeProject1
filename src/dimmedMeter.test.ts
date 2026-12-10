import { expect, it } from 'vitest'
import css from './index.css?raw'

const lin = (c: number) => ((c / 255 + 0.055) / 1.055) ** 2.4
const lum = (v: number) => lin(v) // grey only

it('the speed meter track keeps 3:1 against the board once the stats dim', () => {
  // given
  const rule = /\.stats-paused \.stat-meter,\s*\.stats-record \.stat-meter\s*\{([^}]*)\}/.exec(css)?.[1] ?? ''
  const track = parseInt(/background:\s*#([0-9a-f]{2})/i.exec(rule)?.[1] ?? '00', 16)
  const dim = Number(/\.stats-paused \.stat:not\(\.stat-keep\),[^{]*\{[^}]*opacity:\s*([\d.]+)/.exec(css)?.[1])

  // when
  const blended = dim * track + (1 - dim) * 0x16
  const ratio = (lum(blended) + 0.05) / (lum(0x16) + 0.05)

  // then
  expect(ratio).toBeGreaterThanOrEqual(3)
})
