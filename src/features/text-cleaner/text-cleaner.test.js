import test from 'node:test'
import assert from 'node:assert/strict'
import { cleanText } from './text-cleaner.js'

test('cleans formatting artifacts while preserving text, indentation and emoji', () => {
  assert.equal(cleanText('\ufeffПривет\u00a0мир\u200b!\r\n  1\u202f000\rсло\u00adво 👩‍💻'), 'Привет мир!\n  1 000\nслово 👩‍💻')
  for (const text of ['', '  строка\n\n\tстрока  ', '<b>текст</b> & **Markdown**', 'فارسی می‌شود']) {
    assert.equal(cleanText(text), text)
  }
})
