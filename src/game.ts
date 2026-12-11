export const SIZE = 15

// Two dark shades; the shade of a cell depends only on the parity of x + y.
export const cellShade = (x: number, y: number): string => ((x + y) % 2 === 0 ? '#1c1c1c' : '#2c2c2c')

type Edge = 'top' | 'bottom'
// Panel height in rows on a small phone (24 px cells): ready covers 6 (four text lines), paused 8 (title, resume line, four legend rows; 7.5 rows, the part row counts); game over covers 7 (title, score, reason, stats, two tip lines on a phone; the part row counts).
const PANEL_ROWS = { over: 7, paused: 8, ready: 6 }
// A head on the middle row clears no edge with the tall panel: the game over tip is dropped, so the panel is one row shorter.
export const dropTip = (s: { status: string; snake: { y: number }[] }): boolean => s.status === 'over' && s.snake[0].y * 2 === SIZE - 1
const panelRows = (s: { status: string; snake: { y: number }[] }) => (s.status === 'over' ? PANEL_ROWS.over - +dropTip(s) : s.status === 'ready' ? PANEL_ROWS.ready : PANEL_ROWS.paused)
const covers = (edge: Edge, rows: number, y: number) => (edge === 'top' ? y < rows : y >= SIZE - rows)
// The two rows at the panel's far end hold the paused title, and the paused panel's last row holds the last legend line; a body cell there would cut the text.
const TITLE_ROWS = 2
const onTitle = (edge: Edge, rows: number, y: number, status = 'paused') =>
  covers(edge, rows, y) && (edge === 'top' ? y < TITLE_ROWS || (status === 'paused' && y === rows - 1) : y < SIZE - rows + TITLE_ROWS || (status === 'paused' && y === SIZE - 1))

// The overlay panel goes to the edge away from the head; it also keeps off the food and the body.
export function overlayEdge(s: { status: 'ready' | 'running' | 'paused' | 'over'; snake: { y: number }[]; food: { y: number } }): Edge {
  const away: Edge = s.status === 'ready' || s.snake[0].y < SIZE / 2 ? 'bottom' : 'top'
  const rows = panelRows(s)
  // The cost of an edge: the head under the panel counts most (the player must see where it points), then the food, then each body cell.
  const [foodW, headW] = [1, 2]
  const cost = (e: Edge) =>
    SIZE * SIZE * foodW * +covers(e, rows, s.food.y) +
    SIZE * SIZE * headW * +covers(e, rows, s.snake[0].y) +
    // Game over: the head and the neck keep a full cell from the panel border; this beats the food.
    (s.status === 'over' ? 300 * s.snake.slice(0, 2).filter((c) => covers(e, rows + 1, c.y)).length : 0) +
    s.snake.filter((c) => covers(e, rows, c.y)).length +
    (s.status === 'paused' ? 10 * s.snake.slice(1).filter((c) => onTitle(e, rows, c.y)).length : 0) +
    // Paused: the heading must not print over the head cell (the last legend row is not the heading).
    (s.status === 'paused' && covers(e, rows, s.snake[0].y) && (e === 'top' ? s.snake[0].y < TITLE_ROWS : s.snake[0].y < SIZE - rows + TITLE_ROWS) ? 20 : 0)
  const other: Edge = away === 'top' ? 'bottom' : 'top'
  return cost(other) < cost(away) ? other : away
}

export function panelCoversRow(s: Parameters<typeof overlayEdge>[0], y: number): boolean {
  return s.status !== 'running' && covers(overlayEdge(s), panelRows(s), y)
}

// A body cell paints above the panel, except on the title rows (the head always does).
export const snakeAbovePanel = (s: Parameters<typeof overlayEdge>[0], y: number, head: boolean): boolean =>
  panelCoversRow(s, y) && (head || !onTitle(overlayEdge(s), panelRows(s), y, s.status))

// When the panel has to cover the food row, the food stays visible beside it.
export const panelCoversFood = (s: Parameters<typeof overlayEdge>[0]): boolean => panelCoversRow(s, s.food.y)

// A food in a side column under the panel: the panel hugs the other side, so its text stays off the food.
export function panelShift(s: Parameters<typeof overlayEdge>[0] & { food: { x: number } }): 'left' | 'right' | null {
  if (!panelCoversFood(s)) return null
  return s.food.x >= SIZE / 2 ? 'left' : 'right'
}

export type Dir ='up' | 'down' | 'left' | 'right'
export type Cell = { x: number; y: number }
export type GameState = {
  snake: Cell[] // head first
  dir: Dir // direction of the last move
  queue: Dir[] // waiting turns, at most 2, oldest first
  food: Cell
  score: number
  status: 'ready' | 'running' | 'paused' | 'over'
  wrap: boolean // true: walls lead to the opposite side
  bonus: Bonus | null // the bonus food on the board, if any
  eaten: number // normal foods eaten since the last bonus food was placed
  sinceFood: number | null // moves since the last normal food; null before the first one of a game
  gain: number // points the last move scored
  meals: number // normal foods eaten in this game
  apples: number // normal and bonus foods eaten in this game
  streaks: number // meals eaten within STREAK_MOVES moves of the previous one, in this game
  rocks: Cell[] // blocks that end the game when the head enters
  ms: number // time the snake has run in this game; pauses and the countdown do not count
  hold: boolean // the beat after a restart: the snake waits, with the arrow ahead of the head
  count: number // resume countdown: 3, 2, 1 while the snake waits; 0 when none
  shrink: Bonus | null // the shrink fruit on the board, if any
  golden: boolean // the normal food is a golden apple worth triple points
}
export type Bonus = { cell: Cell; movesLeft: number }
export type Rand = () => number

const DELTA: Record<Dir, Cell> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
}
const OPPOSITE: Record<Dir, Dir> = { up: 'down', down: 'up', left: 'right', right: 'left' }
const KEYS: Record<string, Dir> = {
  arrowup: 'up', w: 'up',
  arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left',
  arrowright: 'right', d: 'right',
}

const MAX_QUEUE = 2

export const BONUS_EVERY = 5
export const BONUS_POINTS = 3
export const BONUS_MOVES = 15
export const STREAK_MOVES = 10
export const GOLDEN_CHANCE = 0.1
export const GOLDEN_POINTS = 3

export const foodKind = (r: number): 'golden' | 'normal' => (r < GOLDEN_CHANCE ? 'golden' : 'normal')
// Rolls on the top of the range, like the shrink fruit, so a rand of 0 never gives a golden apple.
const isGolden = (rand: Rand) => foodKind(1 - rand()) === 'golden'

// A food eaten within STREAK_MOVES moves of the previous one scores double.
export const mealPoints = (moves: number | null): number => (moves !== null && moves <= STREAK_MOVES ? 2 : 1)

const same = (a: Cell, b: Cell) => a.x === b.x && a.y === b.y

const outside = (c: Cell) => c.x < 0 || c.y < 0 || c.x >= SIZE || c.y >= SIZE

const MIN_TICK_MS = 80
const TICK_START_MS = 200
const TICK_STEP_MS = 10

// Every 10th apple of a game is a milestone.
export const isMilestone = (apples: number) => apples > 0 && apples % 10 === 0

export const tickMs =(score: number) => Math.max(MIN_TICK_MS, TICK_START_MS - TICK_STEP_MS * score)

// Holding the key of the current direction halves the interval; the level and the score rules do not change.
export const boostMs = (score: number, boost: boolean) => (boost ? tickMs(score) / 2 : tickMs(score))

// MAX reads at this level: the first one with the shortest interval.
export const TOP_LEVEL = (TICK_START_MS - MIN_TICK_MS) / TICK_STEP_MS + 1

// The level rises with each shorter interval, and reads MAX at the shortest one.
export const speedLevel = (score: number): number | 'MAX' => {
  const ms = tickMs(score)
  return ms === MIN_TICK_MS ? 'MAX' : (TICK_START_MS - ms) / TICK_STEP_MS + 1
}

export const keyToDir = (key: string): Dir | undefined => KEYS[key.toLowerCase()]

export const SWIPE_MIN_PX = 30

// A finger move is a swipe when it is long enough; the longer axis gives the direction.
export function swipeDir(dx: number, dy: number): Dir | undefined {
  if (Math.max(Math.abs(dx), Math.abs(dy)) < SWIPE_MIN_PX) return undefined
  if (Math.abs(dx) >= Math.abs(dy)) return dx > 0 ? 'right' : 'left'
  return dy > 0 ? 'down' : 'up'
}

function freeCells(taken: Cell[]): Cell[] {
  const free: Cell[] = []
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      if (!taken.some((c) => same(c, { x, y }))) free.push({ x, y })
    }
  }
  return free
}

export function placeFood(snake: Cell[], rand: Rand, rocks: Cell[] = []): Cell {
  const free = freeCells([...snake, ...rocks])
  return free[Math.floor(rand() * free.length)]
}

// The bonus food needs a cell that is free of the snake and of the normal food; null when none is left.
export function placeBonus(snake: Cell[], food: Cell, rand: Rand, rocks: Cell[] = []): Cell | null {
  const free = freeCells([...snake, food, ...rocks])
  return free[Math.floor(rand() * free.length)] ?? null
}

const wrapCell = (c: Cell): Cell => ({ x: (c.x + SIZE) % SIZE, y: (c.y + SIZE) % SIZE })

export const ROCK_EVERY = 5

export const SHRINK_MOVES = 10
export const SHRINK_CUT = 3
export const SHRINK_MIN = 2
const SHRINK_CHANCE = 1 / 8

// The shrink fruit needs a cell free of the snake, the foods and the rocks; null when none is left.
export function placeShrink(snake: Cell[], food: Cell, bonus: Bonus | null, rocks: Cell[], rand: Rand): Cell | null {
  const free = freeCells([...snake, food, ...(bonus ? [bonus.cell] : []), ...rocks])
  return free[Math.floor(rand() * free.length)] ?? null
}

// The snake loses up to SHRINK_CUT tail cells, but keeps SHRINK_MIN.
const shrinkSnake = (snake: Cell[]): Cell[] => snake.slice(0, Math.max(SHRINK_MIN, snake.length - SHRINK_CUT))

// A rock needs a free cell, and never the cell the head enters next; null when none is left.
export function placeRock(s: Pick<GameState, 'snake' | 'food' | 'bonus' | 'rocks' | 'wrap' | 'shrink'>, dir: Dir, rand: Rand): Cell | null {
  const ahead = { x: s.snake[0].x + DELTA[dir].x, y: s.snake[0].y + DELTA[dir].y }
  const free = freeCells([...s.snake, s.food, ...(s.bonus ? [s.bonus.cell] : []), ...(s.shrink ? [s.shrink.cell] : []),...s.rocks, s.wrap ? wrapCell(ahead) : ahead])
  return free[Math.floor(rand() * free.length)] ?? null
}

// The first apple sits ahead of the start heading (right) and off the outer ring, so the first goal is not stuck at a wall.
const firstFood = (snake: Cell[], rand: Rand): Cell => {
  const ahead = freeCells(snake).filter((c) => c.x > snake[0].x && [c.x, c.y].every((n) => n > 0 && n < SIZE - 1))
  return ahead[Math.floor(rand() * ahead.length)]
}

export function newGame(rand: Rand, wrap = false, status: GameState['status'] = 'running'): GameState {
  const mid = Math.floor(SIZE / 2)
  const snake = [{ x: mid, y: mid }, { x: mid - 1, y: mid }, { x: mid - 2, y: mid }]
  return { snake, dir: 'right', queue: [], food: firstFood(snake, rand), golden: isGolden(rand), score: 0, status, wrap, bonus: null, eaten: 0, meals: 0, apples: 0, streaks: 0, rocks: [], shrink: null, sinceFood: null, gain: 0, ms: 0, hold: false, count: 0 }
}

// With solid walls, a running head on the edge and heading out dies on its next move.
export function nearWall(s: Pick<GameState, 'status' | 'wrap' | 'snake' | 'dir'>): boolean {
  if (s.status !== 'running' || s.wrap) return false
  const inside = (n: number) => n >= 0 && n < SIZE
  const x = s.snake[0].x + DELTA[s.dir].x
  const y = s.snake[0].y + DELTA[s.dir].y
  return !inside(x) || !inside(y)
}

// Why the run ended, from the over state: the snake did not move, so the cell it entered is head + dir.
export function crashReason(s: Pick<GameState, 'snake' | 'dir' | 'wrap' | 'rocks'>): string {
  const next = { x: s.snake[0].x + DELTA[s.dir].x, y: s.snake[0].y + DELTA[s.dir].y }
  if (!s.wrap && outside(next)) return 'you hit the wall'
  return s.rocks.some((c) => same(c, wrapCell(next))) ? 'you hit a rock' : 'you bit yourself'
}

// One line of advice for the next run.
export const crashTip = (s: Pick<GameState, 'snake' | 'dir' | 'wrap' | 'rocks' | 'score'>): string | undefined => {
  const tip = {
    'you hit the wall': 'Turn before the edge, or press B.',
    'you bit yourself': 'Keep the tail path clear.',
    'you hit a rock': 'Look two cells ahead.',
  }[crashReason(s)]
  return tip && s.score === 0 ? 'Eat an apple to score.' : tip
}

// The edge the head ran into, for the board to mark; undefined for a body or rock crash.
export const hitWall = (s: Pick<GameState, 'snake' | 'dir' | 'wrap' | 'rocks'>): Dir | undefined =>
  crashReason(s) === 'you hit the wall' ? s.dir : undefined

// The body cell the head bit, for the board to mark; undefined for a wall or rock crash.
export const hitBody = (s: Pick<GameState, 'snake' | 'dir' | 'wrap' | 'rocks'>): Cell | undefined =>
  crashReason(s) === 'you bit yourself'
    ? wrapCell({ x: s.snake[0].x + DELTA[s.dir].x, y: s.snake[0].y + DELTA[s.dir].y })
    : undefined

// R starts a new game in the same wall mode; it does nothing before the first key.
export const restart = (state: GameState, rand: Rand): GameState =>
  state.status === 'ready' ? state : { ...newGame(rand, state.wrap), hold: true }

export const HOLD_MS = 600

export function turn(state: GameState, dir: Dir): GameState {
  if (state.hold) return turn({ ...state, hold: false }, dir)
  if (state.status === 'ready') {
    // The first key starts the game; a key against the heading only starts it.
    const queue = dir === state.dir || dir === OPPOSITE[state.dir] ? [] : [dir]
    return { ...state, queue, status: 'running' }
  }
  const last = state.queue[state.queue.length - 1] ?? state.dir
  if (state.status !== 'running' || state.queue.length >= MAX_QUEUE) return state
  if (dir === last || dir === OPPOSITE[last]) return state
  return { ...state, queue: [...state.queue, dir] }
}

// The cell the head enters on the next tick (a buffered turn counts); null when it holds food, a rock, the snake or is off the board.
export function aheadCell(s: GameState): { cell: Cell; dir: Dir } | null {
  const dir = s.queue[0] ?? s.dir
  const raw = { x: s.snake[0].x + DELTA[dir].x, y: s.snake[0].y + DELTA[dir].y }
  if (!s.wrap && outside(raw)) return null
  const cell = wrapCell(raw)
  const taken = [s.food, ...s.rocks, ...s.snake].some((c) => same(c, cell))
  return taken ? null : { cell, dir }
}

export function togglePause(state: GameState): GameState {
  if (state.status === 'over' || state.status === 'ready') return state
  return state.status === 'running' ? { ...state, status: 'paused', hold: false, count: 0 } : { ...state, status: 'running', count: 3 }
}

export const COUNT_MS = 1000

export const tickCount = (state: GameState): GameState => (state.count > 0 ? { ...state, count: state.count - 1 } : state)

export function pauseIfRunning(state: GameState): GameState {
  return state.status === 'running' ? { ...state, status: 'paused', hold: false, count: 0 } : state
}

// Whole seconds as m:ss: minutes have no padding.
export const formatTime = (ms: number) => `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, '0')}`

export function step(state: GameState, rand: Rand): GameState {
  if (state.status !== 'running' || state.count > 0 || state.hold) return state
  const ms = state.ms + tickMs(state.score)
  const [first, ...queue] = state.queue
  const dir = first ?? state.dir
  const d = DELTA[dir]
  const moved = { x: state.snake[0].x + d.x, y: state.snake[0].y + d.y }
  const head = state.wrap ? wrapCell(moved) : moved
  const eatsFood = same(head, state.food)
  const eatsBonus = state.bonus !== null && same(head, state.bonus.cell)
  const body = eatsFood || eatsBonus ? state.snake : state.snake.slice(0, -1)
  if (outside(head) || state.rocks.some((c) => same(c, head)) || body.some((c) => same(c, head))) return { ...state, dir, queue, status: 'over', ms }
  const eatsShrink = state.shrink !== null && same(head, state.shrink.cell)
  const grown = [head, ...body]
  const settled = settleFood(state, grown, eatsFood, eatsBonus, rand)
  const shrink = nextShrink(state, grown, settled.food, eatsFood, eatsShrink, rand)
  const snake = eatsShrink ? shrinkSnake(grown) : grown
  const meals = state.meals + (eatsFood ? 1 : 0)
  // Every ROCK_EVERY-th meal adds a rock; it is placed after the foods, so it avoids them.
  const rock = eatsFood && meals % ROCK_EVERY === 0 ? placeRock({ ...state, ...settled, shrink, snake: grown }, dir, rand) : null
  const golden = eatsFood ? isGolden(rand) : state.golden // rolled last, after every other random pick
  return { ...state, ms, snake, dir, queue, ...settled, shrink, meals, golden, rocks: rock ? [...state.rocks, rock] : state.rocks }
}

// An eaten shrink fruit is gone, an old one counts down, and a meal may start a new one when none is on the board.
function nextShrink(state: GameState, snake: Cell[], food: Cell, eatsFood: boolean, eatsShrink: boolean, rand: Rand): Bonus | null {
  if (state.shrink) return eatsShrink ? null : countDown(state.shrink)
  const cell = eatsFood && rand() >= 1 - SHRINK_CHANCE ? placeShrink(snake, food, state.bonus, state.rocks, rand) : null
  return cell && { cell, movesLeft: SHRINK_MOVES }
}

const countDown = (b: Bonus): Bonus | null => (b.movesLeft > 1 ? { ...b, movesLeft: b.movesLeft - 1 } : null)

// What the move changes besides the snake: the foods, the score and the count of eaten foods.
function settleFood(state: GameState, snake: Cell[], eatsFood: boolean, eatsBonus: boolean, rand: Rand) {
  // The shrink fruit blocks a cell like a rock does, for the new foods.
  const blocked = [...state.rocks, ...(state.shrink ? [state.shrink.cell] : [])]
  const food = eatsFood ? placeFood(snake, rand, blocked) : state.food
  const eaten = state.eaten + (eatsFood ? 1 : 0)
  const spawn = eaten >= BONUS_EVERY
  const moves = state.sinceFood === null ? null : state.sinceFood + 1
  const gain = (eatsFood ? mealPoints(moves) * (state.golden ? GOLDEN_POINTS : 1) : 0) + (eatsBonus ? BONUS_POINTS : 0)
  return {
    food,
    gain,
    sinceFood: eatsFood ? 0 : moves,
    apples: state.apples + (eatsFood || eatsBonus ? 1 : 0),
    streaks: state.streaks + (eatsFood && mealPoints(moves) === 2 ? 1 : 0),
    score: state.score + gain,
    eaten: spawn ? 0 : eaten,
    bonus: nextBonus(state.bonus, eatsBonus, spawn ? placeBonus(snake, food, rand, blocked) : null),
  }
}

// An eaten bonus is gone, an old one counts down and expires, and a fresh one starts at the full count.
function nextBonus(old: Bonus | null, eaten: boolean, fresh: Cell | null): Bonus | null {
  if (old && !eaten) return countDown(old)
  return fresh ? { cell: fresh, movesLeft: BONUS_MOVES } : null
}

export const TRAIL = 3

// The cells the tail left behind, newest first. A snake that did not advance from `before` is a new run: no trail.
export function trailAfter(trail: Cell[], before: Cell[], after: Cell[]): Cell[] {
  if (before === after) return trail
  if (!same(after[1] ?? after[0], before[0])) return []
  const left = before.filter((c) => !after.some((a) => same(a, c)))
  return [...left.reverse(), ...trail].slice(0, TRAIL)
}

// The resume countdown digit sits in the nearest free cell ahead of the head (up to 3 away), then beside it; null means no spot.
export function countdownCell(s: Pick<GameState, 'snake' | 'dir' | 'food' | 'bonus' | 'shrink' | 'rocks'>): Cell | null {
  const [h] = s.snake
  const d = DELTA[s.dir]
  const side = { x: d.y, y: d.x }
  const at = (k: number, m: number): Cell => ({ x: h.x + d.x * k + side.x * m, y: h.y + d.y * k + side.y * m })
  const taken = [...s.snake, s.food, ...s.rocks, ...[s.bonus?.cell, s.shrink?.cell].filter((c): c is Cell => !!c)]
  return (
    [at(1, 0), at(2, 0), at(3, 0), at(1, 1), at(1, -1)].find(
      (c) => !outside(c) && !taken.some((t) => t.x === c.x && t.y === c.y),
    ) ?? null
  )
}

// The tail keeps square corners on the side facing the body and rounds the free end, narrowed across the travel axis.
export function tailShape(prev: Cell, tail: Cell): { borderRadius: string; transform: string } {
  const step = (d: number) => (Math.abs(d) > 1 ? -Math.sign(d) : Math.sign(d)) // a wrap jump flips the sign
  const dx = step(tail.x - prev.x)
  const dy = step(tail.y - prev.y)
  const [tl, tr, br, bl] = dx > 0 ? [0, 1, 1, 0] : dx < 0 ? [1, 0, 0, 1] : dy > 0 ? [0, 0, 1, 1] : [1, 1, 0, 0]
  return {
    borderRadius: [tl, tr, br, bl].map((r) => (r ? '50%' : '0')).join(' '),
    transform: dx ? 'scaleY(0.72)' : 'scaleX(0.72)',
  }
}

// The browser tab title follows the state, so a hidden tab says what happened.
export const tabTitle = (status: GameState['status'], score: number): string =>
  status === 'ready' ? 'Snake' : `${status === 'paused' ? 'Paused · ' : status === 'over' ? 'Game over · ' : ''}Snake · ${score}`
