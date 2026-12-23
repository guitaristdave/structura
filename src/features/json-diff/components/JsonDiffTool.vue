<script setup>
import { computed, nextTick, reactive, ref, shallowRef } from 'vue'
import CodeEditor from '../../../shared/components/CodeEditor.vue'
import { inspectJson } from '../../json/json-tools.js'
import { compareJson } from '../json-diff.js'

const labels = ['Исходный JSON', 'Изменённый JSON']
const types = { added: 'Добавлено', removed: 'Удалено', changed: 'Изменено' }
const pageSize = 100
const editors = []
const sources = ref(['', ''])
const panes = labels.map((label, i) => reactive({
  label,
  validation: computed(() => {
    const text = sources.value[i]
    return text.trim() ? inspectJson(text) : null
  }),
}))
const ready = computed(() => panes.every(pane => pane.validation?.valid))
const result = shallowRef(null)
const visibleCount = ref(pageSize)
const summary = ref(null)

function updateSource(index, text) {
  if (sources.value[index] === text) return
  sources.value[index] = text
  result.value = null
}

function compare() {
  if (!ready.value) return
  result.value = compareJson(panes[0].validation.value, panes[1].validation.value)
  visibleCount.value = pageSize
  nextTick(() => summary.value?.scrollIntoView({ block: 'nearest' }))
}

function swap() {
  sources.value.reverse()
  if (result.value) compare()
}

function clear() {
  sources.value = ['', '']
  result.value = null
  nextTick(() => editors[0].focus())
}

function jumpToError(index) {
  const { offset } = panes[index].validation
  editors[index].selectRange(offset, offset + 1)
}
</script>

<template>
  <section class="json-diff" aria-labelledby="json-diff-title">
    <div class="tool-heading">
      <div>
        <p class="eyebrow">JSON DIFF</p>
        <h1 id="json-diff-title">Сравнение <em>JSON.</em></h1>
      </div>
      <p>Порядок ключей и форматирование не влияют на результат. Элементы массивов сравниваются по индексу.</p>
    </div>

    <div class="diff-input-card">
      <div v-for="({ label, validation }, i) in panes" :key="label" class="json-pane">
        <header class="pane-title">
          <span>{{ label }}</span>
          <small v-if="validation?.valid">✓ Валидный JSON</small>
        </header>
        <CodeEditor
          :ref="editor => editors[i] = editor"
          :model-value="sources[i]"
          :aria-label="label"
          :placeholder="i === 0 ? 'Вставьте исходный JSON…' : 'Вставьте изменённый JSON…'"
          line-wrapping
          @update:model-value="updateSource(i, $event)"
        />
        <button
          v-if="validation?.valid === false"
          type="button"
          class="syntax-error"
          title="Перейти к ошибке"
          @click="jumpToError(i)"
        >
          Строка {{ validation.line }}, столбец {{ validation.column }}.
          {{ validation.message }}
        </button>
      </div>
      <footer class="diff-actions">
        <button type="button" class="tool-button" @click="swap">⇄ Поменять местами</button>
        <button type="button" class="tool-button" @click="clear">Очистить</button>
        <button type="button" class="compare-button" :disabled="!ready" @click="compare">Сравнить</button>
      </footer>
    </div>

    <section v-if="result" class="diff-result" aria-label="Результат сравнения">
      <header ref="summary" class="result-header" role="status">
        <strong v-if="!result.changes.length" class="added">✓ JSON совпадают</strong>
        <template v-else>
          <strong>Различий — {{ result.changes.length }}</strong>
          <span v-for="(label, type) in types" :key="type" :class="type">{{ label }} {{ result.counts[type] }}</span>
        </template>
      </header>
      <template v-if="result.changes.length">
        <div class="columns result-label"><span>Путь</span><span>Было</span><span>Стало</span></div>
        <div v-for="change in result.changes.slice(0, visibleCount)" :key="change.path" class="columns change">
          <div class="path">
            <span :class="change.type">{{ types[change.type] }}</span>
            <code>{{ change.path }}</code>
          </div>
          <code :class="{ removed: change.before !== undefined }">{{ JSON.stringify(change.before) ?? '—' }}</code>
          <code :class="{ added: change.after !== undefined }">{{ JSON.stringify(change.after) ?? '—' }}</code>
        </div>
        <button v-if="visibleCount < result.changes.length" type="button" class="tool-button more" @click="visibleCount += pageSize">
          Показать ещё (осталось {{ result.changes.length - visibleCount }})
        </button>
      </template>
    </section>
  </section>
</template>

<style scoped>
.json-diff {
  --positive: var(--accent-strong);
  --negative: var(--danger);
  --changed: var(--info);
  --heading: var(--teal);
}
:global(html[data-theme='light'] .json-diff) {
  --positive: #417322;
  --negative: #b6382e;
  --changed: #176999;
  --heading: #127566;
}
.eyebrow { color: var(--heading); }
.diff-input-card { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
.json-pane { min-width: 0; background: var(--surface-soft); }
.json-pane + .json-pane { border-left: 1px solid var(--border); }
.pane-title, .diff-actions, .result-header {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  padding: 12px 18px;
  color: var(--text-soft);
  font-size: 12px;
}
.pane-title { min-height: 50px; justify-content: space-between; border-bottom: 1px solid var(--border); font-weight: 650; }
.pane-title small { color: var(--positive); font-weight: 550; }
.code-editor { height: clamp(220px, 34vh, 360px); }
.syntax-error {
  display: block;
  width: 100%;
  padding: 12px 18px;
  border: 0;
  background: color-mix(in srgb, var(--danger) 9%, transparent);
  color: var(--negative);
  cursor: pointer;
  text-align: left;
  font-size: 12px;
  line-height: 1.5;
}
.syntax-error:hover { text-decoration: underline; }
.diff-actions { grid-column: 1 / -1; padding: 12px; border-top: 1px solid var(--border); }
.compare-button { margin-left: auto; min-height: 40px; padding: 0 24px; font-weight: 700; cursor: pointer; }
.diff-result { margin-top: 18px; }
.result-header { min-height: 60px; gap: 8px 18px; font-variant-numeric: tabular-nums; }
.result-header strong { margin-right: auto; font-size: 14px; }
.added { color: var(--positive); }
.removed { color: var(--negative); }
.changed { color: var(--changed); }
.columns {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  border-top: 1px solid var(--border);
  color: var(--muted);
}
.columns > * { padding: 12px 18px; }
.result-label, .path span { font-size: 11px; font-weight: 600; }
.change code { font: 12px/1.6 var(--font-mono); white-space: pre-wrap; overflow-wrap: anywhere; }
.path { display: grid; gap: 4px; color: var(--text-soft); }
.change > code { border-left: 1px solid var(--border); }
.change > code.added, .change > code.removed { background: color-mix(in srgb, currentColor 5%, transparent); }
.more { display: block; margin: 8px auto; }

@media (max-width: 640px) {
  .diff-input-card { grid-template-columns: minmax(0, 1fr); }
  .json-pane + .json-pane { border-left: 0; border-top: 1px solid var(--border); }
  .code-editor { height: 190px; }
  .result-header strong { width: 100%; }
  .result-header { gap: 8px 12px; }
  .columns { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .columns > * { padding: 10px 12px; }
  .result-label span:first-child { display: none; }
  .path { grid-column: 1 / -1; }
  .change > code:first-of-type { border-left: 0; }
}
@media (max-width: 480px) {
  .diff-actions { justify-content: space-between; }
  .diff-actions .tool-button { padding: 0 6px; }
  .compare-button { width: 100%; }
}
</style>
