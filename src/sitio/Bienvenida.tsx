import { useEffect, useState } from 'react'
import { DURACION_BIENVENIDA, marcarBienvenidaVista } from './bienvenidaDatos'
import Sello from './sello/Sello'

/**
 * Pantalla de entrada, al estilo de la web de GTA VI: fondo oscuro con el logo que aparece con un brillo
 * suave; a los pocos segundos todo se desvanece y queda la portada. Un clic o una tecla la saltan.
 */
export default function Bienvenida({ alTerminar }: { alTerminar: () => void }) {
  const [saliendo, setSaliendo] = useState(false)

  useEffect(() => {
    marcarBienvenidaVista()
    const html = document.documentElement
    html.style.overflow = 'hidden'
    const t1 = setTimeout(() => setSaliendo(true), DURACION_BIENVENIDA - 900)
    const t2 = setTimeout(alTerminar, DURACION_BIENVENIDA)
    const saltar = () => { setSaliendo(true); clearTimeout(t1); clearTimeout(t2); setTimeout(alTerminar, 600) }
    addEventListener('keydown', saltar, { once: true })
    return () => {
      html.style.overflow = ''
      clearTimeout(t1); clearTimeout(t2)
      removeEventListener('keydown', saltar)
    }
  }, [alTerminar])

  return (
    <div className={`bienvenida ${saliendo ? 'saliendo' : ''}`} role="presentation"
      onClick={() => { setSaliendo(true); setTimeout(alTerminar, 600) }}>
      <div className="bienvenida-logo">
        <Sello variante="mini" tema="oscuro" className="mx-auto w-28 md:w-32" />
        <p className="mt-5 text-lg font-extrabold tracking-[0.3em] text-white">SIGTRASALUD</p>
        <p className="mt-1 text-xs font-semibold tracking-[0.45em] text-oro-300">LIMA NORTE</p>
      </div>
    </div>
  )
}
