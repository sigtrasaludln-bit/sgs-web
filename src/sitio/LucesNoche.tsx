/*
 * Fondo de luces de la portada en modo noche: «Holiday Lights» de Liam Egan
 * (https://codepen.io/shubniggurath/pen/RNVdjMq, pen público de CodePen, licencia MIT), en azules de la página.
 * Solo se anima de noche y mientras la portada está a la vista; si el navegador no tiene WebGL 2,
 * quedan las estrellas de siempre.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { hayWebGL2, iniciarLuces } from './luces/iniciar'

export default function LucesNoche({ respaldo }: { respaldo: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null)
  const [puede] = useState(hayWebGL2)

  useEffect(() => {
    const el = caja.current
    if (!el || !puede) return
    const luces = iniciarLuces(el)
    const raiz = el.closest<HTMLElement>('[data-modo]')
    let deNoche = raiz?.dataset.modo === 'noche'
    let visible = true
    const actualizar = () => luces.activar(deNoche && visible && !document.hidden)

    const mo = new MutationObserver(() => { deNoche = raiz?.dataset.modo === 'noche'; actualizar() })
    if (raiz) mo.observe(raiz, { attributes: true, attributeFilter: ['data-modo'] })
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; actualizar() })
    io.observe(el)
    document.addEventListener('visibilitychange', actualizar)
    actualizar()
    return () => {
      mo.disconnect()
      io.disconnect()
      document.removeEventListener('visibilitychange', actualizar)
      luces.destruir()
    }
  }, [puede])

  if (!puede) return <>{respaldo}</>
  return <div ref={caja} className="luces-noche" aria-hidden />
}
