import '@fontsource-variable/hubot-sans/standard.css'
import '@fontsource-variable/mona-sans/wght.css'
import './styles.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App'
import { loadGames, settings } from './backend'
import { glassLater, withoutGlass } from './glass'
import { reveal } from './intro'
import { wait } from './motion'
import { warmGlass } from './warm'

/** How long the launcher, with its games read, still waits for the glass. A start finds the shaders on disk in
 * milliseconds; a PC's first one compiles them for seconds, and the glass comes after. */
const GLASS_PATIENCE = 500 // ms

const warm = settings.glass && warmGlass()
if (!warm) withoutGlass()
const library = await loadGames()
if (warm && !(await Promise.race([warm.then(() => true), wait(GLASS_PATIENCE)]))) void glassLater(warm)

createRoot(document.getElementById('root')!).render(<StrictMode><App library={library} /></StrictMode>)
// Two frames: React has drawn the launcher behind the logo.
requestAnimationFrame(() => requestAnimationFrame(reveal))
