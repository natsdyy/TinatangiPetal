import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import '@fontsource-variable/dm-sans/wght.css'
import '@fontsource/instrument-serif/400.css'
import '@fontsource/instrument-serif/400-italic.css'
import './styles.css'

if (import.meta.env.PROD) {
  console.log('%cStop!', 'color:#824965;font-size:36px;font-weight:700')
  console.log('%cDo not paste code into this console unless you understand exactly what it does.', 'font-size:13px')
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
