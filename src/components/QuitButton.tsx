import { PowerIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useEffect } from 'react'

import { quit } from '@/backend'
import { GlassPopover, GlassPopoverClose, GlassPopoverContent, GlassPopoverDescription, GlassPopoverTitle, GlassPopoverTrigger } from '@/components/liquid-glass/glass-popover'
import { refreshPanel } from '@/glass'
import { t } from '@/i18n'

/** The power button: it closes Rustart, and says so before it does. The controller's Menu button, or Back on the home
 * screen, opens it too. */
export function QuitButton({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  useEffect(() => { if (open) refreshPanel() }, [open])
  return (
    <GlassPopover open={open} onOpenChange={onOpenChange}>
      <GlassPopoverTrigger data-glass-fill="" aria-label={t.quitRustart} className="w-12 bg-(--glass-tint)! px-0!">
        <HugeiconsIcon icon={PowerIcon} className="size-5!" />
      </GlassPopoverTrigger>
      <GlassPopoverContent over="edge" side="bottom" align="end" className="w-[21rem] rounded-[30px] p-5">
        <GlassPopoverTitle className="text-lg">{t.quitRustart}</GlassPopoverTitle>
        <GlassPopoverDescription>{t.quitDescription}</GlassPopoverDescription>
        {/* Cancel comes first and takes the focus: Back then Confirm doesn't quit by mistake. */}
        <div className="mt-4 flex gap-2">
          <GlassPopoverClose>{t.cancel}</GlassPopoverClose>
          <GlassPopoverClose variant="solid" onClick={quit}>
            {t.quit}
          </GlassPopoverClose>
        </div>
      </GlassPopoverContent>
    </GlassPopover>
  )
}
