/*
 * Fondo de luces de la portada en modo noche: «Holiday Lights» de Liam Egan
 * (https://codepen.io/shubniggurath/pen/RNVdjMq, pen público de CodePen, licencia MIT), en azules de la página.
 * Solo se anima de noche y mientras la portada está a la vista; si el navegador no tiene WebGL 2,
 * quedan las estrellas de siempre.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'

// El motor WebGL (wtc-gl) va en un archivo aparte y se descarga solo cuando hace falta.
function hayWebGL2() {
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}

export default function LucesNoche({ respaldo }: { respaldo: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null)
  const [puede] = useState(hayWebGL2)
  // Si el motor no carga (p. ej. tras publicar una versión nueva con la página abierta) o WebGL falla, vuelven las estrellas
  const [fallo, setFallo] = useState(false)

  useEffect(() => {
    const el = caja.current
    if (!el || !puede) return
    let cancelado = false
    let luces: { activar: (si: boolean) => void; destruir: () => void } | null = null
    const raiz = el.closest<HTMLElement>('[data-modo]')
    let deNoche = raiz?.dataset.modo === 'noche'
    let visible = true
    let pedido = false
    const actualizar = () => {
      const encender = deNoche && visible && !document.hidden
      // De día no se descarga nada: el motor se pide la primera vez que hay que encender las luces.
      if (encender && !luces && !pedido) {
        pedido = true
        import('./luces/iniciar').then(({ iniciarLuces }) => {
          if (cancelado) return
          luces = iniciarLuces(el)
          actualizar()
        }).catch(() => { if (!cancelado) setFallo(true) })
      }
      luces?.activar(encender)
    }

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
      cancelado = true
      luces?.destruir()
    }
  }, [puede])

  if (!puede || fallo) return <>{respaldo}</>
  return <div ref={caja} className="luces-noche" aria-hidden />
}
