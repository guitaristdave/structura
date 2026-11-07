import test from 'node:test'
import assert from 'node:assert/strict'
import { inspectAlphabets } from './alphabet.js'

test('finds Unicode Latin and Cyrillic letters and preserves the original text', () => {
  const text = 'AАaа éЁїґѢ\n123 👩‍💻 Ελληνικά 中文 <b> e\u0301 а\u0483'
  const result = inspectAlphabets(text)
  assert.deepEqual(result.counts, { latin: 5, cyrillic: 7 })
  assert.equal(result.segments.map(part => part.text).join(''), text)
  assert.deepEqual(inspectAlphabets('abcПривет!').segments, [
    { type: 'latin', text: 'abc' },
    { type: 'cyrillic', text: 'Привет' },
    { type: 'other', text: '!' },
  ])
  assert.deepEqual(inspectAlphabets(''), { counts: { latin: 0, cyrillic: 0 }, segments: [] })
  assert.deepEqual(inspectAlphabets('123 😀 α中\u0483').counts, { latin: 0, cyrillic: 0 })
})
