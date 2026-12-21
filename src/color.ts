/** Two `#rrggbb` colours mixed, `share` of the first: what CSS's `color-mix(in srgb, …)` gives. */
export function mix(first: string, second: string, share: number) {
  const channel = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  const mixed = [0, 1, 2].map((i) => Math.round(channel(first, i) * share + channel(second, i) * (1 - share)))
  return `#${mixed.map((value) => value.toString(16).padStart(2, '0')).join('')}`
}
