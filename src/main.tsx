import '@fontsource-variable/hubot-sans/standard.css'
import '@fontsource-variable/mona-sans/standard.css'
import './styles.css'

import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

import App from './App'
import { settings } from './backend'
import { withoutGlass } from './glass'
import { reveal } from './intro'

if (!settings.glass) withoutGlass()

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
// Two frames: React has drawn the launcher behind the logo.
requestAnimationFrame(() => requestAnimationFrame(reveal))
