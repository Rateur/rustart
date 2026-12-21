// The stores whose logos are drawn (public/logos.svg, one file the browser keeps): the others stay names in type.

const drawn = ['Steam', 'Epic Games', 'GOG', 'Modrinth', 'EA app', 'Ubisoft Connect', 'Battle.net', 'Rockstar Games']

/** The store's logo on a 24 box in the current colour, or nothing for a store whose logo isn't used. */
export function Logo({ name, className = '' }: { name: string; className?: string }) {
  if (!drawn.includes(name)) return null
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={className}>
      <use href={`/logos.svg#${name.toLowerCase().replace(/[^a-z]+/g, '-').replace(/-$/, '')}`} />
    </svg>
  )
}
