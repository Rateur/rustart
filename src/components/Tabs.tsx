import { GlassCard, GlassTabs, type GlassTabsProps } from '@/components/liquid-glass'

/** Tabs on frosted glass: alone, they would read poorly over the covers. */
export function Tabs(props: GlassTabsProps<string>) {
  return (
    <GlassCard className="rounded-full" tint={0.5} blur={8}>
      <GlassTabs {...props} size="lg" className="bg-transparent! [&_label]:text-white! [&_button]:text-white!" highlightClassName="bg-white/25" />
    </GlassCard>
  )
}
