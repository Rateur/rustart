import { GlassCard, GlassTabs, type GlassTabsProps } from '@/components/liquid-glass'

/** Tabs on frosted glass: alone, they would read poorly over the covers. The chosen one sits on the library's own
 * opaque pill: the lens that slides between tabs takes that colour, and a see-through one would settle white. */
export function Tabs(props: GlassTabsProps<string>) {
  return (
    <GlassCard className="rounded-full" tint={0.5} blur={8}>
      <GlassTabs {...props} size="lg" className="bg-transparent! [&_label]:text-white! [&_button]:text-white!" />
    </GlassCard>
  )
}
