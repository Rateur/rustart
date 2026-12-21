// Without the liquid glass, the library draws its own plain frosted panels: the look it falls back to without
// WebGL2. Refusing it the WebGL2 context before the first glass is drawn is enough, and frees the memory its
// shaders and page captures would use.

export function withoutGlass() {
  const getContext = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, options?: unknown) {
    return type === 'webgl2' ? null : getContext.call(this, type, options)
  } as typeof getContext
}
