declare module 'virtual:glass-shaders' {
  type Program = Record<'vertex' | 'fragment', string>
  const shaders: { engine: Program & { mix: string }; controls: Program }
  export default shaders
}

interface Window {
  /** Resolves when the opening is over (index.html); absent when it doesn't play. */
  rustartIntro?: Promise<void>
  /** Tells the opening the page is live (main.tsx). */
  rustartLive?: () => void
}
