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

test('the phone game over heading stays on one line and the panel widens to fit it (#794)', () => {
  // given
  const phone = css.match(/@media \(max-width: 600px\) \{[\s\S]*?\.board-overlay:not\(\.board-overlay-under\) \.overlay-panel\[data-heading\]::before \{[^}]*\}/)?.[0]
  // when / then
  expect(phone).toContain('white-space: nowrap')
})

test('the "/ 13" speed text stays on one line (#813)', () => {
  // given
  const rule = css.match(/\n\.stat-max \{[^}]*\}/)?.[0]
  // when / then
  expect(rule).toContain('white-space: nowrap')
})

test('the phone stats row draws a hairline between neighbouring columns, not on desktop (#831)', () => {
  // given
  const phone = css.match(/@media \(max-width: 600px\) \{\s*\.stats \{[\s\S]*?\n\}/)?.[0]
  // when / then
  expect(phone).toMatch(/\.stat \+ \.stat::before \{[^}]*width: 1px/)
  expect(css.match(/\n\.stat \+ \.stat::before/)).toBeNull()
})

test('the desktop Walls and Sound buttons stack name over value, so the badge and icon stay inside (#859)', () => {
  // given
  const desktop = css.match(/@media \(min-width: 600px\) \{[\s\S]*?\.controls \.mode-name,\s*\.controls \.mode-value \{[^}]*\}/)?.[0]
  // when / then
  expect(desktop).toContain('display: block')
})

test('the desktop Walls and Sound buttons centre the name and value on one axis (#861)', () => {
  // given
  const block = css.match(/\.controls \.walls-text,\s*\.controls \.mode-text \{[^}]*\}/)?.[0]
  // when / then
  expect(block).toContain('text-align: center')
})

test('the desktop "/ 13" follows the level digits instead of sitting at the meter end (#865)', () => {
  // given
  const desktop = css.match(/@media \(min-width: 601px\) \{\s*\.stat-max \{[^}]*\}/)?.[0]
  // when / then
  expect(desktop).toContain('var(--digits')
})

test('the zero-score tip words draw their data-text beside the swatch (#887)', () => {
  // given
  const rule = css.match(/\.overlay-detail-swatch \.overlay-detail::after \{[^}]*\}/)?.[0]
  // when / then
  expect(rule).toContain('content: attr(data-text)')
  expect(rule).toContain('font-size: 1.2rem')
})

test('the desktop paused legend is a 2x2 grid, the start legend is not (#920)', () => {
  // given
  const desktop = css.match(/@media \(min-width: 601px\) \{\s*\.legend \{[\s\S]*?\n\}\n/)?.[0]
  // when
  const paused = desktop?.match(/\.legend-paused \{[^}]*\}/)?.[0]
  // then
  expect(paused).toContain('grid-template-columns: auto auto auto auto')
  expect(desktop).toContain('grid-template-columns: auto auto;')
})

test('below 380 px the stats labels are 12 px and the values need less room, so Last game is not cut (#922)', () => {
  // given
  const rule = css.match(/@media \(max-width: 380px\) \{[^@]*?\.stat-label \{[^}]*\}[^@]*?\.stat-value \{[^}]*\}/)?.[0]
  // when / then
  expect(rule).toMatch(/font-size: 0\.75rem/)
  expect(rule).toMatch(/min-width: 2ch/)
})

test('the golden apple ring grows to 3x over 450 ms, the red ring stays 2x over 300 ms (#941)', () => {
  // given
  const bonus = css.match(/\.eat-ring-bonus \{[^}]*\}/)?.[0]
  const keyframes = css.match(/@keyframes eat-ring-bonus \{[^}]*\{[^}]*\}\s*\}/)?.[0]
  // when / then
  expect(bonus).toContain('animation: eat-ring-bonus 450ms ease-out forwards')
  expect(keyframes).toContain('scale(3)')
  expect(css).toContain('animation: eat-ring 300ms ease-out forwards')
  expect(css).toContain('transform: scale(2)')
})
