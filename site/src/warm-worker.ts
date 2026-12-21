// The worker side of warm.ts: compiles each program in the background (KHR_parallel_shader_compile) on its own
// canvas, then says so.

import type { Program } from './warm'

/** Resolves once this program is compiled, or at once where it can't be done in the background. */
function compile({ vertex, fragment, attributes = [] }: Program): Promise<void> {
  const gl = new OffscreenCanvas(1, 1).getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false })
  const parallel = gl?.getExtension('KHR_parallel_shader_compile')
  if (!gl || !parallel || !vertex || !fragment) return Promise.resolve()
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  attributes.forEach((name, i) => gl.bindAttribLocation(program, i, name))
  gl.linkProgram(program)
  return new Promise((resolve) => {
    const poll = () => {
      if (!gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) return void setTimeout(poll, 30)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
      resolve()
    }
    poll()
  })
}

// The worker's own scope, typed as the Worker it answers through (the site's types are the page's, not a worker's).
const scope = self as unknown as Worker
scope.onmessage = async ({ data: programs }: MessageEvent<Program[]>) => {
  for (const program of programs) await compile(program)
  scope.postMessage('done')
}
