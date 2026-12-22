// Compiles one of the glass's programs without holding up the page, for src/warm.ts and the site's warm-worker.ts. No
// DOM here: a worker runs it too.

export type Program = { vertex: string; fragment: string; attributes?: string[] }

const PARALLEL = 'KHR_parallel_shader_compile'

/** Resolves to true once this program is compiled, or to false at once where it can't be done in the background
 * (Firefox has no such extension; WebGL may be off). */
export function compile({ vertex, fragment, attributes = [] }: Program): Promise<boolean> {
  const gl = new OffscreenCanvas(1, 1).getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false })
  if (!gl?.getSupportedExtensions()?.includes(PARALLEL) || !vertex || !fragment) return Promise.resolve(false)
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)
    if (!shader) return Promise.resolve(false)
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  // Bound as the library binds them: the cache knows a program by its sources and its attributes.
  attributes.forEach((name, i) => gl.bindAttribLocation(program, i, name))
  gl.linkProgram(program)
  // Turned on only now: before the link, Chromium (159) never writes the program to its disk cache, and every start
  // would compile it again, for seconds.
  const { COMPLETION_STATUS_KHR: done } = gl.getExtension(PARALLEL)!
  return new Promise((resolve) => {
    const poll = () => {
      if (!gl.getProgramParameter(program, done)) return void setTimeout(poll, 30)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      resolve(true)
    }
    poll()
  })
}
