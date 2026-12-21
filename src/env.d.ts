declare module 'virtual:glass-shaders' {
  type Program = Record<'vertex' | 'fragment', string>
  const shaders: { engine: Program & { mix: string }; controls: Program }
  export default shaders
}
