// The app's real glass, loaded once the page is on screen (glass.tsx): the engine and its controls are most of the
// site's code, and nothing on the first frame needs them.

import { setGlassTempo } from '@/components/liquid-glass/engine'

export { Tabs } from '@/components/Tabs'
export { Switch } from '@/components/liquid-glass/controls/Switch'
export { GlassActionButton } from '@/components/liquid-glass/glass-action-button'
export { GlassButton } from '@/components/liquid-glass/glass-button'
export { GlassCard } from '@/components/liquid-glass/glass-card'
export { GlassPopover, GlassPopoverClose, GlassPopoverContent, GlassPopoverTrigger } from '@/components/liquid-glass/glass-popover'

setGlassTempo('quick')
