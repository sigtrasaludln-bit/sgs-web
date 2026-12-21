import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import './cierre.css'

// Las partículas (tsParticles, ~45 KB) se descargan solo cuando la sección se acerca a la pantalla.
const SparklesCore = lazy(() => import('../../components/ui/sparkles').then((m) => ({ default: m.SparklesCore })))

/** Modo de la página (día/noche) leído del contenedor con data-modo; se actualiza al cambiarlo. */
function useModoDe(el: React.RefObject<HTMLElement | null>) {
  const [modo, setModo] = useState<string>('dia')
  useEffect(() => {
    const cont = el.current?.closest<HTMLElement>('[data-modo]')
    if (!cont) return
    const leer = () => setModo(cont.dataset.modo ?? 'dia')
    leer()
    const mo = new MutationObserver(leer)
    mo.observe(cont, { attributes: true, attributeFilter: ['data-modo'] })
    return () => mo.disconnect()
  }, [el])
  return modo
}

// Cierre de la portada: «SIGTRASALUD» fijo, «Lima Norte» debajo y la línea de luz con partículas.
// Sin fondo propio: toma el de la página (blanco de día, azul noche de noche).
export default function SeccionCierre() {
  const raiz = useRef<HTMLElement>(null)
  const modo = useModoDe(raiz)
  const [cerca, setCerca] = useState(false)
  const [quieto] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)

  useEffect(() => {
    const el = raiz.current
    if (!el || quieto) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setCerca(true); io.disconnect() } }, { rootMargin: '600px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [quieto])

  const noche = modo === 'noche'
  return (
    <section ref={raiz} className="cierre" aria-label="SIGTRASALUD Lima Norte">
      <div className="mx-auto flex max-w-6xl flex-col items-center overflow-hidden px-4">
        <p className="cierre-ceja">Sindicato de Trabajadores de Salud</p>
        <h2 className="cierre-titulo">SIGTRASALUD</h2>
        <p className="cierre-sub">Lima Norte</p>

        {/* Línea de luz dorada y celeste con partículas */}
        <div className="relative h-40 w-[40rem] max-w-full" aria-hidden>
          <div className="absolute inset-x-20 top-0 h-[2px] w-3/4 bg-gradient-to-r from-transparent via-[#E6A817] to-transparent blur-sm" />
          <div className="absolute inset-x-20 top-0 h-px w-3/4 bg-gradient-to-r from-transparent via-[#E6A817] to-transparent" />
          <div className="absolute inset-x-60 top-0 h-[5px] w-1/4 bg-gradient-to-r from-transparent via-[#1D7AD6] to-transparent blur-sm" />
          <div className="absolute inset-x-60 top-0 h-px w-1/4 bg-gradient-to-r from-transparent via-[#7DB8F2] to-transparent" />
          {cerca && (
            <Suspense fallback={null}>
              <SparklesCore key={modo} background="transparent" minSize={0.4} maxSize={noche ? 1.2 : 1.4} particleDensity={1200}
                className="h-full w-full" particleColor={noche ? '#FFF3C4' : '#0B4DA2'} />
            </Suspense>
          )}
          {/* Desvanece los bordes con el color de fondo de la página */}
          <div className="cierre-velo absolute inset-0 h-full w-full [mask-image:radial-gradient(350px_200px_at_top,transparent_20%,white)]" />
        </div>
      </div>
    </section>
  )
}
