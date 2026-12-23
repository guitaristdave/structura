import test from 'node:test'
import assert from 'node:assert/strict'
import { compareJson } from './json-diff.js'

test('ignores formatting and object key order at any depth', () => {
  const before = JSON.parse('{ "items": [{ "x": 1, "y": true }], "name": "a b" }')
  const after = JSON.parse('{"name":"a b","items":[{"y":true,"x":1.0}]}')
  const { changes, counts } = compareJson(before, after)
  assert.deepEqual({ changes, counts }, {
    changes: [],
    counts: { added: 0, removed: 0, changed: 0 },
  })
})

test('reports nested changes and counts a new or removed subtree once', () => {
  const before = { items: [{ id: 1 }, { id: 2 }], old: null }
  const after = { items: [{ id: '1' }], new: { active: false } }
  const { changes, counts } = compareJson(before, after)
  assert.deepEqual({ changes, counts }, {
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

function readPane(rows, side) {
  return JSON.parse(rows.map(row => row[side]).join('\n'))
}

test('aligns reordered fields, leaves gaps for missing blocks and keeps unchanged context', () => {
  const before = { id: 1, old: { items: [1, null] }, name: 'A', active: true }
  const after = { active: true, name: 'B', id: 1, extra: [false, ''] }
  const { rows } = compareJson(before, after)

  assert.deepEqual(readPane(rows, 'before'), before)
  assert.deepEqual(readPane(rows, 'after'), after)
  assert.deepEqual(rows[1], { before: '  "id": 1,', after: '  "id": 1,' })
  assert.equal(rows.filter(row => row.type === 'removed' && row.after === undefined).length, 6)
  assert.equal(rows.filter(row => row.type === 'added' && row.before === undefined).length, 4)
  assert.deepEqual(rows.find(row => row.type === 'changed'), {
    type: 'changed', path: '$.name', before: '  "name": "A",', after: '  "name": "B",',
  })
  assert.ok(rows.some(row => !row.type && row.before === '  "active": true' && row.after === '  "active": true,'))
})

test('renders complete identical JSONs with escaped keys and empty containers', () => {
  const value = { 'a"b': [{}, [], 'x\ny', true, null], other: {} }
  const { rows } = compareJson(value, { other: {}, 'a"b': value['a"b'] })
  assert.deepEqual(readPane(rows, 'before'), value)
  assert.ok(rows.every(row => !row.type && row.before === row.after))
})

test('keeps both panes valid across root replacements and different block heights', () => {
  for (const [before, after] of [
    [null, { data: [1, 2] }],
    [[{ a: 1 }, 3], [false, 3]],
    [{ k: {}, gone: [] }, { k: { nested: true } }],
    [[], [null]],
    [false, false],
  ]) {
    const { rows } = compareJson(before, after)
    assert.deepEqual(readPane(rows, 'before'), before)
    assert.deepEqual(readPane(rows, 'after'), after)
  }
})
