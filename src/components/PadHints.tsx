import { GlassCard } from '@/components/liquid-glass'
import { t } from '@/i18n'

const hints = [
  { label: t.select, shape: <path d="M8 8l8 8M16 8l-8 8" /> },
  { label: t.back, shape: <circle cx="12" cy="12" r="5" /> },
]

export function PadHints() {
  return (
    <div aria-hidden className="absolute top-7 right-[clamp(20px,5vw,80px)] z-20">
      <GlassCard className="flex h-12 items-center gap-5 rounded-full px-5 text-[15px] font-medium" tint={0.5} blur={8}>
        <span><b className="font-semibold">L1 R1</b> {t.tab}</span>
        {hints.map(({ label, shape }) => (
          <span key={label} className="flex items-center gap-1.5">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="size-6 rounded-full bg-white/20">{shape}</svg>
            {label}
          </span>
        ))}
      </GlassCard>
    </div>
  )
}
