import '@fontsource-variable/hubot-sans/standard.css'
import '@fontsource-variable/mona-sans/standard.css'
import './styles.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App'
import { settings } from './backend'
import { withoutGlass } from './glass'
import { reveal } from './intro'
import { warmGlass } from './warm'

if (!settings.glass) withoutGlass()
// While the opening shows, the glass's shaders compile in the background: mounted before, the glass would compile
// them itself and freeze the window for seconds on a PC that never ran Rustart. Later starts take a few milliseconds.
else await warmGlass()

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
// Two frames: React has drawn the launcher behind the logo.
requestAnimationFrame(() => requestAnimationFrame(reveal))
