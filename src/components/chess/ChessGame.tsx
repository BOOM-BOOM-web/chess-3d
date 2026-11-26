'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Color, PieceSymbol } from 'chess.js'
import { Crown, Eye, EyeOff, FlipHorizontal2, RotateCcw, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import Scene3D from './Scene3D'
import { useChessGame } from '@/hooks/use-chess-game'

const PIECE_GLYPHS: Record<Color, Record<PieceSymbol, string>> = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' },
}

const VALUES: Record<PieceSymbol, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

const PROMO_ORDER: Array<'q' | 'r' | 'b' | 'n'> = ['q', 'r', 'b', 'n']

function stateBadgeClasses(label: string): string {
  if (label === 'Checkmate') return 'bg-red-500/90 text-white border-transparent'
  if (label === 'Draw') return 'bg-stone-300/90 text-stone-900 border-transparent'
  return 'bg-amber-400/90 text-amber-950 border-transparent'
}

function CapturedRow({
  label,
  pieces,
  color,
  advantage,
}: {
  label: string
  pieces: PieceSymbol[]
  color: Color
  advantage: number
}) {
  return (
    <div className="flex items-center justify-between gap-2 rounded-lg bg-black/25 px-2.5 py-1.5">
      <span className="text-xs text-white/50 shrink-0">{label}</span>
      <span className="text-lg leading-none tracking-wide flex-1 text-right">
        {pieces.length === 0 ? (
          <span className="text-xs text-white/25">nothing yet</span>
        ) : (
          pieces.map((t, i) => (
            <span key={`${t}-${i}`}>{PIECE_GLYPHS[color][t]}</span>
          ))
        )}
      </span>
      {advantage > 0 && (
        <span className="text-xs font-semibold text-amber-300 shrink-0">
          +{advantage}
        </span>
      )}
    </div>
  )
}

export default function ChessGame() {
  const game = useChessGame()
  const { status, captured, historySan } = game
  const historyRef = useRef<HTMLDivElement>(null)
  const [uiHidden, setUiHidden] = useState(false)

  const toggleUi = useCallback(() => setUiHidden((h) => !h), [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'h') toggleUi()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleUi])

  useEffect(() => {
    const el = historyRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [historySan.length])

  const materialAdvantage = (side: Color) => {
    const own = captured[side].reduce((s, t) => s + VALUES[t], 0)
    const other = captured[side === 'w' ? 'b' : 'w'].reduce(
      (s, t) => s + VALUES[t],
      0,
    )
    return own - other
  }

  const resultText = status.checkmate
    ? `Checkmate — ${status.turn === 'w' ? 'Black' : 'White'} wins`
    : status.stalemate
      ? 'Draw — stalemate'
      : status.draw
        ? 'Draw'
        : `${status.turn === 'w' ? 'White' : 'Black'} to move`

  const badge = status.checkmate
    ? { label: 'Checkmate' }
    : status.draw
      ? { label: 'Draw' }
      : status.inCheck
        ? { label: 'Check' }
        : null

  const rows: Array<{ n: number; w: string; b?: string }> = []
  for (let i = 0; i < historySan.length; i += 2) {
    rows.push({
      n: i / 2 + 1,
      w: historySan[i],
      b: historySan[i + 1],
    })
  }
  const lastIdx = historySan.length - 1

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#171209] via-[#1b140c] to-[#0f0b07] text-stone-100 flex flex-col">
      <button
        onClick={toggleUi}
        className={`fixed z-50 bottom-3 right-3 flex items-center gap-2 rounded-full border px-3 py-2 text-xs font-medium transition-opacity shadow-lg ${
          uiHidden
            ? 'border-white/20 bg-black/60 text-white/80 hover:bg-black/80 opacity-60 hover:opacity-100'
            : 'border-white/15 bg-white/5 text-white/70 hover:bg-white/10 hover:text-white'
        }`}
        aria-label={uiHidden ? 'Show interface' : 'Hide interface'}
        title={uiHidden ? 'Show interface (H)' : 'Hide interface (H)'}
      >
        {uiHidden ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
        {uiHidden ? 'Show UI' : 'Hide UI'}
      </button>

      <header
        className={`border-b border-white/10 px-4 py-3 flex items-center justify-between gap-3 ${
          uiHidden ? 'hidden' : ''
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-400/15 border border-amber-300/25">
            <Crown className="h-5 w-5 text-amber-300" />
          </span>
          <div>
            <h1 className="text-base font-semibold leading-tight">3D Chess</h1>
            <p className="text-xs text-white/45 leading-tight">
              Click to play · drag to orbit
            </p>
          </div>
        </div>
        {badge ? (
          <span
            className={`rounded-full border px-3 py-1 text-xs font-semibold ${stateBadgeClasses(badge.label)}`}
          >
            {badge.label}
          </span>
        ) : (
          <span className="text-sm text-white/60 hidden sm:block">
            {status.turn === 'w' ? 'White' : 'Black'} to move
          </span>
        )}
      </header>

      <div
        className={`flex-1 flex flex-col lg:flex-row gap-4 p-4 max-w-[1400px] w-full mx-auto ${
          uiHidden ? 'max-w-none' : ''
        }`}
      >
        <section
          className={`relative flex-1 min-h-[440px] lg:min-h-0 rounded-2xl overflow-hidden bg-[#191310] ${
            uiHidden ? 'border-0' : 'border border-white/10'
          }`}
        >
          <div className="absolute inset-0">
            <Scene3D
              pieces={game.pieces}
              selected={game.selected}
              targets={game.targets}
              lastMove={game.lastMove}
              status={status}
              flipped={game.flipped}
              onSelectSquare={game.selectSquare}
            />
          </div>
          {status.gameOver && (
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <div className="rounded-xl bg-black/65 backdrop-blur px-6 py-3 text-center border border-white/15">
                <p className="text-lg font-semibold">
                  {status.checkmate
                    ? `Checkmate — ${status.turn === 'w' ? 'Black' : 'White'} wins`
                    : 'Draw'}
                </p>
                <p className="text-xs text-white/60 mt-0.5">
                  Use “Undo” or “New game” to keep playing
                </p>
              </div>
            </div>
          )}
          <div
            className={`absolute bottom-2.5 inset-x-0 text-center text-[11px] text-white/40 pointer-events-none ${
              uiHidden ? 'hidden' : ''
            }`}
          >
            Drag to orbit · Scroll / pinch to zoom · Click a piece, then a highlighted square
          </div>
        </section>

        <aside
          className={`w-full lg:w-80 shrink-0 flex-col gap-4 lg:max-h-[calc(100vh-5rem)] lg:overflow-y-auto lg:pr-1 ${
            uiHidden ? 'hidden' : 'flex'
          }`}
        >
          <Card className="bg-white/[0.04] border-white/10">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-white/70 font-medium">
                Game status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              <div className="flex items-center gap-2.5">
                <span
                  className={`h-3.5 w-3.5 rounded-full border shrink-0 ${
                    status.turn === 'w'
                      ? 'bg-stone-100 border-stone-300'
                      : 'bg-stone-900 border-stone-500'
                  }`}
                />
                <span className="font-medium text-[15px]">{resultText}</span>
              </div>
              <CapturedRow
                label="White took"
                pieces={captured.w}
                color="b"
                advantage={materialAdvantage('w')}
              />
              <CapturedRow
                label="Black took"
                pieces={captured.b}
                color="w"
                advantage={materialAdvantage('b')}
              />
            </CardContent>
          </Card>

          <Card className="bg-white/[0.04] border-white/10">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-white/70 font-medium">
                Moves
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div
                ref={historyRef}
                className="max-h-56 overflow-y-auto rounded-lg bg-black/25 p-2 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-white/15"
              >
                {rows.length === 0 ? (
                  <p className="text-xs text-white/40 p-1">
                    No moves yet — White opens.
                  </p>
                ) : (
                  rows.map((r) => (
                    <div
                      key={r.n}
                      className="grid grid-cols-[2.2rem_1fr_1fr] items-center rounded px-1 py-0.5 text-sm font-mono"
                    >
                      <span className="text-white/35 text-xs">{r.n}.</span>
                      <span
                        className={`px-1.5 py-0.5 rounded ${
                          2 * r.n - 2 === lastIdx
                            ? 'bg-amber-400/15 text-amber-200'
                            : 'text-white/85'
                        }`}
                      >
                        {r.w}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded ${
                          r.b !== undefined && 2 * r.n - 1 === lastIdx
                            ? 'bg-amber-400/15 text-amber-200'
                            : 'text-white/85'
                        }`}
                      >
                        {r.b ?? ''}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>

          <Card className="bg-white/[0.04] border-white/10">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm text-white/70 font-medium">
                Controls
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-3 gap-2">
                <Button
                  variant="outline"
                  onClick={game.undo}
                  disabled={historySan.length === 0}
                  className="h-auto flex-col gap-1 py-2.5 border-white/15 bg-white/5 hover:bg-white/10 hover:text-white"
                >
                  <Undo2 className="h-4 w-4" />
                  <span className="text-xs font-medium">Undo</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={() => game.setFlipped(!game.flipped)}
                  className="h-auto flex-col gap-1 py-2.5 border-white/15 bg-white/5 hover:bg-white/10 hover:text-white"
                >
                  <FlipHorizontal2 className="h-4 w-4" />
                  <span className="text-xs font-medium">Flip view</span>
                </Button>
                <Button
                  variant="outline"
                  onClick={game.reset}
                  className="h-auto flex-col gap-1 py-2.5 border-white/15 bg-white/5 hover:bg-white/10 hover:text-white"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span className="text-xs font-medium">New game</span>
                </Button>
              </div>
            </CardContent>
          </Card>

          <p className="text-[11px] text-white/35 px-1 pb-1">
            Full rules included: castling, en passant, promotion, check and
            checkmate detection. Press H to hide the interface.
          </p>
        </aside>
      </div>

      <Dialog
        open={!!game.pending}
        onOpenChange={(open) => {
          if (!open) game.cancelPromotion()
        }}
      >
        <DialogContent className="max-w-[320px] bg-[#211a12] border-white/15 text-stone-100">
          <DialogHeader>
            <DialogTitle>Promote pawn</DialogTitle>
            <DialogDescription className="text-white/55">
              Choose a piece for your pawn reaching the far rank.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-4 gap-2">
            {PROMO_ORDER.map((t) => (
              <button
                key={t}
                onClick={() => game.completePromotion(t)}
                className="h-16 rounded-lg border border-white/15 bg-white/5 hover:bg-amber-400/20 text-3xl leading-none flex items-center justify-center transition-colors"
                aria-label={`Promote to ${t}`}
              >
                {game.pending && PIECE_GLYPHS[game.pending.color][t]}
              </button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
