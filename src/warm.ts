// The glass compiles its shaders the first time it draws, in one piece that freezes the window for seconds while the
// browser's shader cache is cold: the first start on a PC (5.5 s measured on a laptop RTX 4070 under Direct3D 11),
// then nothing on later starts. Compiled here first, in the background (KHR_parallel_shader_compile), the same sources
// then come straight out of that cache when the glass asks for them. They are read from the library at build time
// (vite.glass.ts).

import shaders from 'virtual:glass-shaders'

type Program = { vertex: string; fragment: string; attributes?: string[] }

/** Resolves once this program is compiled, or at once where it can't be done in the background. */
function compile({ vertex, fragment, attributes = [] }: Program): Promise<void> {
  const gl = document.createElement('canvas').getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false })
  const parallel = gl?.getExtension('KHR_parallel_shader_compile')
  if (!gl || !parallel || !vertex || !fragment) return Promise.resolve()
  const program = gl.createProgram()
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)
    if (!shader) return Promise.resolve()
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  // Bound as the library binds them: the cache knows a program by its sources and its attributes.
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

/** Compiles the glass's programs one after the other; resolves when the one every glass needs is ready. */
export function warmGlass() {
  const { engine, controls } = shaders
  // One at a time: side by side, they share the same threads and the first one comes out later.
  const main = compile({ vertex: engine.vertex, fragment: engine.fragment })
  void main
    .then(() => compile({ vertex: controls.vertex, fragment: controls.fragment, attributes: ['aPos', 'aUv'] }))
    .then(() => compile({ vertex: engine.vertex, fragment: engine.mix, attributes: ['a'] }))
  return main
}
