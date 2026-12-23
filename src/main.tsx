import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Tras publicar una versión nueva, una pestaña abierta desde antes pide archivos que ya no existen
// (las partes que se cargan aparte). En ese caso se recarga una vez para traer la versión nueva.
window.addEventListener('vite:preloadError', (e) => {
  const clave = 'sgs.recargado'
  if (sessionStorage.getItem(clave)) return
  sessionStorage.setItem(clave, '1')
  e.preventDefault()
  location.reload()
})
window.addEventListener('load', () => setTimeout(() => sessionStorage.removeItem('sgs.recargado'), 10_000))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
