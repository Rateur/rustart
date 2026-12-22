import { Fragment, useSyncExternalStore, type ReactNode } from 'react'

import { glassReady, onGlassReady } from '@/glass'

/** Glass that was drawn plain because its shaders weren't ready, drawn again when they are. What is inside starts over:
 * keep its state outside. */
export const LateGlass = ({ children }: { children: ReactNode }) => (
  <Fragment key={String(useSyncExternalStore(onGlassReady, glassReady))}>{children}</Fragment>
)
