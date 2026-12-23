function childPath(path, key, isArray) {
  if (isArray) return `${path}[${key}]`
  if (/^[a-zA-Z_$][\w$]*$/.test(key)) return `${path}.${key}`
  return `${path}[${JSON.stringify(key)}]`
}

function isContainer(value) {
  return value !== null && typeof value === 'object'
}

function formatBlock(value, indent, prefix, comma) {
  if (value === undefined) return []
  const lines = (prefix + JSON.stringify(value, null, 2) + comma).split('\n')
  return lines.map(line => indent + line)
}

export function compareJson(original, modified) {
  const changes = []
  const counts = { added: 0, removed: 0, changed: 0 }
  const rows = []
  const pending = [{
    path: '$', before: original, after: modified,
    indent: '', prefix: '', leftComma: '', rightComma: '',
  }]

  while (pending.length) {
    const node = pending.pop()
    const { path, before, after, indent, prefix, leftComma, rightComma } = node
    if (node.closing) {
      rows.push({ before: indent + node.closing + leftComma, after: indent + node.closing + rightComma })
      continue
    }

    const isArray = Array.isArray(before)
    if (isContainer(before) && isContainer(after) && isArray === Array.isArray(after)) {
      // Both panes follow the original key order, with new keys appended.
      const keys = [...new Set([...Object.keys(before), ...Object.keys(after)])]
      const opening = indent + prefix + (isArray ? '[' : '{')
      const closing = isArray ? ']' : '}'
      if (!keys.length) {
        rows.push({ before: opening + closing + leftComma, after: opening + closing + rightComma })
        continue
      }

      rows.push({ before: opening, after: opening })
      pending.push({ closing, indent, leftComma, rightComma })

      // A missing field leaves a gap. Each side needs its own trailing commas.
      let hasLeftSibling = false
      let hasRightSibling = false
      for (let i = keys.length - 1; i >= 0; i--) {
        const key = keys[i]
        const inLeft = Object.hasOwn(before, key)
        const inRight = Object.hasOwn(after, key)
        pending.push({
          path: childPath(path, key, isArray),
          before: inLeft ? before[key] : undefined,
          after: inRight ? after[key] : undefined,
          indent: indent + '  ',
          prefix: isArray ? '' : JSON.stringify(key) + ': ',
          leftComma: hasLeftSibling ? ',' : '',
          rightComma: hasRightSibling ? ',' : '',
        })
        hasLeftSibling ||= inLeft
        hasRightSibling ||= inRight
      }
      continue
    }

    if (before === after) {
      const line = indent + prefix + JSON.stringify(before)
      rows.push({ before: line + leftComma, after: line + rightComma })
      continue
    }

    const type = before === undefined ? 'added' : after === undefined ? 'removed' : 'changed'
    changes.push({ type, path, before, after })
    counts[type]++

    const left = formatBlock(before, indent, prefix, leftComma)
    const right = formatBlock(after, indent, prefix, rightComma)
    for (let i = 0; i < Math.max(left.length, right.length); i++) {
      rows.push({ type, path, before: left[i], after: right[i] })
    }
  }

  return { changes, counts, rows }
}
