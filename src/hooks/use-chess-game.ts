'use client'

import { useRef, useState } from 'react'
import {
  Chess,
  type Color,
  type Move,
  type PieceSymbol,
  type Square,
} from 'chess.js'

export interface PieceEntry {
  id: number
  type: PieceSymbol
  color: Color
  square: Square
}

export interface GameStatus {
  turn: Color
  inCheck: boolean
  checkmate: boolean
  stalemate: boolean
  draw: boolean
  gameOver: boolean
}

export interface PendingPromotion {
  from: Square
  to: Square
  color: Color
}

let pieceIdCounter = 0

function readStatus(game: Chess): GameStatus {
  return {
    turn: game.turn(),
    inCheck: game.inCheck(),
    checkmate: game.isCheckmate(),
    stalemate: game.isStalemate(),
    draw: game.isDraw(),
    gameOver: game.isGameOver(),
  }
}

const CAPTURE_VALUES: Record<PieceSymbol, number> = {
  p: 1,
  n: 3,
  b: 3,
  r: 5,
  q: 9,
  k: 0,
}

function sortCaptures(list: PieceSymbol[]): PieceSymbol[] {
  return [...list].sort((a, b) => CAPTURE_VALUES[b] - CAPTURE_VALUES[a])
}

export function useChessGame() {
  const [game] = useState(() => new Chess())

  const buildPieces = (): PieceEntry[] => {
    const out: PieceEntry[] = []
    const board = game.board()
    for (const row of board) {
      for (const cell of row) {
        if (cell) {
          out.push({
            id: ++pieceIdCounter,
            type: cell.type,
            color: cell.color,
            square: cell.square,
          })
        }
      }
    }
    return out
  }

  const [pieces, setPieces] = useState<PieceEntry[]>(() => buildPieces())
  const [selected, setSelected] = useState<Square | null>(null)
  const [targets, setTargets] = useState<Map<Square, Move[]>>(new Map())
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(
    null,
  )
  const [historySan, setHistorySan] = useState<string[]>([])
  const [captured, setCaptured] = useState<{
    w: PieceSymbol[]
    b: PieceSymbol[]
  }>({ w: [], b: [] })
  const [pending, setPending] = useState<PendingPromotion | null>(null)
  const [status, setStatus] = useState<GameStatus>(() => readStatus(game))
  const [flipped, setFlipped] = useState(false)

  const refreshMeta = () => {
    setStatus(readStatus(game))
    setHistorySan(game.history())
    const hist = game.history({ verbose: true })
    const last = hist[hist.length - 1]
    setLastMove(last ? { from: last.from, to: last.to } : null)
    const capW: PieceSymbol[] = []
    const capB: PieceSymbol[] = []
    for (const m of hist) {
      if (m.captured) {
        if (m.color === 'w') capW.push(m.captured)
        else capB.push(m.captured)
      }
    }
    setCaptured({ w: sortCaptures(capW), b: sortCaptures(capB) })
  }

  const clearSelection = () => {
    setSelected(null)
    setTargets(new Map())
  }

  const executeMove = (
    from: Square,
    to: Square,
    promotion?: PieceSymbol,
  ) => {
    let move: Move
    try {
      move = game.move({ from, to, promotion })
    } catch {
      return
    }

    setPieces((prev) => {
      const capSquare = (
        move.flags.includes('e') ? move.to[0] + move.from[1] : move.to
      ) as Square
      let next = prev
      if (move.captured) {
        next = next.filter((p) => p.square !== capSquare)
      }
      next = next.map((p) => {
        if (p.square === move.from) {
          return {
            ...p,
            square: move.to,
            type: (move.promotion ?? p.type) as PieceSymbol,
          }
        }
        return p
      })
      if (move.flags.includes('k') || move.flags.includes('q')) {
        const rank = move.color === 'w' ? '1' : '8'
        const rookFrom = (move.flags.includes('k') ? 'h' : 'a') + rank
        const rookTo = ((move.flags.includes('k') ? 'f' : 'd') + rank) as Square
        next = next.map((p) =>
          p.square === rookFrom ? { ...p, square: rookTo } : p,
        )
      }
      return next
    })

    clearSelection()
    refreshMeta()
  }

  const selectSquare = (square: Square) => {
    if (pending) return
    if (game.isGameOver()) return

    if (selected) {
      if (square === selected) {
        clearSelection()
        return
      }
      const moves = targets.get(square)
      if (moves && moves.length > 0) {
        if (moves.some((m) => m.promotion)) {
          setPending({ from: selected, to: square, color: game.turn() })
          return
        }
        executeMove(selected, square)
        return
      }
    }

    const piece = pieces.find((p) => p.square === square)
    if (piece && piece.color === game.turn()) {
      const moves = game.moves({ square, verbose: true })
      const map = new Map<Square, Move[]>()
      for (const m of moves) {
        const arr = map.get(m.to)
        if (arr) arr.push(m)
        else map.set(m.to, [m])
      }
      setSelected(square)
      setTargets(map)
    } else {
      clearSelection()
    }
  }

  const completePromotion = (piece: 'q' | 'r' | 'b' | 'n') => {
    if (!pending) return
    const { from, to } = pending
    setPending(null)
    executeMove(from, to, piece)
  }

  const cancelPromotion = () => setPending(null)

  const undo = () => {
    const m = game.undo()
    if (!m) return
    setPending(null)
    clearSelection()
    setPieces(buildPieces())
    refreshMeta()
  }

  const reset = () => {
    game.reset()
    setPending(null)
    clearSelection()
    setPieces(buildPieces())
    refreshMeta()
  }

  return {
    pieces,
    selected,
    targets,
    lastMove,
    historySan,
    captured,
    pending,
    status,
    flipped,
    setFlipped,
    selectSquare,
    completePromotion,
    cancelPromotion,
    undo,
    reset,
  }
}
