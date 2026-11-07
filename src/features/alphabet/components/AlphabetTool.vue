<script setup>
import { computed, ref } from 'vue'
import { inspectAlphabets } from '../alphabet.js'

const source = ref('')
const mode = ref('all')
const result = computed(() => inspectAlphabets(source.value))
const modes = [
  { id: 'all', label: 'Оба алфавита' },
  { id: 'latin', label: 'Латиница' },
  { id: 'cyrillic', label: 'Кириллица' },
]
const matchCount = computed(() => mode.value === 'all'
  ? result.value.counts.latin + result.value.counts.cyrillic
  : result.value.counts[mode.value])
</script>

<template>
  <section class="alphabet-tool" aria-labelledby="alphabet-title">
    <div class="tool-heading">
      <div><p class="eyebrow">ПОИСК СИМВОЛОВ</p><h1 id="alphabet-title">Латиница <em>и кириллица.</em></h1></div>
      <p>Найдите буквы нужного алфавита, в том числе похожие символы: латинскую «a» и кириллическую «а».</p>
    </div>

    <div class="alphabet-card">
      <div class="alphabet-controls">
        <div class="alphabet-modes" role="group" aria-label="Какие буквы подсветить">
          <button v-for="item in modes" :key="item.id" type="button" :aria-pressed="mode === item.id" @click="mode = item.id">{{ item.label }}</button>
        </div>
        <button type="button" :disabled="!source" @click="source = ''">Очистить</button>
      </div>

      <div class="alphabet-columns">
        <div class="alphabet-pane">
          <label for="alphabet-source">Исходный текст</label>
          <textarea id="alphabet-source" v-model="source" spellcheck="false" placeholder="Вставьте текст для поиска букв…"></textarea>
        </div>
        <div class="alphabet-pane">
          <div class="alphabet-result-label">Подсветка <span role="status">Найдено букв: {{ matchCount }}</span></div>
          <div class="alphabet-preview" tabindex="0" aria-label="Текст с подсветкой букв">
            <template v-if="source"><span v-for="(part, index) in result.segments" :key="index" :class="{ [part.type]: mode === 'all' || mode === part.type }">{{ part.text }}</span></template>
            <span v-else class="alphabet-placeholder">Введите текст — буквы подсветятся автоматически</span>
          </div>
        </div>
      </div>

      <footer>
        <span class="alphabet-count latin">Латиница: {{ result.counts.latin }}</span>
        <span class="alphabet-count cyrillic">Кириллица: {{ result.counts.cyrillic }}</span>
        <span v-if="source && !matchCount">Буквы выбранного алфавита не найдены</span>
      </footer>
    </div>
  </section>
</template>

<style scoped>
.tool-heading { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, .8fr); gap: 40px; align-items: end; }
.alphabet-tool h1 { color: var(--text); white-space: normal; }
.alphabet-tool h1 em { color: var(--muted); }
.tool-heading > p { margin: 0; color: var(--muted); font-size: 14px; line-height: 1.65; }
.alphabet-card { overflow: hidden; border: 1px solid var(--border); border-radius: var(--radius-lg); background: var(--surface); box-shadow: var(--shadow-card); }
.alphabet-controls, footer { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; padding: 16px; background: var(--surface-soft); }
.alphabet-controls { justify-content: space-between; border-bottom: 1px solid var(--border); }
.alphabet-modes { display: flex; flex-wrap: wrap; gap: 6px; }
button { min-height: 38px; padding: 8px 12px; border: 1px solid var(--border-strong); border-radius: var(--radius-sm); background: var(--surface-strong); color: var(--text-soft); cursor: pointer; font-size: 12px; }
button[aria-pressed='true'] { border-color: var(--accent); color: var(--accent); }
button:disabled { opacity: .45; cursor: default; }
.alphabet-columns { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
.alphabet-pane + .alphabet-pane { border-left: 1px solid var(--border); }
label, .alphabet-result-label { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; min-height: 48px; padding: 12px 18px; border-bottom: 1px solid var(--border); color: var(--text-soft); font-size: 12px; }
.alphabet-result-label span { color: var(--muted); font-size: 11px; }
textarea, .alphabet-preview { display: block; width: 100%; height: 360px; overflow: auto; margin: 0; padding: 20px; border: 0; background: var(--surface-strong); color: var(--text-soft); font: 13px/24px var(--font-mono); white-space: pre-wrap; overflow-wrap: anywhere; tab-size: 4; }
textarea { resize: vertical; }
textarea::placeholder, .alphabet-placeholder { color: var(--muted); }
.latin, .cyrillic { border-radius: 3px; }
.latin { background: color-mix(in srgb, var(--accent) 20%, transparent); box-shadow: 0 1px 0 var(--accent); }
.cyrillic { background: color-mix(in srgb, var(--violet) 24%, transparent); box-shadow: 0 1px 0 var(--violet); }
footer { border-top: 1px solid var(--border); color: var(--muted); font-size: 12px; }
.alphabet-count { padding: 3px 7px; color: var(--text-soft); }
@media (max-width: 800px) {
  .tool-heading, .alphabet-columns { grid-template-columns: 1fr; }
  .alphabet-pane + .alphabet-pane { border-top: 1px solid var(--border); border-left: 0; }
  textarea, .alphabet-preview { height: 250px; }
}
</style>
