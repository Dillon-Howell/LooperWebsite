import { createRoot, hydrateRoot } from 'react-dom/client'
import '@fontsource/anton/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './style.css'
import './layout.css'
import './kinetic.css'
import './contact.css'
import { App } from './App'

const root = document.getElementById('root')!
const page = <App path={location.pathname} />
if (root.hasChildNodes()) hydrateRoot(root, page)
else createRoot(root).render(page)
