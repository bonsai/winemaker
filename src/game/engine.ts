import { BOARD_W, BOARD_H, BEHAVIOR, isMulti } from './types'
import type { Board, Cell, ElementType } from './types'

export type TickEvent =
  | { kind: 'evaporate' }
  | { kind: 'photosynthesis'; x: number; y: number }
  | { kind: 'fermentation'; x: number; y: number }
  | { kind: 'disinfection'; destroyed: number }

let nextId = 1
const newId = (): number => nextId++

export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_H }, () => Array<Cell | null>(BOARD_W).fill(null))
}

export function copyBoard(board: Board): Board {
  return board.map((row) => row.map((cell) => (cell ? { ...cell } : null)))
}

/* ------------------------------- generation ------------------------------ */

const INITIAL_POOL: [ElementType, number][] = [
  ['H2O', 28],
  ['CO2', 26],
  ['LIGHT', 10],
  ['YEAST', 14],
  ['O2', 6],
  ['PEST', 8],
  ['NH3', 8],
]

function randomInitialType(): ElementType {
  const total = INITIAL_POOL.reduce((sum, [, w]) => sum + w, 0)
  let r = Math.random() * total
  for (const [t, w] of INITIAL_POOL) {
    r -= w
    if (r <= 0) return t
  }
  return 'H2O'
}

/** Starts with ~50% of the board filled with random 1x1 elements. */
export function generateInitialBoard(): Board {
  const board = createEmptyBoard()
  for (let y = 0; y < BOARD_H; y++) {
    for (let x = 0; x < BOARD_W; x++) {
      if (Math.random() < 0.5) {
        board[y][x] = { id: newId(), type: randomInitialType(), anchor: false }
      }
    }
  }
  return board
}

/* ------------------------------ block helpers ---------------------------- */

/** Top-left cell of the 2x2 block containing (x, y); the cell itself for 1x1. */
export function findAnchor(board: Board, x: number, y: number): { x: number; y: number } | null {
  const cell = board[y]?.[x]
  if (!cell) return null
  if (!isMulti(cell.type)) return { x, y }
  for (let dy = -1; dy <= 0; dy++) {
    for (let dx = -1; dx <= 0; dx++) {
      const c = board[y + dy]?.[x + dx]
      if (c && c.id === cell.id && c.anchor) return { x: x + dx, y: y + dy }
    }
  }
  return { x, y }
}

function clearBlock(board: Board, ax: number, ay: number): void {
  for (let dy = 0; dy < 2; dy++) {
    for (let dx = 0; dx < 2; dx++) {
      board[ay + dy][ax + dx] = null
    }
  }
}

function placeBlock(board: Board, type: ElementType, ax: number, ay: number): Cell {
  const id = newId()
  for (let dy = 0; dy < 2; dy++) {
    for (let dx = 0; dx < 2; dx++) {
      board[ay + dy][ax + dx] = { id, type, anchor: dx === 0 && dy === 0 }
    }
  }
  return board[ay][ax]!
}

function blockFits(board: Board, ax: number, ay: number): boolean {
  if (ax < 0 || ay < 0 || ax + 1 >= BOARD_W || ay + 1 >= BOARD_H) return false
  for (let dy = 0; dy < 2; dy++) {
    for (let dx = 0; dx < 2; dx++) {
      if (board[ay + dy][ax + dx]) return false
    }
  }
  return true
}

/** Cells ringing a 2x2 block (the 12 surrounding positions, in bounds). */
function perimeterCells(ax: number, ay: number): { x: number; y: number }[] {
  const cells: { x: number; y: number }[] = []
  for (let dy = -1; dy <= 2; dy++) {
    for (let dx = -1; dx <= 2; dx++) {
      if (dx >= 0 && dx <= 1 && dy >= 0 && dy <= 1) continue
      const x = ax + dx
      const y = ay + dy
      if (x >= 0 && x < BOARD_W && y >= 0 && y < BOARD_H) cells.push({ x, y })
    }
  }
  return cells
}

/** Places `count` cells of `type` into empty spots nearest to (cx, cy). */
function spawnNear(board: Board, type: ElementType, count: number, cx: number, cy: number): number {
  const empties: { x: number; y: number }[] = []
  for (let y = 0; y < BOARD_H; y++) {
    for (let x = 0; x < BOARD_W; x++) {
      if (!board[y][x]) empties.push({ x, y })
    }
  }
  empties.sort((a, b) => {
    const da = Math.abs(a.x - cx) + Math.abs(a.y - cy)
    const db = Math.abs(b.x - cx) + Math.abs(b.y - cy)
    return da - db || a.y - b.y
  })
  const placed = Math.min(count, empties.length)
  for (let i = 0; i < placed; i++) {
    const { x, y } = empties[i]
    board[y][x] = { id: newId(), type, anchor: false }
  }
  return placed
}

/* -------------------------------- physics -------------------------------- */

/**
 * One physics pass:
 * - heavy 2x2 blocks sink as rigid units (never deforming),
 * - falling 1x1 elements drop one cell,
 * - O2 floats upward and evaporates at the top row.
 */
export function stepPhysics(board: Board): TickEvent[] {
  const events: TickEvent[] = []

  // Heavy blocks, bottom-up so each block moves at most one cell per tick.
  for (let y = BOARD_H - 2; y >= 0; y--) {
    for (let x = 0; x < BOARD_W - 1; x++) {
      const c = board[y][x]
      if (!c?.anchor || !isMulti(c.type)) continue
      if (y + 2 >= BOARD_H) continue
      if (board[y + 2][x] || board[y + 2][x + 1]) continue
      const type = c.type
      const id = c.id
      clearBlock(board, x, y)
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          board[y + 1 + dy][x + dx] = { id, type, anchor: dx === 0 && dy === 0 }
        }
      }
    }
  }

  // Falling 1x1 elements, bottom-up.
  for (let y = BOARD_H - 2; y >= 0; y--) {
    for (let x = 0; x < BOARD_W; x++) {
      const c = board[y][x]
      if (c && BEHAVIOR[c.type] === 'fall' && !board[y + 1][x]) {
        board[y + 1][x] = c
        board[y][x] = null
      }
    }
  }

  // Floating gas, top-down.
  for (let y = 1; y < BOARD_H; y++) {
    for (let x = 0; x < BOARD_W; x++) {
      const c = board[y][x]
      if (c && BEHAVIOR[c.type] === 'float' && !board[y - 1][x]) {
        board[y - 1][x] = c
        board[y][x] = null
      }
    }
  }

  // Gas reaching the top row evaporates.
  let evaporated = false
  for (let x = 0; x < BOARD_W; x++) {
    const c = board[0][x]
    if (c && BEHAVIOR[c.type] === 'float') {
      board[0][x] = null
      evaporated = true
    }
  }
  if (evaporated) events.push({ kind: 'evaporate' })

  return events
}

/* ------------------------------- reactions -------------------------------- */

/** Automatic reactions: fermentation (4 yeast + glucose) and disinfection. */
export function runReactions(board: Board): TickEvent[] {
  const events: TickEvent[] = []

  // Fermentation: glucose (2x2) touching 4+ yeast -> alcohol (2x2) + O2 x4.
  for (let y = 0; y < BOARD_H; y++) {
    for (let x = 0; x < BOARD_W; x++) {
      const c = board[y][x]
      if (!c?.anchor || c.type !== 'GLUCOSE') continue
      const ring = perimeterCells(x, y)
      const yeast = ring.filter((p) => board[p.y][p.x]?.type === 'YEAST')
      if (yeast.length < 4) continue
      for (const p of yeast.slice(0, 4)) board[p.y][p.x] = null
      for (let dy = 0; dy < 2; dy++) {
        for (let dx = 0; dx < 2; dx++) {
          const t = board[y + dy][x + dx]!
          board[y + dy][x + dx] = { ...t, type: 'ALCOHOL' }
        }
      }
      spawnNear(board, 'O2', 4, x + 1, y + 1)
      events.push({ kind: 'fermentation', x, y })
    }
  }

  // Disinfection: alcohol (2x2) adjacent to pest / NH3 destroys the contaminant.
  let destroyed = 0
  for (let y = 0; y < BOARD_H; y++) {
    for (let x = 0; x < BOARD_W; x++) {
      const c = board[y][x]
      if (!c?.anchor || c.type !== 'ALCOHOL') continue
      for (const p of perimeterCells(x, y)) {
        const t = board[p.y][p.x]?.type
        if (t === 'PEST' || t === 'NH3') {
          board[p.y][p.x] = null
          destroyed++
        }
      }
    }
  }
  if (destroyed > 0) events.push({ kind: 'disinfection', destroyed })

  return events
}

/* ----------------------------- photosynthesis ----------------------------- */

const PHOTO_RADIUS = 4

/**
 * Manual reaction triggered by clicking a LIGHT cell.
 * Requires H2O x6, CO2 x6 and LIGHT x6 within the surrounding area.
 * Consumes 6 H2O + 6 CO2 (light catalyzes) and produces
 * glucose (2x2) x1 + O2 x6.
 */
export function tryPhotosynthesis(board: Board, x: number, y: number): TickEvent[] | null {
  if (board[y][x]?.type !== 'LIGHT') return null

  const waters: { x: number; y: number }[] = []
  const carbons: { x: number; y: number }[] = []
  const lights: { x: number; y: number }[] = []
  for (let py = Math.max(0, y - PHOTO_RADIUS); py <= Math.min(BOARD_H - 1, y + PHOTO_RADIUS); py++) {
    for (let px = Math.max(0, x - PHOTO_RADIUS); px <= Math.min(BOARD_W - 1, x + PHOTO_RADIUS); px++) {
      const t = board[py][px]?.type
      if (t === 'H2O') waters.push({ x: px, y: py })
      else if (t === 'CO2') carbons.push({ x: px, y: py })
      else if (t === 'LIGHT') lights.push({ x: px, y: py })
    }
  }
  if (waters.length < 6 || carbons.length < 6 || lights.length < 6) return null

  // Find the empty 2x2 spot closest to the clicked light.
  let spot: { x: number; y: number } | null = null
  let best = Infinity
  for (let ay = 0; ay + 1 < BOARD_H; ay++) {
    for (let ax = 0; ax + 1 < BOARD_W; ax++) {
      if (!blockFits(board, ax, ay)) continue
      const d = Math.abs(ax - x) + Math.abs(ay - y)
      if (d < best) {
        best = d
        spot = { x: ax, y: ay }
      }
    }
  }
  if (!spot) return null

  const nearest = (list: { x: number; y: number }[]) =>
    [...list].sort(
      (a, b) =>
        Math.abs(a.x - x) + Math.abs(a.y - y) - (Math.abs(b.x - x) + Math.abs(b.y - y)),
    )
  for (const p of nearest(waters).slice(0, 6)) board[p.y][p.x] = null
  for (const p of nearest(carbons).slice(0, 6)) board[p.y][p.x] = null

  placeBlock(board, 'GLUCOSE', spot.x, spot.y)
  spawnNear(board, 'O2', 6, spot.x, spot.y)

  return [{ kind: 'photosynthesis', x: spot.x, y: spot.y }]
}

/* --------------------------------- status --------------------------------- */

export function countElements(board: Board): Record<ElementType, number> {
  const counts = {
    H2O: 0, CO2: 0, LIGHT: 0, YEAST: 0,
    GLUCOSE: 0, ALCOHOL: 0, O2: 0, PEST: 0, NH3: 0,
  }
  for (const row of board) {
    for (const cell of row) {
      if (cell) counts[cell.type]++
    }
  }
  return counts
}

/** Clear condition: no pests, no NH3, and at least one alcohol. */
export function checkWin(board: Board): boolean {
  const c = countElements(board)
  return c.PEST === 0 && c.NH3 === 0 && c.ALCOHOL >= 4
}
