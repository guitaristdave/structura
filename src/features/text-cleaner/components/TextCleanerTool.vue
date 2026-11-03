<script setup>
import { ref } from 'vue'
import { cleanText } from '../text-cleaner.js'

const emit = defineEmits(['announce'])
const source = ref('')
const editor = ref(null)

function clean() {
  source.value = cleanText(source.value)
  emit('announce', 'Форматирование очищено')
}

async function copyText() {
  if (!source.value) return
  const text = cleanText(source.value)
  try {
    await navigator.clipboard.writeText(text)
  } catch {
    source.value = text
    editor.value.focus()
    editor.value.select()
    let copied = false
    try {
      copied = document.execCommand('copy')
    } catch {
      // Manual copying remains available when browser clipboard access is blocked.
    }
    if (!copied) {
      emit('announce', 'Не удалось скопировать. Нажмите Ctrl+C или ⌘C — текст выделен')
      return
    }
  }
  emit('announce', 'Текст скопирован без форматирования')
}
</script>

<template>
  <section aria-labelledby="text-cleaner-title">
    <div class="tool-heading">
      <div>
        <p class="eyebrow">PLAIN TEXT</p>
        <h1 id="text-cleaner-title">Очистка <em>текста.</em></h1>
      </div>
      <p>Вставьте текст из документа, письма или сайта. Шрифты, цвета и оформление удаляются при вставке, переносы строк сохраняются.</p>
    </div>

    <div class="workspace">
      <div class="toolbar text-cleaner-toolbar">
        <button type="button" class="repair-button" :disabled="!source" @click="clean">Очистить</button>
        <button type="button" class="tool-button" :disabled="!source" @click="copyText">Скопировать</button>
      </div>
      <textarea
        ref="editor"
        v-model="source"
        class="plain-text-editor"
        aria-label="Текст для очистки форматирования"
        placeholder="Вставьте текст сюда…"
        spellcheck="false"
      ></textarea>
      <div class="workspace-footer text-cleaner-footer">
        Убирает неразрывные пробелы и скрытые символы, сохраняя абзацы и отступы. При копировании очистка выполняется автоматически.
      </div>
    </div>
  </section>
</template>

<style scoped>
.eyebrow { color: var(--accent); }
.text-cleaner-toolbar { justify-content: flex-start; gap: 8px; flex-wrap: wrap; }
.plain-text-editor {
  display: block;
  position: static;
  min-height: 360px;
  height: 430px;
  padding: 24px;
  resize: vertical;
  background: var(--surface-soft);
  color: var(--text-soft);
  font: 15px/1.7 var(--font-sans);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.plain-text-editor:focus-visible { outline-offset: -3px; }
.text-cleaner-footer { color: var(--muted); font-size: 12px; line-height: 1.6; }
</style>
