import assert from 'node:assert/strict'

import { mix } from './color.ts'

assert.equal(mix('#ffffff', '#000000', 0.75), '#bfbfbf')
assert.equal(mix('#102030', '#102030', 0.3), '#102030')
assert.equal(mix('#ff0000', '#0000ff', 1), '#ff0000')
