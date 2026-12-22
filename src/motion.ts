export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Whether the user asked the system for less motion: read when used, so a change is seen. */
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches
