# Rustart's logo

Three panes of glass, stacked: every store's library, gathered in one window. The front pane carries the play triangle: Rustart starts the game. The files are in [`.github/assets/brand/`](../.github/assets/brand/).

## Construction

Drawn on a 1024 grid. Each pane is a 476 square with 108 corners, set 82 down and right of the one behind. Between two panes runs a 26 gap, cut out of the back pane, so the three stay apart in one colour too. The play triangle is 212 high with sides at exactly ±30° and 24 corners, its centroid at the front pane's centre, nudged 7 right, where the eye puts a triangle's middle. The composition sits 8 above the tile's centre, its optical centre. No masks, strokes or transparency: every shape is a filled path.

The wordmark is [Hubot Sans](https://github.com/github/hubot-sans) (SIL Open Font License) at weight 800 and width 112, outlined, with its tracking tightened by 0.8 %. Its rounded-square counters echo the panes. The interface sets its titles in Hubot Sans and its text in [Mona Sans](https://github.com/github/mona-sans), its sister.

## Colours

| Name | HEX | RGB | Use |
| --- | --- | --- | --- |
| Ink | `#0B0B0F` | 11 11 15 | The tile and dark backgrounds, the triangle on a light pane |
| Cream | `#F4F1EA` | 244 241 234 | The front pane and the wordmark on dark |
| Ember | `#E4602E` | 228 96 46 | The middle pane |
| Oxide | `#8A2F17` | 138 47 23 | The back pane |

Cream on ink and ink on cream pass WCAG AAA (17.4:1). Ember and oxide are for the mark only, never for text.

## Files

| File | Use |
| --- | --- |
| `icon.svg` | The app icon and avatar: the mark on its ink tile, same family as [Sumi](https://github.com/Rateur/sumi)'s |
| `icon-small.svg` | 16 to 24 px: two panes, as the gaps of three would close |
| `symbol-dark.svg`, `symbol-light.svg` | The mark alone, on dark or light backgrounds |
| `symbol-white.svg`, `symbol-black.svg` | One colour: printing, embossing, single-colour contexts |
| `lockup-horizontal-*.svg` | Mark and name side by side: headers, the README |
| `lockup-stacked-*.svg` | Mark above the name: square spaces, the splash |
| `wordmark-*.svg` | The name alone, where the mark is already shown |

`src-tauri/icons/icon.ico` holds 16, 20 and 24 px from `icon-small.svg` and 32 to 256 px from `icon.svg`.

## Clear space and sizes

Keep free space around the mark equal to one pane offset, about 17 % of the mark's width: the files already include it. The symbol works down to 16 px with `icon-small.svg`, and the horizontal lockup down to 120 px wide.

## Don't

- Recolour, reorder or rotate the panes, or add a pane.
- Add shadows, glows, gradients, outlines or glass effects to the mark: the app's glass lives in the interface, not in the logo.
- Stretch it, or set the name in another typeface.
- Put the mark on a busy image without its tile.

## The opening

At launch, the panes come together from behind, one after the other (60 to 200 ms apart, 500 ms each), then the triangle appears. When the library is ready, the front pane becomes a window onto the launcher and opens to the whole screen in 750 ms, while the panes behind slide away. It never lasts longer than the loading, and never less than the 650 ms the logo needs. With reduced motion, the logo stays still and fades in 150 ms. A key or a click skips the wait.
