export function inspectAlphabets(text) {
  const counts = { latin: 0, cyrillic: 0 }
  const segments = []

  for (const character of text) {
    let type = 'other'
    if (/\p{Letter}/u.test(character)) {
      if (/\p{Script=Latin}/u.test(character)) type = 'latin'
      else if (/\p{Script=Cyrillic}/u.test(character)) type = 'cyrillic'
    }
    if (type !== 'other') counts[type]++

    const previous = segments.at(-1)
    if (previous?.type === type) previous.text += character
    else segments.push({ type, text: character })
  }

  return { counts, segments }
}
