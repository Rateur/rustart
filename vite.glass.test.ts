import assert from 'node:assert/strict'

import { glassFragment } from './vite.glass.ts'

// Every passage the lighter program replaces is still in the library, exactly once. After an update of the library, put
// vite.glass-program.ts right again: until then the page is built with upstream's own program, slower to prepare.
assert.ok(glassFragment('src').light)
