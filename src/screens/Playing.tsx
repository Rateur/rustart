import { useEffect, useState } from 'react'

import { quitGame, type Game } from '@/backend'
import { GlassButton } from '@/components/liquid-glass'
import { t } from '@/i18n'

export function Playing({ game }: { game: Game }) {
  const [quitting, setQuitting] = useState(false)
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    const timer = setInterval(() => setSeconds((now) => now + 1), 1000)
    return () => clearInterval(timer)
  }, [])
  const clock = t.clock(Math.floor(seconds / 60), seconds % 60)
  return (
    <main className="absolute inset-0 flex flex-col items-center justify-end gap-6 px-6 pb-24 text-center">
      <h1 className="text-[clamp(40px,5.4vw,84px)] leading-[1.02] font-bold tracking-[-0.035em] text-balance">{game.name}</h1>
      <p className="text-xl text-white/85 tabular-nums">{t.launchedFor(clock)}</p>
      <GlassButton
        size="lg"
        className="text-[17px]"
        disabled={quitting}
        onClick={() => {
          setQuitting(true)
          quitGame()
        }}
      >
        {quitting ? t.quitting : t.quitGame}
      </GlassButton>
    </main>
  )
}
