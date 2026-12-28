import test from 'node:test';
import assert from 'node:assert/strict';
import { FIGURES, RULES, SHORT, MATERIALS } from '../src/art/figures.js';
test('every character is drawn on every level from known materials', () => {
  assert.equal(FIGURES.length, 10); assert.equal(RULES.length, 10); assert.equal(SHORT.length, 10);
  for (const { shapes } of FIGURES) {
    assert.deepEqual([...new Set(shapes.map(s => s[0]))].sort(), [0, 1, 2, 3, 4]);
    for (const [, material, path] of shapes) { assert.ok(MATERIALS.includes(material), material); assert.match(path, /^M[-\d. MLCQAZ]+Z$/); }
  }
});
