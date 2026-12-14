import { useEffect, useRef, useState } from 'react'
import { CARGA_BIENVENIDA, marcarBienvenidaVista, NEGRO_BIENVENIDA, SALIDA_BIENVENIDA } from './bienvenidaDatos'
import Sello from './sello/Sello'

type Fase = 'carga' | 'negro' | 'sale'

/**
 * Pantalla de carga con el logo (2.4 s). Después el fondo pasa a negro y el logo se apaga por partes:
 * aros y letras circulares, luego las personas y LIMA NORTE; SIGTRASALUD es lo último en irse.
 * Mientras el negro se desvanece aparece la página (alRevelar); al final se retira (alTerminar).
 * Un clic o una tecla la adelantan.
 */
export default function Bienvenida({ alRevelar, alTerminar }: { alRevelar: () => void; alTerminar: () => void }) {
  const [fase, setFase] = useState<Fase>('carga')
  const avisos = useRef({ alRevelar, alTerminar })

  useEffect(() => {
    marcarBienvenidaVista()
    const html = document.documentElement
    html.style.overflow = 'hidden'
    const { alRevelar: revelar, alTerminar: terminar } = avisos.current
    let tiempos: ReturnType<typeof setTimeout>[] = []
    const salir = () => {
      tiempos.forEach(clearTimeout)
      setFase('sale')
      revelar()
      tiempos = [setTimeout(terminar, SALIDA_BIENVENIDA)]
    }
    tiempos = [
      setTimeout(() => setFase('negro'), CARGA_BIENVENIDA),
      setTimeout(salir, CARGA_BIENVENIDA + NEGRO_BIENVENIDA),
    ]
    const saltar = () => salir()
    addEventListener('keydown', saltar, { once: true })
    addEventListener('pointerdown', saltar, { once: true })
    return () => {
      html.style.overflow = ''
      tiempos.forEach(clearTimeout)
      removeEventListener('keydown', saltar)
      removeEventListener('pointerdown', saltar)
    }
  }, [])

  return (
    <div className="bienvenida" data-fase={fase} role="presentation">
      <div className="bienvenida-logo">
        <Sello variante="animado" tema="oscuro" abrazo="personas" marca="crecer" className="mx-auto w-[min(78vw,62vh,460px)]" />
      </div>
    </div>
  )
}
