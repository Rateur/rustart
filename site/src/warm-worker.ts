// The worker side of warm.ts: compiles each program in turn, then says whether it could.

import { compile, type Program } from '@/compile'

// The worker's own scope, typed as the Worker it answers through (the site's types are the page's, not a worker's).
const scope = self as unknown as Worker
scope.onmessage = async ({ data: programs }: MessageEvent<Program[]>) => {
  for (const program of programs) if (!(await compile(program))) return scope.postMessage(false)
  scope.postMessage(true)
}
