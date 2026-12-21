// The light of the first screen, made from the game picked: a mesh gradient of colours taken from its art (games.ts),
// drawn by Paper's shader (Apache-2.0), slow and grained so it never bands. Until the shader draws, and without
// WebGL, the same colours are laid as CSS gradients mixed in OKLCH, so the hues never turn muddy between them.

import { MeshGradient } from '@paper-design/shaders-react'
import { useEffect, useRef, useState } from 'react'

import type { Game } from './games'

type Mesh = Game['mesh']

const linear = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2)
const hex = (rgb: number[]) => `#${rgb.map((v) => Math.round(v ** (1 / 2.2) * 255).toString(16).padStart(2, '0')).join('')}`
const mix = (from: Mesh, to: Mesh, t: number) => from.map((one, i) => hex(linear(one).map((v, j) => v + (linear(to[i])[j] - v) * t))) as Mesh

const css = ([base, a, b, c]: Mesh) =>
  [
    `radial-gradient(in oklch 70% 90% at 12% 8%, ${a}, transparent 72%)`,
    `radial-gradient(in oklch 60% 80% at 92% 18%, ${b}, transparent 70%)`,
    `radial-gradient(in oklch 80% 70% at 60% 100%, ${c}, transparent 75%)`,
    base,
  ].join(', ')

const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export function Ambient({ game }: { game: Game }) {
  const [colors, setColors] = useState(game.mesh)
  const shown = useRef(game.mesh)
  // A new game: its colours flow in over 0.8 s, from wherever the last ones were.
  useEffect(() => {
    const from = shown.current
    if (still()) return void setColors((shown.current = game.mesh))
    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 800)
      setColors((shown.current = mix(from, game.mesh, 1 - (1 - t) ** 3)))
      if (t < 1) frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [game])
  return (
    <div aria-hidden className="absolute inset-0 -z-10" style={{ background: css(colors) }}>
      <MeshGradient
        // The deep base twice: the dark carries the screen, the art's colours glow in it rather than flood it.
        colors={[colors[0], colors[1], colors[2], colors[0], colors[3]]}
        distortion={0.7}
        swirl={0.15}
        grainOverlay={0.09}
        speed={still() ? 0 : 0.18}
        minPixelRatio={1}
        maxPixelCount={1600 * 1000}
        className="size-full"
      />
    </div>
  )
}
