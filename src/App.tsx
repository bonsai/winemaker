import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { BOARD_W, BOARD_H, isMulti } from './game/types'
import type { Board, ElementType } from './game/types'
import {
  checkWin,
  copyBoard,
  countElements,
  findAnchor,
  generateInitialBoard,
  runReactions,
  stepPhysics,
  tryPhotosynthesis,
} from './game/engine'
import type { TickEvent } from './game/engine'
import { play } from './sfx'
import { strings } from './i18n'
import type { Lang } from './i18n'
import TaskViewer from './TaskViewer'
import SettingPanel from './SettingPanel'

const TICK_MS = 420

const CELL_STYLE: Record<ElementType, { symbol: string; className: string; dot: string }> = {
  H2O: { symbol: 'H₂O', className: 'bg-white/80 text-slate-800 font-bold', dot: 'bg-white/80' },
  CO2: { symbol: 'CO₂', className: 'bg-white/25 text-white/90', dot: 'bg-white/30' },
  LIGHT: {
    symbol: '☀',
    className: 'bg-yellow-300 text-yellow-900 shadow-[0_0_10px_2px_rgba(250,204,21,0.55)]',
    dot: 'bg-yellow-300',
  },
  YEAST: { symbol: '🦠', className: 'bg-amber-900 text-amber-100', dot: 'bg-amber-800' },
  GLUCOSE: { symbol: 'C₆', className: 'bg-green-700 text-green-100 font-bold', dot: 'bg-green-600' },
  ALCOHOL: { symbol: '🍷', className: 'bg-purple-700 text-purple-100 font-bold', dot: 'bg-purple-600' },
  O2: { symbol: 'O₂', className: 'bg-sky-300/90 text-slate-900 font-bold', dot: 'bg-sky-300' },
  PEST: { symbol: '🐛', className: 'bg-red-600 animate-pulse', dot: 'bg-red-600' },
  NH3: { symbol: 'NH₃', className: 'bg-rose-900 text-rose-100 font-bold', dot: 'bg-rose-800' },
}

const HUD_ORDER: ElementType[] = [
  'H2O', 'CO2', 'O2', 'LIGHT', 'YEAST', 'GLUCOSE', 'ALCOHOL', 'PEST', 'NH3',
]

interface Cutin {
  key: number
  title: string
  formula: string
}

export default function App() {
  const [board, setBoard] = useState<Board>(() => generateInitialBoard())
  const boardRef = useRef<Board>(board)
  const [selected, setSelected] = useState<{ x: number; y: number } | null>(null)
  const [won, setWon] = useState(false)
  const [cutin, setCutin] = useState<Cutin | null>(null)
  const cutinTimer = useRef<number | null>(null)
  const [lang, setLang] = useState<Lang>('en')
  const [debug, setDebug] = useState(false)
  const [tasksOpen, setTasksOpen] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const t = strings[lang]

  const counts = useMemo(() => countElements(board), [board])

  const showCutin = (title: string, formula: string) => {
    setCutin({ key: Date.now(), title, formula })
    if (cutinTimer.current) window.clearTimeout(cutinTimer.current)
    cutinTimer.current = window.setTimeout(() => setCutin(null), 1650)
  }

  const handleEvents = (events: TickEvent[]) => {
    let evaporated = false
    for (const e of events) {
      switch (e.kind) {
        case 'evaporate':
          evaporated = true
          break
        case 'photosynthesis':
          play('photosynthesis')
          showCutin(t.cutinPhotosynthesis, '6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂')
          break
        case 'fermentation':
          play('fermentation')
          showCutin(t.cutinFermentation, 'C₆H₁₂O₆ → 2C₂H₅OH + 4O₂')
          break
        case 'disinfection':
          play('pest_destroy')
          showCutin(
            t.cutinDisinfection,
            lang === 'en'
              ? 'C₂H₅OH sterilizes the contaminants'
              : 'C₂H₅OH が汚染物質を無毒化',
          )
          break
      }
    }
    if (evaporated) play('evaporate')
  }

  // Game loop: physics -> reactions -> win check.
  useEffect(() => {
    if (won) return
    const id = window.setInterval(() => {
      const b = boardRef.current
      const events = stepPhysics(b)
      events.push(...runReactions(b))
      handleEvents(events)
      setBoard(copyBoard(b))
      if (checkWin(b)) setWon(true)
    }, TICK_MS)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [won, lang])

  useEffect(() => {
    return () => {
      if (cutinTimer.current) window.clearTimeout(cutinTimer.current)
    }
  }, [])

  const onCellClick = (x: number, y: number) => {
    if (won) return
    const b = boardRef.current
    const cell = b[y][x]

    // Finish a pending swap?
    if (selected) {
      const sel = b[selected.y][selected.x]
      const adjacent = Math.abs(selected.x - x) + Math.abs(selected.y - y) === 1
      if (adjacent && sel && !isMulti(sel.type) && (!cell || !isMulti(cell.type))) {
        b[selected.y][selected.x] = cell
        b[y][x] = sel
        setSelected(null)
        setBoard(copyBoard(b))
        play('swap')
        return
      }
    }

    // Clicking light attempts photosynthesis; falls back to normal selection.
    if (cell?.type === 'LIGHT') {
      const events = tryPhotosynthesis(b, x, y)
      if (events) {
        handleEvents(events)
        setSelected(null)
        setBoard(copyBoard(b))
        return
      }
    }

    if (cell && !isMulti(cell.type)) {
      setSelected({ x, y })
      play('click')
    } else {
      setSelected(null)
    }
  }

  const restart = () => {
    boardRef.current = generateInitialBoard()
    setBoard(copyBoard(boardRef.current))
    setSelected(null)
    setWon(false)
  }

  const toggleDebug = () => {
    const next = !debug
    setDebug(next)
    if (!next) setLang('en')
  }

  return (
    <div
      className="min-h-screen overflow-hidden bg-gradient-to-b from-slate-950 via-purple-950/80 to-slate-900 text-white"
      onContextMenu={(e) => e.preventDefault()}
    >
      <header className="px-4 pt-4 pb-1 text-center">
        <h1 className="text-xl sm:text-2xl font-black bg-gradient-to-r from-purple-300 via-green-300 to-amber-200 bg-clip-text text-transparent">
          {t.title}
        </h1>
        <p className="mt-1 text-[11px] text-white/50">{t.subtitle}</p>
      </header>

      <main className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-3 px-3 pb-24">
        {/* Left pane: Alchemy Manual + Simulation Status */}
        <aside className="order-3 lg:order-1 w-full max-w-xl lg:w-80 shrink-0 rounded-lg border border-white/10 bg-white/5 p-4 text-xs leading-relaxed backdrop-blur">
          {/* Alchemy Manual */}
          <div className="w-72 h-48 mb-4">
            <img src="/assets/manual-animated.svg" alt="Bio-Alchemy Manual" className="w-full h-full object-contain" />
          </div>

          {/* Simulation Status */}
          <div className="mt-4 border-t border-white/10 pt-3">
            <h2 className="mb-2 text-base font-bold">{t.status}</h2>
            <ul className="space-y-1 text-xs">
              {HUD_ORDER.map((type) => (
                <li key={type} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 text-white/75">
                    <span className={`inline-block h-2 w-2 rounded-full ${CELL_STYLE[type].dot}`} />
                    {t.counts[type]}
                  </span>
                  <span className="font-mono text-white/90">
                    {isMulti(type) ? counts[type] / 4 : counts[type]}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Setting  */}
          <div className="mt-4 border-t border-white/10 pt-3">
            <button
              onClick={() => setShowSettings(true)}
              className="flex items-center gap-2 w-full rounded-lg bg-white/5 hover:bg-white/10 px-3 py-2 transition-colors"
            >
              <span className="text-lg">⚙</span>
              <span className="text-sm font-semibold">{t.setting}</span>
            </button>
          </div>
        </aside>

        {/* Right pane: Board */}
        <section className="order-1 lg:order-2">
          <div
            className="inline-block rounded-lg border border-white/15 bg-slate-950/70 p-1.5 shadow-[0_0_40px_rgba(0,0,0,0.6)]"
            style={{ '--cell': 'min(8.5vw, 5.2vh)' } as CSSProperties}
          >
            <div
              className="grid"
              style={{
                gridTemplateColumns: `repeat(${BOARD_W}, var(--cell))`,
                gridTemplateRows: `repeat(${BOARD_H}, var(--cell))`,
                fontSize: 'calc(var(--cell) * 0.34)',
              }}
            >
              {board.map((row, y) =>
                row.map((cell, x) => {
                  const key = `${x}-${y}`
                  const isSelected = selected?.x === x && selected?.y === y
                  if (!cell) {
                    return (
                      <button
                        key={key}
                        onClick={() => onCellClick(x, y)}
                        className="border border-solid border-white/10 bg-black/30"
                        aria-label={`empty ${x},${y}`}
                      />
                    )
                  }
                  const style = CELL_STYLE[cell.type]
                  const multi = isMulti(cell.type)
                  const anchor = findAnchor(board, x, y)
                  const dx = multi && anchor ? x - anchor.x : 0
                  const dy = multi && anchor ? y - anchor.y : 0
                  const round = multi
                    ? dy === 0
                      ? dx === 0
                        ? 'rounded-tl'
                        : 'rounded-tr'
                      : dx === 0
                        ? 'rounded-bl'
                        : 'rounded-br'
                    : ''
                  const hideBorder = multi
                    ? `${dx === 0 ? 'border-r-0' : ''} ${dy === 0 ? 'border-b-0' : ''}`
                    : ''
                  return (
                    <button
                      key={key}
                      onClick={() => onCellClick(x, y)}
                      className={`border border-solid border-white/10 ${style.className} ${round} ${hideBorder} flex items-center justify-center leading-none ${
                        isSelected ? 'ring-2 ring-yellow-300 z-10' : ''
                      }`}
                      aria-label={`${cell.type} ${x},${y}`}
                    >
                      {multi ? (cell.anchor ? style.symbol : null) : style.symbol}
                    </button>
                  )
                }),
              )}
            </div>
          </div>
        </section>

      </main>

      {/* Chemical formula cut-in */}
      {cutin && (
        <div
          key={cutin.key}
          className="animate-cutin pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
        >
          <div className="rounded-xl border border-white/30 bg-black/75 px-8 py-5 text-center shadow-2xl backdrop-blur">
            <div className="text-2xl font-black tracking-widest text-yellow-300">
              {cutin.title}
            </div>
            <div className="mt-1 font-mono text-sm text-white/90">{cutin.formula}</div>
          </div>
        </div>
      )}

      {/* Victory */}
      {won && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 backdrop-blur-sm">
          <div className="animate-victory mx-4 max-w-[90vw] rounded-2xl border border-green-400/40 bg-slate-900/95 p-8 text-center">
            <div className="text-4xl">🍷</div>
            <h2 className="mt-2 text-2xl font-black text-green-300">{t.victory}</h2>
            <p className="mt-1 text-sm text-white/60">{t.victorySub}</p>
            <button
              onClick={restart}
              className="mt-5 rounded-lg bg-purple-600 px-5 py-2 font-semibold hover:bg-purple-500"
            >
              {t.playAgain}
            </button>
          </div>
        </div>
      )}

      {/* Debug corner */}
      <div className="fixed bottom-2 right-2 z-40 flex flex-col items-end gap-2">
        {debug && (
          <div className="w-48 rounded-lg border border-white/15 bg-slate-900/95 p-3 text-xs space-y-2">
            <div className="font-bold">{t.debug}</div>
            <div className="flex gap-1">
              <button
                onClick={() => setLang('en')}
                className={`flex-1 rounded px-2 py-1 ${
                  lang === 'en' ? 'bg-purple-600' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                English
              </button>
              <button
                onClick={() => setLang('ja')}
                className={`flex-1 rounded px-2 py-1 ${
                  lang === 'ja' ? 'bg-purple-600' : 'bg-white/10 hover:bg-white/20'
                }`}
              >
                日本語
              </button>
            </div>
            <button
              onClick={() => setTasksOpen(true)}
              className="w-full rounded bg-white/10 px-2 py-1 hover:bg-white/20"
            >
              View Tasks (DEV)
            </button>
          </div>
        )}
        <button
          onClick={toggleDebug}
          className="h-4 w-4 rounded-full border border-white/20 bg-white/10 hover:bg-white/30"
          title="debug"
          aria-label="debug toggle"
        />
      </div>

      {tasksOpen && <TaskViewer onClose={() => setTasksOpen(false)} />}
      {showSettings && <SettingPanel onClose={() => setShowSettings(false)} />}
    </div>
  )
}
