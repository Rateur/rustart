import type { CSSProperties } from 'react'

/** One step of an entrance: the parts of a section rise in this order, the first time they come into view (main.tsx). */
export const rise = (i: number) => ({ 'data-rise': '', style: { '--i': i } as CSSProperties })
