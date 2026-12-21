import assert from 'node:assert/strict'

import { nearest } from './navigation.ts'

const at = (left: number, top: number) => ({ left, top, width: 100, height: 100 })
const grid = [at(0, 0), at(120, 0), at(0, 120), at(120, 120)]

assert.equal(nearest(at(0, 0), grid, 'right'), 1)
assert.equal(nearest(at(0, 0), grid, 'down'), 2)
assert.equal(nearest(at(120, 120), grid, 'up'), 1)
assert.equal(nearest(at(0, 0), grid, 'left'), -1)

// From the bottom row, “up” goes to the button right above, even offset, not to the menu at the very top.
assert.equal(nearest(at(600, 800), [at(50, 600), at(600, 20)], 'up'), 0)
