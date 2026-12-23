import test from 'node:test'
import assert from 'node:assert/strict'
import { compareJson } from './json-diff.js'

test('ignores formatting and object key order at any depth', () => {
  const before = JSON.parse('{ "items": [{ "x": 1, "y": true }], "name": "a b" }')
  const after = JSON.parse('{"name":"a b","items":[{"y":true,"x":1.0}]}')
  assert.deepEqual(compareJson(before, after), {
    changes: [],
    counts: { added: 0, removed: 0, changed: 0 },
  })
})

test('reports nested changes and counts a new or removed subtree once', () => {
  const before = { items: [{ id: 1 }, { id: 2 }], old: null }
  const after = { items: [{ id: '1' }], new: { active: false } }
  assert.deepEqual(compareJson(before, after), {
    changes: [
      { type: 'changed', path: '$.items[0].id', before: 1, after: '1' },
      { type: 'removed', path: '$.items[1]', before: { id: 2 }, after: undefined },
      { type: 'removed', path: '$.old', before: null, after: undefined },
      { type: 'added', path: '$.new', before: undefined, after: { active: false } },
    ],
    counts: { added: 1, removed: 2, changed: 1 },
  })
})

test('compares array positions and distinguishes null from missing elements', () => {
  const { changes } = compareJson([1, 2], [2, 1, null])
  assert.deepEqual(changes, [
    { type: 'changed', path: '$[0]', before: 1, after: 2 },
    { type: 'changed', path: '$[1]', before: 2, after: 1 },
    { type: 'added', path: '$[2]', before: undefined, after: null },
  ])
})

test('supports primitives, significant whitespace and different container types at the root', () => {
  for (const [before, after] of [[null, false], [0, false], ['a b', 'ab'], [{}, []], [[], null]]) {
    assert.deepEqual(compareJson(before, after).changes, [{ type: 'changed', path: '$', before, after }])
  }
  assert.deepEqual(compareJson(null, null).changes, [])
})

test('escapes special keys and ignores inherited properties', () => {
  const before = JSON.parse('{"a.b":{"":1},"constructor":false}')
  const after = JSON.parse('{"a.b":{"":2},"__proto__":null,"0":true}')
  const { changes } = compareJson(before, after)
  assert.deepEqual(changes.map(change => change.path), ['$["a.b"][""]', '$.constructor', '$["0"]', '$.__proto__'])
  assert.deepEqual(changes.map(change => change.type), ['changed', 'removed', 'added', 'added'])
})
