/*
 * Sección de afiliación de la portada.
 * Los pasos usan un efecto inspirado en «GSAP pinned image mask reveal on scroll» de gridmorphic
 * (codepen.io/gridmorphic/pen/WbQPRwv, licencia MIT), hecho sin librerías: la imagen queda fija y,
 * al pasar al siguiente paso, se recorta de abajo hacia arriba y deja ver la siguiente.
 */
import { useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { useAlDesplazar, limitar } from './animaciones'
import BotonDestello from './BotonDestello'
import { SITIO } from './contenido'
import { ILUSTRACIONES_AFILIACION } from './ilustracionesAfiliacion'
import { estadisticasPublicas } from './publico'

const d = (n: number) => ({ '--d': n }) as CSSProperties
const A = SITIO.afiliacion
// Color de fondo de cada paso [día, noche]
const FONDOS: [string, string][] = [['#F2F7FC', '#030F2E'], ['#E3EFFB', '#06194A'], ['#FFF6DD', '#1B1F3A'], ['#DCE8F7', '#061E54']]

const ICONOS: Record<string, string> = {
  presente: 'M3 13h18M12 9v12M12 9c-2-4-6-4-6-1s6 1 6 1zm0 0c2-4 6-4 6-1s-6 1-6 1zM3 9h18v12H3z',
  defensa: 'M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6zm-3 9 2 2 4-4',
  representacion: 'M5 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0M13 8a3 3 0 1 0 6 0 3 3 0 1 0-6 0M2 20c0-3 3-5 6-5s6 2 6 5M14 15c3 0 6 2 6 5',
  capacitacion: 'M2 8l10-5 10 5-10 5zM6 10v5c3 2 9 2 12 0v-5',
}

function Imagen({ n }: { n: number }) {
  const foto = A.pasos[n].imagen
  return foto
    ? <img src={foto} alt="" className="size-full object-cover" />
    // Ilustración propia (SVG fijo del proyecto)
    : <div className="size-full [&>svg]:size-full [&>svg]:block" dangerouslySetInnerHTML={{ __html: ILUSTRACIONES_AFILIACION[n] }} />
}

function Contador({ total }: { total: number }) {
  const caja = useRef<HTMLDivElement>(null)
  const cifra = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = caja.current
    if (!el) return
    let id = 0
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      obs.disconnect()
      const t0 = performance.now()
      const paso = (t: number) => {
        const q = limitar((t - t0) / 1600)
        if (cifra.current) cifra.current.textContent = Math.round(total * (1 - Math.pow(1 - q, 3))).toLocaleString('es-PE')
        if (q < 1) id = requestAnimationFrame(paso)
      }
      id = requestAnimationFrame(paso)
    }, { threshold: 0.5 })
    obs.observe(el)
    return () => { obs.disconnect(); cancelAnimationFrame(id) }
  }, [total])
  return (
    <div ref={caja} className="rounded-3xl p-7 text-center text-white ring-1 ring-oro-500/40" style={{ background: 'radial-gradient(circle at 80% 0%, #1D7AD6 0, transparent 55%), #061E54' }}>
      <b ref={cifra} className="block text-6xl leading-none font-extrabold tabular text-oro-300 md:text-7xl">{total.toLocaleString('es-PE')}</b>
      <span className="mt-2 block text-marca-100">trabajadores ya son parte del sindicato</span>
    </div>
  )
}

export default function SeccionAfiliacion({ quieto }: { quieto: boolean }) {
  const estadisticas = useQuery({ queryKey: ['publico-estadisticas'], queryFn: estadisticasPublicas, retry: false })
  const total = estadisticas.data?.afiliadosActivos ?? 0

  const seccion = useRef<HTMLElement>(null)
  const lista = useRef<HTMLUListElement>(null)
  const marco = useRef<HTMLDivElement>(null)
  const [paso, setPaso] = useState(0)
  const [marcados, setMarcados] = useState(quieto ? A.requisitos.length : 0)

  // Requisitos que se marcan solos al llegar
  useEffect(() => {
    const el = lista.current
    if (!el || quieto) return
    const tiempos: number[] = []
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      obs.disconnect()
      A.requisitos.forEach((_, i) => tiempos.push(window.setTimeout(() => setMarcados(i + 1), 350 * i + 200)))
    }, { threshold: 0.5 })
    obs.observe(el)
    return () => { obs.disconnect(); tiempos.forEach(clearTimeout) }
  }, [quieto])

  // Cortina: cada imagen se recorta de abajo hacia arriba según el avance entre pasos
  const alDesplazar = useCallback(() => {
    const s = seccion.current, m = marco.current
    if (!s || !m || !window.matchMedia('(min-width: 768px)').matches) { if (s) s.style.backgroundColor = ''; return }
    const bloques = [...s.querySelectorAll<HTMLElement>('[data-paso]')]
    if (!bloques.length) return
    const centro = window.innerHeight / 2
    const r0 = bloques[0].getBoundingClientRect()
    const p = limitar((centro - (r0.top + r0.height / 2)) / bloques[0].offsetHeight, 0, bloques.length - 1)
    m.querySelectorAll<HTMLElement>('[data-capa]').forEach((capa, i) => {
      const t = limitar(p - i)
      capa.style.clipPath = `inset(0 0 ${t * 100}% 0)`
      const hijo = capa.firstElementChild as HTMLElement | null
      if (hijo) hijo.style.transform = `translateY(${-t * 8}%) scale(${1 + (1 - limitar(p - i + 1)) * 0.06})`
    })
    const k = Math.floor(p), f = p - k
    const noche = !!s.closest('[data-modo="noche"]')
    const a = FONDOS[k][noche ? 1 : 0], b = FONDOS[Math.min(k + 1, FONDOS.length - 1)][noche ? 1 : 0]
    const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
    const A1 = hex(a), B1 = hex(b)
    s.style.backgroundColor = `rgb(${A1.map((v, i) => Math.round(v + (B1[i] - v) * f)).join(',')})`
    setPaso(Math.min(A.pasos.length - 1, Math.round(p)))
    const barra = m.querySelector<HTMLElement>('[data-barra]')
    if (barra) barra.style.width = `${((p + 1) / A.pasos.length) * 100}%`
  }, [])
  useAlDesplazar(alDesplazar, !quieto)

  return (
    <div id="afiliate" className="scroll-mt-20">
      {/* ¿Por qué afiliarme? */}
      <section className="mx-auto max-w-6xl px-4 pt-20">
        <p className="revela text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Afíliate</p>
        <h2 className="revela titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]" style={d(1)}>¿Por qué afiliarme?</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {A.beneficios.map((b, i) => (
            <div key={b.titulo} className="revela rounded-2xl bg-marca-50 p-6 ring-1 ring-marca-600/15 noche:bg-[#0A2560] noche:ring-white/10" style={d(i + 2)}>
              <span className="grid size-12 place-items-center rounded-xl bg-marca-700 text-white">
                <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICONOS[b.icono]} /></svg>
              </span>
              <p className="mt-4 text-lg font-semibold text-marca-900 noche:text-[#E6EEF8]">{b.titulo}</p>
              <p className="mt-1 text-sm text-slate-600 noche:text-[#A9BCD6]">{b.texto}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ¿Puedo afiliarme? + contador */}
      <section className={`mx-auto grid max-w-6xl items-center gap-8 px-4 py-16 ${total > 0 ? 'md:grid-cols-[1.2fr_1fr]' : ''}`}>
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Requisitos</p>
          <h2 className="titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]">¿Puedo afiliarme?</h2>
          <ul ref={lista} className="mt-6 grid gap-3">
            {A.requisitos.map((r, i) => {
              const ok = i < marcados
              return (
                <li key={r} className="flex items-center gap-3 text-base text-slate-800 noche:text-[#E6EEF8]">
                  <span className={`grid size-7 flex-none place-items-center rounded-lg transition duration-300 ${ok ? 'bg-emerald-600' : 'ring-2 ring-inset ring-marca-600/25 noche:ring-white/20'}`}>
                    <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden
                      style={{ strokeDasharray: 24, strokeDashoffset: ok ? 0 : 24, transition: 'stroke-dashoffset .4s ease .1s' }}><path d="m5 12 5 5 9-10" /></svg>
                  </span>
                  {r}
                </li>
              )
            })}
          </ul>
        </div>
        {total > 0 && <Contador total={total} />}
      </section>

      {/* Cuatro pasos con la imagen que se revela */}
      <section ref={seccion} className="transition-colors duration-200">
        <div className="mx-auto max-w-6xl px-4 pt-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Cómo afiliarte</p>
          <h2 className="titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]">Únete en {A.pasos.length} pasos</h2>
        </div>
        <div className="mx-auto flex max-w-6xl justify-between gap-14 px-4">
          <div className="w-full md:max-w-md">
            {A.pasos.map((s, i) => (
              <article key={s.titulo} data-paso className={`flex flex-col justify-center py-10 ${quieto ? '' : 'md:min-h-dvh'}`}>
                <span className="grid size-11 place-items-center rounded-full bg-marca-700 text-lg font-extrabold text-white ring-[3px] ring-oro-500">{i + 1}</span>
                <h3 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-marca-900 noche:text-[#E6EEF8] md:text-4xl">{s.titulo}</h3>
                <p className="mt-3 text-lg leading-relaxed text-slate-600 noche:text-[#A9BCD6]">{s.texto}</p>
                {s.etiquetas.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {s.etiquetas.map((e) => <span key={e} className="rounded-full bg-marca-600/10 px-3 py-1 text-sm font-semibold text-marca-700 noche:bg-white/10 noche:text-[#7DB8F2]">{e}</span>)}
                  </div>
                )}
                {i === A.pasos.length - 1 && (
                  <div className="mt-7 flex flex-wrap items-center gap-4">
                    {A.formulario
                      ? <BotonDestello a={A.formulario} principal>Llenar mi ficha</BotonDestello>
                      : <span className="rounded-full bg-oro-500 px-5 py-3 text-sm font-bold text-marca-900">Ficha en línea: muy pronto</span>}
                    {SITIO.contacto.whatsapp && (
                      <a href={`https://wa.me/${SITIO.contacto.whatsapp}`} target="_blank" rel="noopener noreferrer"
                        className="rounded-full px-5 py-3 text-sm font-bold text-marca-900 ring-2 ring-marca-600/25 hover:bg-white/50 noche:text-[#E6EEF8] noche:ring-white/20">Escríbenos por WhatsApp</a>
                    )}
                  </div>
                )}
                {/* En celular, la imagen va debajo de cada paso */}
                <div className={`mt-6 aspect-[6/5] overflow-hidden rounded-2xl ${quieto ? '' : 'md:hidden'}`} aria-hidden><Imagen n={i} /></div>
              </article>
            ))}
          </div>
          {!quieto && (
            <div className="relative hidden w-full max-w-lg md:block">
              <div ref={marco} className="sticky top-[calc(50dvh-200px)] h-[440px] overflow-hidden rounded-3xl shadow-[0_24px_60px_-24px_rgba(6,30,84,0.5)]" aria-hidden>
                {A.pasos.map((s, i) => (
                  <div key={s.titulo} data-capa className="absolute inset-0" style={{ zIndex: 10 - i }}>
                    <div className="size-full"><Imagen n={i} /></div>
                  </div>
                ))}
                <div className="absolute bottom-3.5 left-3.5 z-20 rounded-xl bg-marca-900/80 px-3 py-2 text-white backdrop-blur">
                  <span className="text-2xl font-extrabold">{paso + 1}</span><span className="text-sm text-marca-100">/{A.pasos.length}</span>
                  <span className="mt-1.5 block h-1 w-16 overflow-hidden rounded-full bg-white/20"><span data-barra className="block h-full w-1/4 bg-oro-500" /></span>
                </div>
              </div>
            </div>
          )}
        </div>
        <div className="h-10" />
      </section>
    </div>
  )
}
