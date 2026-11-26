'use client'

import dynamicImport from 'next/dynamic'

const ChessGame = dynamicImport(
  () => import('@/components/chess/ChessGame'),
  {
    ssr: false,
    loading: () => (
      <div className="min-h-screen bg-[#14100b] flex items-center justify-center text-stone-300">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 rounded-full border-2 border-amber-400/30 border-t-amber-400 animate-spin" />
          <p className="text-sm text-white/50">Setting up the board…</p>
        </div>
      </div>
    ),
  },
)

export default function Home() {
  return <ChessGame />
}
