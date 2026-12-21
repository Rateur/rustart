// French typography: a narrow no-break space (U+202F) before ; ! ? and a no-break space (U+00A0) before : and inside
// « », where the French text types a plain space. Set here, once, for the whole French copy (copy.ts) and the French
// Markdown (docs.ts): no file carries these spaces by hand, and a line never starts with a colon or a question mark.

/** One piece of text, its plain spaces before ; ! ? : and inside « » turned to the ones French sets there. */
export const frenchSpaces = (text: string) =>
  text
    .replace(/ ([;!?])/g, ' $1')
    .replace(/ :/g, ' :')
    .replace(/« /g, '« ')
    .replace(/ »/g, ' »')

/** The French copy, every string in it and every string its functions return. */
export function frenchCopy<T>(value: T): T {
  if (typeof value === 'string') return frenchSpaces(value) as T
  if (typeof value === 'function') return ((...args: unknown[]) => frenchCopy(value(...args))) as T
  if (Array.isArray(value)) return value.map(frenchCopy) as T
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([key, one]) => [key, frenchCopy(one)])) as T
  return value
}

/** French Markdown, its code left as it is: fenced blocks and `inline code` are commands, not French. */
export const frenchMarkdown = (source: string) =>
  source
    .split(/(```[\s\S]*?```|`[^`\n]*`)/)
    .map((part, i) => (i % 2 ? part : frenchSpaces(part)))
    .join('')

// The rules, checked each time the site is built (never in the pages' own code): a broken one shows at once.
if (import.meta.env.SSR) {
  console.assert(frenchSpaces('Rustart : « tes jeux » ; prêt ? oui !') === 'Rustart\u00a0: «\u00a0tes jeux\u00a0»\u202f; prêt\u202f? oui\u202f!', 'French spacing')
  console.assert(frenchMarkdown('Lance `npm run dev : x` ?') === 'Lance `npm run dev : x`\u202f?', 'French Markdown keeps its code')
}
