import { expect, test } from 'vitest'
import { tabTitle, tailShape, type Dir, type GameState, aheadCell, countdownCell, nearWall, foodKind, GOLDEN_CHANCE, isMilestone,trailAfter, formatTime,SHRINK_MOVES, SIZE, placeShrink, placeRock, mealPoints, cellShade, keyToDir, newGame, crashReason, crashTip, hitWall, hitBody, overlayEdge, dropTip, panelCoversFood, panelCoversRow, snakeAbovePanel, panelShift, pauseIfRunning, placeBonus, placeFood, speedLevel, step, tickMs, boostMs, togglePause, turn } from './game.ts'

const state = (over: Partial<GameState>): GameState => ({
  snake: [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }],
  dir: 'right',
  queue: [],
  food: { x: 10, y: 10 },
  score: 0,
  status: 'running',
  wrap: false,
  bonus: null,
  eaten: 0,
  meals: 0,
  apples: 0,
  streaks: 0,
  rocks: [],
  shrink: null,
  golden: false,
  sinceFood: null,
  gain: 0,
  ms: 0,
  hold: false,
  count: 0,
  ...over,
})

test.each([[0, '0:00'], [7999, '0:07'], [65000, '1:05'], [600000, '10:00']])('formatTime(%i) is %s', (ms, text) => {
  // when / then
  expect(formatTime(ms)).toBe(text)
})

test('a running step adds one tick to the time, also the step that ends the game', () => {
  // given
  const g = state({ ms: 100 })

  // when
  const next = step(g, () => 0)
  const dead = step(state({ ms: 100, snake: [{ x: 0, y: 5 }], dir: 'left' }), () => 0)

  // then
  expect(next.ms).toBe(100 + tickMs(0))
  expect(dead.status).toBe('over')
  expect(dead.ms).toBe(100 + tickMs(0))
})

test.each([state({ status: 'paused' }), state({ status: 'ready' }), state({ count: 2 })])('a step of a waiting game does not add time', (g) => {
  // when / then
  expect(step(g, () => 0).ms).toBe(0)
})

test('the food kind is golden below the golden chance and normal otherwise', () => {
  // when / then
  expect(foodKind(GOLDEN_CHANCE - 0.001)).toBe('golden')
  expect(foodKind(GOLDEN_CHANCE)).toBe('normal')
})

test('eating a golden apple scores 3 times a normal one and grows by one', () => {
  // given
  const game = state({ food: { x: 6, y: 5 }, golden: true })

  // when
  const next = step(game, () => 0.5)

  // then
  expect(next.score).toBe(3)
  expect(next.snake.length).toBe(4)
  expect(next.golden).toBe(false)
})

test('a golden apple on a streak scores 3 times the doubled value', () => {
  // given
  const game = state({ food: { x: 6, y: 5 }, golden: true, sinceFood: 2 })

  // when
  const next = step(game, () => 0.5)

  // then
  expect(next.score).toBe(6)
})

test('a new food is golden when the random number is below the golden chance', () => {
  // given
  const game = state({ food: { x: 6, y: 5 } })

  // when
  const next = step(game, () => 0.95)

  // then
  expect(next.golden).toBe(true)
  expect(newGame(() => 0.95).golden).toBe(true)
  expect(newGame(() => 0).golden).toBe(false)
})

test('new game has a short snake, score 0 and food off the snake', () => {
  // given
  const rand = () => 0

  // when
  const game = newGame(rand)

  // then
  expect(game.snake.length).toBe(3)
  expect(game.score).toBe(0)
  expect(game.status).toBe('running')
  expect(game.snake).not.toContainEqual(game.food)
})

test('food skips the snake cells', () => {
  // given
  const snake = [{ x: 0, y: 0 }, { x: 1, y: 0 }]

  // when
  const food = placeFood(snake, () => 0)

  // then
  expect(food).toEqual({ x: 2, y: 0 })
})

test('food picks the cell the random number points at', () => {
  // given
  const snake = [{ x: 0, y: 0 }]

  // when
  const food = placeFood(snake, () => 0.999)

  // then
  expect(food).toEqual({ x: SIZE - 1, y: SIZE - 1 })
})

test('snake moves one cell in its direction', () => {
  // given
  const game = state({})

  // when
  const next = step(game, () => 0)

  // then
  expect(next.snake).toEqual([{ x: 6, y: 5 }, { x: 5, y: 5 }, { x: 4, y: 5 }])
})

test.each([
  ['up', { x: 5, y: 4 }],
  ['down', { x: 5, y: 6 }],
] as const)('turn %s changes the direction of the next move', (dir, head) => {
  // given
  const game = state({})

  // when
  const next = step(turn(game, dir), () => 0)

  // then
  expect(next.snake[0]).toEqual(head)
})

test.each([
  ['right', 'left'],
  ['left', 'right'],
  ['up', 'down'],
  ['down', 'up'],
] as const)('moving %s ignores a turn to %s', (dir, back) => {
  // given
  const game = state({ dir })

  // when
  const next = turn(game, back)

  // then
  expect(next.queue).toEqual([])
})

test('two quick turns both happen, one per move', () => {
  // given
  const game = state({})

  // when
  const first = step(turn(turn(game, 'up'), 'left'), () => 0)
  const second = step(first, () => 0)

  // then
  expect(first.snake[0]).toEqual({ x: 5, y: 4 })
  expect(second.snake[0]).toEqual({ x: 4, y: 4 })
})

test('a turn back into the buffered turn is ignored', () => {
  // given
  const game = state({})

  // when
  const next = turn(turn(game, 'up'), 'down')

  // then
  expect(next.queue).toEqual(['up'])
})

test('a third quick turn is dropped', () => {
  // given
  const game = state({})

  // when
  const next = turn(turn(turn(game, 'up'), 'left'), 'down')

  // then
  expect(next.queue).toEqual(['up', 'left'])
})

test('repeating the buffered direction does not fill the buffer', () => {
  // given
  const game = state({})

  // when
  const next = turn(turn(game, 'up'), 'up')

  // then
  expect(next.queue).toEqual(['up'])
})

test('turns while paused are not buffered', () => {
  // given
  const game = state({ status: 'paused' })

  // when
  const next = turn(game, 'up')

  // then
  expect(next.queue).toEqual([])
})

test('a new game starts with an empty buffer', () => {
  // when / then
  expect(newGame(() => 0).queue).toEqual([])
})

test('eating grows the snake, adds 1 point and moves the food', () => {
  // given
  const game = state({ food: { x: 6, y: 5 } })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.snake.length).toBe(4)
  expect(next.score).toBe(1)
  expect(next.food).not.toEqual({ x: 6, y: 5 })
  expect(next.snake).not.toContainEqual(next.food)
})

test.each([
  ['right', { x: SIZE - 1, y: 5 }],
  ['left', { x: 0, y: 5 }],
  ['up', { x: 5, y: 0 }],
  ['down', { x: 5, y: SIZE - 1 }],
] as const)('hitting the wall moving %s ends the game', (dir, head) => {
  // given
  const game = state({ snake: [head, { x: 8, y: 8 }], dir })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.status).toBe('over')
})

test('hitting the own body ends the game', () => {
  // given
  const game = state({
    snake: [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 4, y: 6 }, { x: 4, y: 5 }, { x: 4, y: 4 }],
    dir: 'up',
    queue: ['left'],
  })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.status).toBe('over')
})

test('the tail cell is free for the head in the same move', () => {
  // given
  const game = state({
    snake: [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 4, y: 6 }, { x: 4, y: 5 }],
    dir: 'up',
    queue: ['left'],
  })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.status).toBe('running')
})

test('a game that is over does not move', () => {
  // given
  const game = state({ status: 'over' })

  // when
  const next = step(game, () => 0)

  // then
  expect(next).toBe(game)
})

test.each([
  ['ArrowUp', 'up'], ['w', 'up'], ['W', 'up'],
  ['ArrowDown', 'down'], ['s', 'down'],
  ['ArrowLeft', 'left'], ['a', 'left'],
  ['ArrowRight', 'right'], ['d', 'right'],
  ['x', undefined],
] as const)('key %s maps to %s', (key, dir) => {
  // when / then
  expect(keyToDir(key)).toBe(dir)
})

test('togglePause pauses a running game and resumes a paused one', () => {
  // given
  const running = state({})

  // when
  const paused = togglePause(running)
  const resumed = togglePause(paused)

  // then
  expect(paused.status).toBe('paused')
  expect(resumed).toEqual({ ...running, count: 3 })
})

test('togglePause does nothing when the game is over', () => {
  // given
  const over = state({ status: 'over' })

  // when / then
  expect(togglePause(over)).toBe(over)
})

test('pauseIfRunning pauses a running game', () => {
  // when / then
  expect(pauseIfRunning(state({})).status).toBe('paused')
})

test.each(['ready', 'paused', 'over'] as const)('pauseIfRunning leaves a %s game unchanged', (status) => {
  // given
  const g = state({ status })

  // when / then
  expect(pauseIfRunning(g)).toBe(g)
})

test('step leaves a paused game unchanged', () => {
  // given
  const paused = state({ status: 'paused' })

  // when / then
  expect(step(paused, () => 0)).toBe(paused)
})

test('turn is ignored while paused', () => {
  // given
  const paused = state({ status: 'paused' })

  // when / then
  expect(turn(paused, 'up')).toBe(paused)
})

test('newGame can start in the ready state', () => {
  // when / then
  expect(newGame(() => 0, false, 'ready').status).toBe('ready')
  expect(newGame(() => 0).status).toBe('running')
})

test('a ready game does not move, pause or score', () => {
  // given
  const ready = state({ status: 'ready' })

  // when / then
  expect(step(ready, () => 0)).toBe(ready)
  expect(togglePause(ready)).toBe(ready)
})

test('a turn starts a ready game and queues the new direction', () => {
  // given
  const ready = state({ status: 'ready' })

  // when
  const next = step(turn(ready, 'up'), () => 0)

  // then
  expect(next.status).toBe('running')
  expect(next.snake[0]).toEqual({ x: 5, y: 4 })
})

test.each(['left', 'right'] as const)('key %s starts a ready game and keeps the heading', (dir) => {
  // given
  const ready = state({ status: 'ready' })

  // when
  const next = step(turn(ready, dir), () => 0)

  // then
  expect(next.status).toBe('running')
  expect(next.snake[0]).toEqual({ x: 6, y: 5 })
})

test('tickMs starts at 200 ms and drops 10 ms per point', () => {
  // when / then
  expect([0, 1, 5].map(tickMs)).toEqual([200, 190, 150])
})

test('tickMs never falls below 80 ms', () => {
  // when / then
  expect([12, 13, 100].map(tickMs)).toEqual([80, 80, 80])
})

test('boostMs halves the interval while the boost is on', () => {
  // when / then
  expect([0, 5].map((s) => boostMs(s, true))).toEqual([100, 75])
})

test('boostMs keeps the normal interval while the boost is off', () => {
  // when / then
  expect([0, 5].map((s) => boostMs(s, false))).toEqual([200, 150])
})

test('boostMs halves the minimum interval too', () => {
  // when / then
  expect([boostMs(100, true), boostMs(100, false)]).toEqual([40, 80])
})

test('speedLevel counts one per point, starting at 1', () => {
  // when / then
  expect([0, 1, 3, 11].map(speedLevel)).toEqual([1, 2, 4, 12])
})

test('speedLevel is MAX once the move interval is at its shortest', () => {
  // when / then
  expect([12, 13, 100].map(speedLevel)).toEqual(['MAX', 'MAX', 'MAX'])
})

test('new game is solid by default and keeps the wrap mode it is given', () => {
  // when / then
  expect(newGame(() => 0).wrap).toBe(false)
  expect(newGame(() => 0, true).wrap).toBe(true)
})

test('solid walls end the game', () => {
  // given
  const game = state({ snake: [{ x: SIZE - 1, y: 5 }, { x: SIZE - 2, y: 5 }], dir: 'right' })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.status).toBe('over')
})

test.each([
  ['right', { x: SIZE - 1, y: 4 }, { x: 0, y: 4 }],
  ['left', { x: 0, y: 4 }, { x: SIZE - 1, y: 4 }],
  ['up', { x: 4, y: 0 }, { x: 4, y: SIZE - 1 }],
  ['down', { x: 4, y: SIZE - 1 }, { x: 4, y: 0 }],
] as const)('wrap mode: moving %s across the edge comes out on the other side', (dir, from, to) => {
  // given
  const game = state({ wrap: true, dir, snake: [from], food: { x: 9, y: 9 } })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.status).toBe('running')
  expect(next.snake[0]).toEqual(to)
})

test('wrap mode: moving into the own body ends the game', () => {
  // given
  const snake = [{ x: 5, y: 5 }, { x: 5, y: 6 }, { x: 6, y: 6 }, { x: 6, y: 5 }, { x: 6, y: 4 }]
  const game = state({ wrap: true, snake, dir: 'up', queue: ['right'] })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.status).toBe('over')
})

// Bonus food. The snake heads right from 5,5; the food at 6,5 sits right in front of it.
const BONUS_FAR = { x: 12, y: 12 }

test('a new game has no bonus food and a count of 0', () => {
  // when
  const game = newGame(() => 0)

  // then
  expect(game.bonus).toBeNull()
  expect(game.eaten).toBe(0)
})

test('the 5th normal food places a bonus food on a free cell and resets the count', () => {
  // given
  const game = state({ food: { x: 6, y: 5 }, eaten: 4 })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.eaten).toBe(0)
  expect(next.bonus).not.toBeNull()
  expect(next.bonus?.movesLeft).toBe(15)
  expect(next.snake).not.toContainEqual(next.bonus?.cell)
  expect(next.food).not.toEqual(next.bonus?.cell)
})

test('a normal food before the 5th only counts', () => {
  // given
  const game = state({ food: { x: 6, y: 5 }, eaten: 3 })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.eaten).toBe(4)
  expect(next.bonus).toBeNull()
})

test('the bonus food never sits on the snake or on the normal food', () => {
  // given
  const snake = [{ x: 0, y: 0 }, { x: 1, y: 0 }]
  const food = { x: 2, y: 0 }

  // when
  const cell = placeBonus(snake, food, () => 0)

  // then
  expect(cell).toEqual({ x: 3, y: 0 })
})

test('no bonus food is placed when the board has no free cell', () => {
  // given
  const snake = Array.from({ length: SIZE * SIZE - 1 }, (_, i) => ({ x: i % SIZE, y: Math.floor(i / SIZE) }))
  const food = { x: SIZE - 1, y: SIZE - 1 }

  // when / then
  expect(placeBonus(snake, food, () => 0)).toBeNull()
})

test('eating the bonus food adds 3 points, grows the snake by one and removes it', () => {
  // given
  const game = state({ bonus: { cell: { x: 6, y: 5 }, movesLeft: 9 } })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.score).toBe(3)
  expect(next.snake.length).toBe(4)
  expect(next.bonus).toBeNull()
  expect(next.eaten).toBe(0)
})

test('eating the normal food keeps the bonus food and counts it down', () => {
  // given
  const game = state({ food: { x: 6, y: 5 }, bonus: { cell: BONUS_FAR, movesLeft: 9 } })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.score).toBe(1)
  expect(next.bonus).toEqual({ cell: BONUS_FAR, movesLeft: 8 })
  expect(next.eaten).toBe(1)
})

test('the bonus food disappears after 15 moves and the score stays', () => {
  // given
  let game = state({ wrap: true, snake: [{ x: 0, y: 5 }, { x: 0, y: 6 }], dir: 'up', bonus: { cell: BONUS_FAR, movesLeft: 15 } })

  // when
  for (let i = 0; i < 14; i++) game = step(game, () => 0)
  const before = game.bonus
  game = step(game, () => 0)

  // then
  expect(before?.movesLeft).toBe(1)
  expect(game.bonus).toBeNull()
  expect(game.score).toBe(0)
})

test('a paused game does not count the bonus food down', () => {
  // given
  const game = state({ status: 'paused', bonus: { cell: BONUS_FAR, movesLeft: 9 } })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.bonus?.movesLeft).toBe(9)
})

test('the 5th normal food keeps a bonus food that is still on the board', () => {
  // given
  const game = state({ food: { x: 6, y: 5 }, eaten: 4, bonus: { cell: BONUS_FAR, movesLeft: 9 } })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.bonus).toEqual({ cell: BONUS_FAR, movesLeft: 8 })
  expect(next.eaten).toBe(0)
})

const lum = (hex: string) => {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [lum(a), lum(b)].sort((p, q) => q - p)
  return (hi + 0.05) / (lo + 0.05)
}

test('cell shades alternate between neighbours and depend only on x + y parity', () => {
  // given
  const cells = Array.from({ length: SIZE * SIZE }, (_, i) => ({ x: i % SIZE, y: Math.floor(i / SIZE) }))

  // when / then
  for (const { x, y } of cells) {
    expect(cellShade(x, y)).not.toBe(cellShade(x + 1, y))
    expect(cellShade(x, y)).not.toBe(cellShade(x, y + 1))
    expect(cellShade(x, y)).toBe(cellShade(x + 1, y + 1))
  }
})

test('both shades are dark and keep 3:1 contrast against the game pieces', () => {
  // given
  const pieces = ['#77ee77', '#22aa22', '#ee4444', '#ffcc33']

  // when
  const shades = [cellShade(0, 0), cellShade(1, 0)]

  // then
  for (const s of shades) {
    expect(lum(s)).toBeLessThan(0.05)
    for (const p of pieces) expect(contrast(s, p)).toBeGreaterThanOrEqual(3)
  }
})

const edge = (over: Partial<GameState> | GameState) => overlayEdge(state(over))

test('start screen with the food in the bottom rows puts the panel at the top', () => {
  // given / when / then
  expect(edge({ status: 'ready', snake: [{ x: 7, y: 7 }], food: { x: 3, y: SIZE - 1 } })).toBe('top')
})

test('paused with the head on top and the food in the bottom rows still puts the panel at the bottom', () => {
  // given / when / then
  expect(edge({ status: 'paused', snake: [{ x: 7, y: 1 }], food: { x: 3, y: SIZE - 2 } })).toBe('bottom')
})

test('head and food in the same half put the panel at the other edge', () => {
  // given / when / then
  expect(edge({ status: 'paused', snake: [{ x: 7, y: 1 }], food: { x: 3, y: 2 } })).toBe('bottom')
  expect(edge({ status: 'paused', snake: [{ x: 7, y: 13 }], food: { x: 3, y: 12 } })).toBe('top')
})

test('game over puts the panel at the edge that covers the head, and the food only when it must', () => {
  // given / when / then
  expect(edge({ status: 'over', snake: [{ x: 7, y: 1 }], food: { x: 3, y: 2 } })).toBe('bottom')
  expect(edge({ status: 'over', snake: [{ x: 7, y: 13 }], food: { x: 3, y: 12 } })).toBe('top')
  // the head wins over the food: the panel covers the food rather than the crash
  expect(edge({ status: 'over', snake: [{ x: 7, y: 1 }], food: { x: 3, y: SIZE - 2 } })).toBe('bottom')
  expect(edge({ status: 'over', snake: [{ x: 7, y: 13 }], food: { x: 3, y: 1 } })).toBe('top')
})

test('paused panel covers 8 rows: a head in the middle row and food under the panel send it to the top', () => {
  // given / when / then
  expect(edge({ status: 'paused', snake: [{ x: 7, y: 7 }], food: { x: 3, y: SIZE - 7 } })).toBe('top')
  expect(edge({ status: 'paused', snake: [{ x: 7, y: 7 }], food: { x: 3, y: 3 } })).toBe('bottom')
})

test('with both edges free the panel stays away from the head', () => {
  // given / when / then
  expect(edge({ status: 'paused', snake: [{ x: 7, y: 5 }], food: { x: 3, y: 7 } })).toBe('bottom')
  expect(edge({ status: 'paused', snake: [{ x: 7, y: 9 }], food: { x: 3, y: 7 } })).toBe('top')
  expect(edge({ status: 'ready', snake: [{ x: 7, y: 7 }], food: { x: 3, y: 7 } })).toBe('bottom')
})

test('the panel counts its full height: food 5 rows from the bottom edge is covered', () => {
  // given / when / then
  expect(edge({ status: 'ready', snake: [{ x: 7, y: 7 }], food: { x: 3, y: SIZE - 5 } })).toBe('top')
  expect(edge({ status: 'paused', snake: [{ x: 7, y: 1 }], food: { x: 3, y: SIZE - 4 } })).toBe('bottom')
})

test('game over keeps a full cell between the panel and the head, also when the food is under the other edge', () => {
  // given: the head on row 8 is next to a bottom panel (rows 9-14); the food is under the top panel
  const s = { status: 'over' as const, snake: [{ x: 14, y: 8 }, { x: 13, y: 8 }], food: { x: 3, y: 2 } }
  // when / then
  expect(edge(s)).toBe('top')
})

test('game over keeps a full cell between the panel and the head, from a top panel, also when the food is under the other edge', () => {
  // given: the head on row 6 is next to a top panel (rows 0-5); the food is under the bottom panel
  const s = { status: 'over' as const, snake: [{ x: 14, y: 6 }, { x: 13, y: 6 }], food: { x: 3, y: 12 } }
  // when / then
  expect(edge(s)).toBe('bottom')
})

test('game over keeps the old rule', () => {
  // given / when / then
  expect(edge({ status: 'over', snake: [{ x: 7, y: 1 }], food: { x: 3, y: 1 } })).toBe('bottom')
  expect(edge({ status: 'over', snake: [{ x: 7, y: 13 }], food: { x: 3, y: SIZE - 1 } })).toBe('top')
})

test('game over panel covers 6 rows on the middle row (no tip): food in the 6th row from the bottom sends it to the top', () => {
  // given / when / then
  expect(edge({ status: 'over', snake: [{ x: 7, y: 7 }], food: { x: 3, y: 9 } })).toBe('top')
  expect(edge({ status: 'over', snake: [{ x: 7, y: 7 }], food: { x: 3, y: 7 } })).toBe('bottom')
})

test('game over panel covers 7 rows on a phone: food on its partly covered top row counts as covered', () => {
  // given: head at row 3; with a 6-row panel the food on row 8 would look uncovered, yet the panel's top edge cuts it
  const s = state({ status: 'over', snake: [{ x: 7, y: 3 }], food: { x: 12, y: 8 } })

  // when / then
  expect(panelCoversFood(s)).toBe(true)
  expect(panelShift(s)).toBe('left')
})

test('game over with the food far from the head keeps the head and body uncovered', () => {
  // given
  const body = [{ x: 7, y: 0 }, { x: 7, y: 1 }, { x: 7, y: 2 }, { x: 7, y: 3 }]

  // when / then
  expect(edge({ status: 'over', snake: body, food: { x: 3, y: 14 } })).toBe('bottom')
  expect(edge({ status: 'over', snake: [...body].reverse(), food: { x: 3, y: 7 } })).toBe('bottom')
})

test('game over covers the fewest body cells when both edges cover some', () => {
  // given
  // head at row 7 (below a 5-row top panel); the body at rows 3-4 is under the top panel, under nothing at the bottom
  const snake = [{ x: 7, y: 7 }, { x: 7, y: 6 }, { x: 7, y: 5 }, { x: 7, y: 4 }, { x: 7, y: 3 }]

  // when / then
  expect(edge({ status: 'over', snake, food: { x: 3, y: 7 } })).toBe('bottom')
})

test.each([[null, 1], [1, 2], [10, 2], [11, 1]])('a meal after %s moves scores %s', (moves, points) => {
  // when / then
  expect(mealPoints(moves)).toBe(points)
})

const eat = (over: Partial<GameState>) => step(state({ food: { x: 6, y: 5 }, ...over }), () => 0)

test('a meal 10 moves after the last one scores 2 and sets the gain', () => {
  // when
  const next = eat({ sinceFood: 9 })

  // then
  expect([next.score, next.gain, next.sinceFood]).toEqual([2, 2, 0])
})

test('a streak meal counts one streak, a slow meal does not', () => {
  // when
  const fast = eat({ sinceFood: 9, streaks: 2 })
  const slow = eat({ sinceFood: 10, streaks: 2 })

  // then
  expect([fast.streaks, slow.streaks]).toEqual([3, 2])
})

test('a new game has eaten no apples', () => {
  // when / then
  expect(newGame(() => 0).apples).toBe(0)
})

test('a normal food and a bonus food count one apple each', () => {
  // given
  const normal = state({ food: { x: 6, y: 5 }, apples: 2 })
  const bonus = state({ bonus: { cell: { x: 6, y: 5 }, movesLeft: 9 }, apples: 2 })

  // when
  const after = [step(normal, () => 0), step(bonus, () => 0)]

  // then
  expect(after.map((g) => g.apples)).toEqual([3, 3])
})

test('a move that eats nothing keeps the apples', () => {
  // when / then
  expect(step(state({ apples: 2 }), () => 0).apples).toBe(2)
})

test('a new game has no streak meals', () => {
  // when / then
  expect(newGame(() => 0).streaks).toBe(0)
})

test('a meal 11 moves after the last one scores 1', () => {
  // when
  const next = eat({ sinceFood: 10 })

  // then
  expect([next.score, next.gain]).toEqual([1, 1])
})

test('the first meal of a game scores 1', () => {
  // when
  const next = eat({})

  // then
  expect(next.score).toBe(1)
})

test('a move without a meal counts up and clears the gain', () => {
  // when
  const next = step(state({ sinceFood: 3, gain: 2 }), () => 0)

  // then
  expect([next.sinceFood, next.gain]).toEqual([4, 0])
})

test('a new game carries no streak', () => {
  // when
  const game = newGame(() => 0)

  // then
  expect([game.sinceFood, game.gain]).toEqual([null, 0])
})

test('a new game has no rocks', () => {
  // when
  const game = newGame(() => 0)

  // then
  expect(game.rocks).toEqual([])
})

test('the 5th food adds a rock off the snake, the foods and the cell ahead of the head', () => {
  // given
  const game = state({ food: { x: 6, y: 5 }, meals: 4 })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.rocks).toHaveLength(1)
  for (const c of [...next.snake, next.food, { x: 7, y: 5 }]) expect(next.rocks[0]).not.toEqual(c)
})

test('no rock before the 5th food', () => {
  // given
  const game = state({ food: { x: 6, y: 5 }, meals: 2 })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.rocks).toEqual([])
})

test('hitting a rock ends the game', () => {
  // given
  const game = state({ rocks: [{ x: 6, y: 5 }] })

  // when
  const next = step(game, () => 0)

  // then
  expect(next.status).toBe('over')
})

test('food and bonus food never land on a rock', () => {
  // given
  const snake = [{ x: 0, y: 0 }]
  const rocks = [{ x: 1, y: 0 }]

  // when / then
  expect(placeFood(snake, () => 0, rocks)).toEqual({ x: 2, y: 0 })
  expect(placeBonus(snake, { x: 2, y: 0 }, () => 0, rocks)).toEqual({ x: 3, y: 0 })
})

test('a rock avoids the cell ahead of a wrapping head', () => {
  // given
  const game = state({ snake: [{ x: SIZE - 1, y: 0 }], wrap: true, food: { x: 5, y: 5 } })

  // when
  const rock = placeRock(game, 'right', () => 0)

  // then
  expect(rock).toEqual({ x: 1, y: 0 })
})

const long = (n: number) => Array.from({ length: n }, (_, i) => ({ x: 9 - i, y: 5 }))
// The calls are: the new food, the 1-in-8 roll, the fruit cell.
const seq = (...v: number[]) => () => v.shift() ?? 0

test('eating a food may spawn a shrink fruit on a free cell', () => {
  // given
  const g = state({ food: { x: 6, y: 5 } })

  // when
  const next = step(g, seq(0.99, 0.99, 0.99))

  // then
  expect(next.shrink?.movesLeft).toBe(SHRINK_MOVES)
  expect(next.shrink?.cell).toEqual({ x: 11, y: 14 }) // index 217 of the 220 free cells
  expect(next.shrink?.cell).not.toEqual(next.food)
})

test('a low roll spawns no shrink fruit', () => {
  // given
  const g = state({ food: { x: 6, y: 5 } })

  // when
  const next = step(g, seq(0.5, 0.5, 0.5))

  // then
  expect(next.shrink).toBeNull()
})

test('shrink placement avoids snake, food, bonus and rocks', () => {
  // given
  const snake = [{ x: 0, y: 0 }]

  // when
  const cell = placeShrink(snake, { x: 1, y: 0 }, { cell: { x: 2, y: 0 }, movesLeft: 3 }, [{ x: 3, y: 0 }], () => 0)

  // then
  expect(cell).toEqual({ x: 4, y: 0 })
})

test('eating a shrink fruit cuts 3 tail cells, keeps the score and clears the fruit', () => {
  // given
  const g = state({ snake: long(6), score: 4, shrink: { cell: { x: 10, y: 5 }, movesLeft: 5 } })

  // when
  const next = step(g, () => 0.5)

  // then
  expect(next.snake).toHaveLength(3)
  expect(next.score).toBe(4)
  expect(next.shrink).toBeNull()
  expect(next.status).toBe('running')
})

test('a shrink fruit never takes the snake below length 2', () => {
  // given
  const g = state({ shrink: { cell: { x: 6, y: 5 }, movesLeft: 5 } })

  // when
  const next = step(g, () => 0.5)

  // then
  expect(next.snake).toHaveLength(2)
})

test('a shrink fruit expires after SHRINK_MOVES moves', () => {
  // given
  let g = state({ snake: [{ x: 3, y: 5 }, { x: 2, y: 5 }, { x: 1, y: 5 }], shrink: { cell: { x: 5, y: 0 }, movesLeft: SHRINK_MOVES } })

  // when
  for (let i = 0; i < SHRINK_MOVES - 1; i++) g = step(g, () => 0.5)
  const before = g.shrink
  g = step(g, () => 0.5)

  // then
  expect(before?.movesLeft).toBe(1)
  expect(g.shrink).toBeNull()
})

const row = (...xs: number[]) => xs.map((x) => ({ x, y: 5 }))

test('trailAfter adds the vacated tail cell, newest first, at most 3', () => {
  // given
  const snakes = [row(5, 4, 3), row(6, 5, 4), row(7, 6, 5), row(8, 7, 6), row(9, 8, 7)]
  // when
  const trail = snakes.slice(1).reduce((t, s, i) => trailAfter(t, snakes[i], s), [] as { x: number; y: number }[])
  // then
  expect(trail).toEqual(row(6, 5, 4))
})

test('trailAfter adds nothing when the snake grows', () => {
  // given
  const before = row(5, 4)
  const after = row(6, 5, 4)
  // when / then
  expect(trailAfter([], before, after)).toEqual([])
})

test('trailAfter clears the trail when the snake is replaced', () => {
  // given
  const before = row(5, 4)
  const after = [{ x: 1, y: 1 }, { x: 0, y: 1 }]
  // when / then
  expect(trailAfter(row(3), before, after)).toEqual([])
})

test('trailAfter keeps the trail when the snake did not move', () => {
  // given
  const snake = row(5, 4)
  // when / then
  expect(trailAfter(row(3), snake, snake)).toEqual(row(3))
})

test.each([[0, false], [9, false], [10, true], [11, false], [20, true]])('apples %i milestone is %s', (n, expected) => {
  // when / then
  expect(isMilestone(n)).toBe(expected)
})

test('nearWall is true for a running head on an edge cell heading out, with solid walls', () => {
  // given
  const at = (x: number, y: number, dir: Dir, over: Partial<GameState> = {}) =>
    state({ snake: [{ x, y }, { x: 7, y: 7 }], dir, ...over })

  // when / then
  expect(nearWall(at(0, 5, 'left'))).toBe(true)
  expect(nearWall(at(14, 5, 'right'))).toBe(true)
  expect(nearWall(at(5, 0, 'up'))).toBe(true)
  expect(nearWall(at(5, 14, 'down'))).toBe(true)
  expect(nearWall(at(0, 5, 'up'))).toBe(false)
  expect(nearWall(at(1, 5, 'left'))).toBe(false)
  expect(nearWall(at(0, 5, 'left', { wrap: true }))).toBe(false)
  expect(nearWall(at(0, 5, 'left', { status: 'paused' }))).toBe(false)
  expect(nearWall(at(0, 5, 'left', { status: 'over' }))).toBe(false)
  expect(nearWall(at(0, 5, 'left', { status: 'ready' }))).toBe(false)
})

test('paused still covers 5 rows: food 5 rows from the bottom goes to the top', () => {
  // given / when / then
  expect(edge({ status: 'paused', snake: [{ x: 7, y: 7 }], food: { x: 3, y: SIZE - 5 } })).toBe('top')
})

test('the panel covers the food only when the food row is under the chosen edge at game over', () => {
  // given
  const over = (food: { x: number; y: number }) => state({ status: 'over', snake: [{ x: 7, y: 0 }], food })

  // when / then
  expect(panelCoversFood(over({ x: 3, y: SIZE - 1 }))).toBe(true)
  expect(panelCoversFood(over({ x: 3, y: 5 }))).toBe(false)
  expect(panelCoversFood({ ...over({ x: 3, y: SIZE - 1 }), status: 'running' })).toBe(false)
})

test('panelCoversRow: only a paused panel covers a row, and only the rows under it', () => {
  // given
  const paused = state({ status: 'paused', snake: [{ x: 7, y: 7 }], food: { x: 1, y: 1 } })

  // when / then
  expect(panelCoversRow(paused, SIZE - 1)).toBe(true)
  expect(panelCoversRow(paused, 6)).toBe(false)
  // the phone panel is about 7.5 rows tall: the first row it covers in part counts as covered
  expect(panelCoversRow({ ...paused, snake: [{ x: 7, y: 1 }] as never }, SIZE - 8)).toBe(true)
  expect(panelCoversRow({ ...paused, status: 'running' }, SIZE - 1)).toBe(false)
})

const crashOf = (over: Partial<GameState>) => step(state({ rocks: [], ...over }), () => 0)

test('crashReason: running into the wall', () => {
  // given
  const over = crashOf({ snake: [{ x: 14, y: 5 }, { x: 13, y: 5 }, { x: 12, y: 5 }] })

  // when / then
  expect(crashReason(over)).toBe('you hit the wall')
})

test('crashReason: running into the own body', () => {
  // given
  const snake = [{ x: 5, y: 5 }, { x: 5, y: 4 }, { x: 6, y: 4 }, { x: 6, y: 5 }, { x: 6, y: 6 }]
  const over = crashOf({ snake, dir: 'down' , queue: ['right']})

  // when / then
  expect(crashReason(over)).toBe('you bit yourself')
})

test('crashReason: with wrap-around walls it is always the body', () => {
  // given
  const snake = [{ x: 14, y: 5 }, { x: 14, y: 4 }, { x: 0, y: 4 }, { x: 0, y: 5 }, { x: 0, y: 6 }]
  const over = crashOf({ snake, dir: 'down', queue: ['right'], wrap: true })

  // when / then
  expect(over.status).toBe('over')
  expect(crashReason(over)).toBe('you bit yourself')
})

test('crashReason: running into a rock', () => {
  // given
  const over = crashOf({ rocks: [{ x: 6, y: 5 }] })

  // when / then
  expect(crashReason(over)).toBe('you hit a rock')
})

test('the panel shifts away from the food side only while it covers the food', () => {
  // given
  const over = (food: { x: number; y: number }) => state({ status: 'over', snake: [{ x: 7, y: 0 }], food })

  // when / then
  expect(panelShift(over({ x: SIZE - 1, y: SIZE - 1 }))).toBe('left')
  expect(panelShift(over({ x: 0, y: SIZE - 1 }))).toBe('right')
  expect(panelShift(over({ x: SIZE - 1, y: 5 }))).toBeNull()
})

test('paused: the panel keeps off the head even when that covers the food', () => {
  // given / when / then
  expect(edge({ status: 'paused', snake: [{ x: 7, y: 4 }], food: { x: 3, y: 12 } })).toBe('bottom')
  expect(edge({ status: 'paused', snake: [{ x: 7, y: 10 }], food: { x: 3, y: 2 } })).toBe('top')
})

test('paused: the panel avoids the edge where a body cell sits on the title rows', () => {
  // given: head in the middle row (both edges cover it), tail on the bottom title rows
  const s = state({ status: 'paused', snake: [{ x: 7, y: 7 }, { x: 7, y: SIZE - 7 }], food: { x: 1, y: 7 } })

  // when / then
  expect(edge(s)).toBe('top')
})

test('paused: with both edges covered, a body cell on the title rows stays under the panel', () => {
  // given: the head in row 7, a body cell on the title rows of each edge
  const s = state({ status: 'paused', snake: [{ x: 7, y: 7 }, { x: 7, y: 0 }, { x: 7, y: SIZE - 8 }], food: { x: 1, y: 7 } })
  const y = overlayEdge(s) === 'top' ? 0 : SIZE - 8

  // when / then
  expect(snakeAbovePanel(s, y, false)).toBe(false)
  expect(snakeAbovePanel(s, y, true)).toBe(true)
})

test('aheadCell gives the cell ahead of the head, following a buffered turn', () => {
  // given
  const s = state({ dir: 'right', queue: ['up'] })

  // when
  const a = aheadCell(s)

  // then
  expect(a).toEqual({ cell: { x: 5, y: 4 }, dir: 'up' })
})

test('aheadCell is null for food, a rock, the snake and the wall', () => {
  // given
  const at = (x: number, y: number, over: Partial<GameState> = {}) => state({ snake: [{ x, y }, { x: x - 1, y }], dir: 'right', ...over })

  // when / then
  expect(aheadCell(at(5, 5, { food: { x: 6, y: 5 } }))).toBeNull()
  expect(aheadCell(at(5, 5, { rocks: [{ x: 6, y: 5 }] }))).toBeNull()
  expect(aheadCell(state({ snake: [{ x: 5, y: 5 }, { x: 5, y: 4 }], dir: 'up' }))).toBeNull()
  expect(aheadCell(at(SIZE - 1, 5))).toBeNull()
})

test('aheadCell wraps to the opposite side in wrap mode', () => {
  // given
  const s = state({ snake: [{ x: SIZE - 1, y: 5 }, { x: SIZE - 2, y: 5 }], wrap: true })

  // when
  const a = aheadCell(s)

  // then
  expect(a?.cell).toEqual({ x: 0, y: 5 })
})

test('hitWall: names the edge the head ran into', () => {
  // given
  const hit = (snake: GameState['snake'], dir: Dir) => hitWall(crashOf({ snake, dir }))

  // when / then
  expect(hit([{ x: 14, y: 5 }, { x: 13, y: 5 }], 'right')).toBe('right')
  expect(hit([{ x: 0, y: 5 }, { x: 1, y: 5 }], 'left')).toBe('left')
  expect(hit([{ x: 5, y: 0 }, { x: 5, y: 1 }], 'up')).toBe('up')
  expect(hit([{ x: 5, y: 14 }, { x: 5, y: 13 }], 'down')).toBe('down')
})

test('hitWall: no edge for the body or with wrap-around walls', () => {
  // given
  const snake = [{ x: 5, y: 5 }, { x: 5, y: 4 }, { x: 6, y: 4 }, { x: 6, y: 5 }, { x: 6, y: 6 }]

  // when / then
  expect(hitWall(crashOf({ snake, dir: 'down', queue: ['right'] }))).toBeUndefined()
  expect(hitWall(crashOf({ snake: [{ x: 14, y: 5 }, { x: 13, y: 5 }], wrap: true }))).toBeUndefined()
})

const free = { food: { x: 0, y: 0 }, bonus: null, shrink: null, rocks: [] }
const headAt = (x: number, y: number, dir: Dir) => ({ ...free, dir, snake: [{ x, y }, { x: x - 1, y }] })

test('countdownCell: the cell just ahead of the head', () => {
  // when / then
  expect(countdownCell(headAt(5, 5, 'right'))).toEqual({ x: 6, y: 5 })
})

test('countdownCell: skips the food and stays inside the board', () => {
  // given
  const nearWallState = { ...headAt(13, 5, 'right'), food: { x: 14, y: 5 } }

  // when / then
  expect(countdownCell(nearWallState)).toEqual({ x: 14, y: 6 })
})

test('countdownCell: null when nothing is free', () => {
  // given
  const boxed = { ...headAt(14, 0, 'right'), food: { x: 14, y: 1 }, rocks: [{ x: 13, y: 1 }] }

  // when / then
  expect(countdownCell({ ...boxed, snake: [{ x: 14, y: 0 }, { x: 13, y: 0 }] })).toBeNull()
})

test('crashTip gives a tip for a wall, self and rock crash', () => {
  // given
  const base = { snake: [{ x: 0, y: 0 }], dir: 'up' as const, wrap: false, rocks: [], score: 5 }

  // when / then
  expect(crashTip(base)).toContain('Turn before the edge')
  expect(crashTip({ ...base, wrap: true, snake: [{ x: 5, y: 5 }, { x: 5, y: 4 }], dir: 'up' })).toContain('Keep the tail')
  expect(crashTip({ ...base, snake: [{ x: 5, y: 5 }], rocks: [{ x: 5, y: 4 }] })).toContain('Look two cells')
})

test('crashTip names the first apple when the score is 0', () => {
  // given
  const base = { snake: [{ x: 0, y: 0 }], dir: 'up' as const, wrap: false, rocks: [], score: 0 }
  const self = { ...base, snake: [{ x: 5, y: 5 }, { x: 5, y: 4 }], wrap: true }
  const rock = { ...base, snake: [{ x: 5, y: 5 }], rocks: [{ x: 5, y: 4 }] }

  // when / then
  for (const s of [base, self, rock]) expect(crashTip(s)).toBe('Eat an apple to score.')
})

test.each([
  [{ x: 1, y: 1 }, { x: 0, y: 1 }, '0 50% 50% 0', 'scaleY(0.72)'],
  [{ x: 1, y: 1 }, { x: 2, y: 1 }, '50% 0 0 50%', 'scaleY(0.72)'],
  [{ x: 1, y: 1 }, { x: 1, y: 0 }, '0 0 50% 50%', 'scaleX(0.72)'],
  [{ x: 1, y: 1 }, { x: 1, y: 2 }, '50% 50% 0 0', 'scaleX(0.72)'],
  [{ x: 0, y: 1 }, { x: 14, y: 1 }, '0 50% 50% 0', 'scaleY(0.72)'],
])('tail %j after %j', (tail, prev, radius, transform) => {
  // when / then
  expect(tailShape(prev, tail)).toEqual({ borderRadius: radius, transform })
})

test('the tab title follows the state and the score', () => {
  // when / then
  expect(tabTitle('ready', 0)).toBe('Snake')
  expect(tabTitle('running', 12)).toBe('Snake · 12')
  expect(tabTitle('paused', 12)).toBe('Paused · Snake · 12')
  expect(tabTitle('over', 12)).toBe('Game over · Snake · 12')
})

test('the first apple is ahead of the head for any random pick', () => {
  // given
  const picks = [0, 0.5, 0.999]
  // when
  const games = picks.map((r) => newGame(() => r))
  // then
  for (const g of games) expect(g.food.x).toBeGreaterThan(g.snake[0].x)
})

test('the first apple is never on the outer ring, in either walls mode', () => {
  // given
  const picks = Array.from({ length: 101 }, (_, i) => i / 101)
  // when
  const games = picks.flatMap((r) => [newGame(() => r), newGame(() => r, true)])
  // then
  for (const { food: f } of games) {
    expect(f.x).toBeGreaterThanOrEqual(1)
    expect(f.x).toBeLessThanOrEqual(SIZE - 2)
    expect(f.y).toBeGreaterThanOrEqual(1)
    expect(f.y).toBeLessThanOrEqual(SIZE - 2)
  }
})

test('paused: a body cell on the last legend row stays under the panel text, the head stays above', () => {
  // given
  const s = state({ status: 'paused', snake: [{ x: 7, y: 8 }, { x: 7, y: 7 }], food: { x: 3, y: 12 } })
  // when / then
  expect(edge(s)).toBe('top')
  expect(snakeAbovePanel(s, 7, false)).toBe(false)
  expect(snakeAbovePanel(s, 6, false)).toBe(true)
})

test('game over on the middle row drops the tip, so the panel clears the head', () => {
  // given: a zero-score crash at the right wall on the middle row
  const s = state({ status: 'over', snake: [{ x: 14, y: 7 }, { x: 13, y: 7 }], food: { x: 3, y: 2 } })
  // when
  const edgeOf = overlayEdge(s)
  // then
  expect(dropTip(s)).toBe(true)
  expect(panelCoversRow(s, 7)).toBe(false)
  expect(edgeOf).toBe('bottom')
  expect(dropTip({ ...s, snake: [{ y: 6 }] })).toBe(false)
  expect(dropTip({ ...s, status: 'paused' })).toBe(false)
})

test('hitBody: the body cell the head entered, also in wrap mode', () => {
  // given
  const snake = [{ x: 5, y: 5 }, { x: 5, y: 4 }, { x: 6, y: 4 }, { x: 6, y: 5 }, { x: 6, y: 6 }]
  const wrapSnake = [{ x: 14, y: 5 }, { x: 14, y: 4 }, { x: 0, y: 4 }, { x: 0, y: 5 }, { x: 0, y: 6 }]

  // when / then
  expect(hitBody(crashOf({ snake, dir: 'down', queue: ['right'] }))).toEqual({ x: 6, y: 5 })
  expect(hitBody(crashOf({ snake: wrapSnake, dir: 'down', queue: ['right'], wrap: true }))).toEqual({ x: 0, y: 5 })
})

test('hitBody: nothing for a wall or a rock', () => {
  // when / then
  expect(hitBody(crashOf({ snake: [{ x: 14, y: 5 }, { x: 13, y: 5 }, { x: 12, y: 5 }] }))).toBeUndefined()
  expect(hitBody(crashOf({ rocks: [{ x: 6, y: 5 }] }))).toBeUndefined()
})

test('paused with the head on the middle row puts the panel at the top, so the title stays off the head', () => {
  // given / when / then
  expect(edge({ status: 'paused', snake: [{ x: 7, y: 7 }], food: { x: 3, y: 7 } })).toBe('top')
})
