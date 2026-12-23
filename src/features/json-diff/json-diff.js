function childPath(path, key, isArray) {
  if (isArray) return `${path}[${key}]`
  if (/^[a-zA-Z_$][\w$]*$/.test(key)) return `${path}.${key}`
  return `${path}[${JSON.stringify(key)}]`
}

function isContainer(value) {
  return value !== null && typeof value === 'object'
}

export function compareJson(original, modified) {
  const changes = []
  const counts = { added: 0, removed: 0, changed: 0 }
  const pending = [{ path: '$', before: original, after: modified }]

  while (pending.length) {
    const { path, before, after } = pending.pop()
    if (before === after) continue

    const isArray = Array.isArray(before)
    if (isContainer(before) && isContainer(after) && isArray === Array.isArray(after)) {
      // Push in reverse so the result follows the original document's key order.
      const keys = Object.keys(before).concat(Object.keys(after).filter(key => !Object.hasOwn(before, key)))
      for (let i = keys.length - 1; i >= 0; i--) {
        const key = keys[i]
        pending.push({
          path: childPath(path, key, isArray),
          before: Object.hasOwn(before, key) ? before[key] : undefined,
          after: Object.hasOwn(after, key) ? after[key] : undefined,
        })
      }
      continue
    }

    // Only missing keys yield undefined. null is a regular JSON value.
    const type = before === undefined ? 'added' : after === undefined ? 'removed' : 'changed'
    changes.push({ type, path, before, after })
    counts[type]++
  }

  return { changes, counts }
}
