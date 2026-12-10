import { useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { useAlDesplazar, progresoDe, suave, tramo, useRevelar } from './animaciones'
import CarruselComunicados from './CarruselComunicados'
import { SITIO } from './contenido'
import { comunicadosPublicos, documentosPublicos, fechaLarga, TIPOS_DOC, type ComunicadoPublico } from './publico'
import { FIGURAS_ABRAZO, prefiereQuieto } from './sello/datos'
import Sello from './sello/Sello'
import Bienvenida from './Bienvenida'
import { DURACION_BIENVENIDA, debeMostrarBienvenida } from './bienvenidaDatos'

const d = (n: number) => ({ '--d': n }) as CSSProperties
const FONDO_ENTRADA = 'radial-gradient(circle at 50% 45%, #0B4DA2 0, #061E54 62%)'
const FONDO_PORTADA = 'radial-gradient(circle at 72% 18%, #1D7AD6 0, transparent 46%), radial-gradient(circle at 18% 92%, #1D7AD6 0, transparent 38%), #0B4DA2'

// Figuras del abrazo que flotan de fondo en «Quiénes somos»: [figura, x %, y %, velocidad, ancho px]
const FLOTANTES: [number, number, number, number, number][] = [
  [1, 6, 8, 0.35, 150], [4, 80, 10, -0.25, 120], [6, 88, 62, 0.5, 170], [8, 10, 72, -0.4, 110], [2, 46, 88, 0.2, 90],
]

const LINEAS_TITULO = ['Unidos por nuestros derechos', 'y por una salud digna']
const MS_POR_LETRA = 40

/** Título que aparece letra por letra (con desenfoque) cuando se le agrega la clase "animar". */
function TituloLetras() {
  let n = 0
  return (
    <h1 id="titulo-portada" className="titulo-letras mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight md:text-6xl">
      {/* Los lectores de pantalla leen la frase completa, no letra por letra */}
      <span className="sr-only">{LINEAS_TITULO.join(' ')}</span>
      <span aria-hidden>
        {LINEAS_TITULO.map((linea, li) => (
          <span key={li} className="block">
            {linea.split(' ').map((palabra, pi) => (
              <span key={pi}>
                {pi > 0 && ' '}
                <span className="inline-block whitespace-nowrap">
                  {[...palabra].map((letra, i) => (
                    <span key={i} className="letra" style={{ animationDelay: `${n++ * MS_POR_LETRA}ms` }}>{letra}</span>
                  ))}
                </span>
              </span>
            ))}
          </span>
        ))}
      </span>
    </h1>
  )
}

function TextoPortada({ destacado, animado = false }: { destacado?: ComunicadoPublico; animado?: boolean }) {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 text-center">
      <span data-h className="inline-block rounded-full px-3 py-1 text-xs font-medium tracking-wide text-oro-300 ring-1 ring-oro-500/70">
        Sindicato General de Trabajadores de Salud · DIRIS Lima Norte
      </span>
      {animado ? <TituloLetras /> : (
        <h1 className="mt-5 text-4xl font-extrabold leading-[1.05] tracking-tight text-balance md:text-6xl">
          {LINEAS_TITULO.map((l) => <span key={l} className="block">{l}</span>)}
        </h1>
      )}
      <p data-h className="mx-auto mt-5 max-w-xl text-lg text-marca-100">{SITIO.lema}.</p>
      <div data-h className="mt-8 flex flex-wrap justify-center gap-3">
        <a href="#afiliate" className="rounded-lg bg-white px-5 py-3 text-sm font-semibold text-marca-900 shadow hover:bg-marca-50">Cómo afiliarte</a>
        <Link to="/comunicados" className="rounded-lg px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/50 hover:bg-white/10">Ver comunicados</Link>
      </div>
      {destacado?.fijado && (
        <Link data-h to={`/comunicados/${destacado.id}`} className="mt-8 inline-flex max-w-full items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm ring-1 ring-white/20 hover:bg-white/15">
          <span className="rounded-full bg-oro-500 px-2 py-0.5 text-xs font-bold text-marca-900">Importante</span>
          <span className="truncate">{destacado.titulo}</span>
          <span aria-hidden>→</span>
        </Link>
      )}
    </div>
  )
}

export default function Portada() {
  const comunicados = useQuery({ queryKey: ['publico-comunicados'], queryFn: comunicadosPublicos })
  const documentos = useQuery({ queryKey: ['publico-documentos'], queryFn: documentosPublicos })
  const recientes = (comunicados.data ?? []).slice(0, 3)
  const c = SITIO.contacto
  const hayContacto = Object.values(c).some(Boolean)
  const pasos = SITIO.afiliacion.pasos

  const [quieto] = useState(prefiereQuieto)
  // Pantalla de bienvenida con el logo (una vez por visita); el sello grande aparece cuando termina
  const [bienvenida, setBienvenida] = useState(() => debeMostrarBienvenida(prefiereQuieto()))
  const [conBienvenida] = useState(bienvenida)
  const terminarBienvenida = useCallback(() => setBienvenida(false), [])
  const raiz = useRef<HTMLElement>(null)
  const intro = useRef<HTMLDivElement>(null)
  const zoom = useRef<HTMLDivElement>(null)
  const abrazo = useRef<HTMLDivElement>(null)
  const heroe = useRef<HTMLDivElement>(null)
  const pista = useRef<HTMLDivElement>(null)
  const nosotros = useRef<HTMLDivElement>(null)
  const bloquePasos = useRef<HTMLElement>(null)
  const barra = useRef<HTMLSpanElement>(null)
  const [pasoActivo, setPasoActivo] = useState(0)

  useRevelar(raiz, [comunicados.data, documentos.data])

  // La cabecera flota sobre la entrada y se esconde hasta que termina el zoom.
  useEffect(() => {
    if (quieto) return
    const html = document.documentElement
    html.dataset.intro = 'activo'
    return () => { delete html.dataset.intro }
  }, [quieto])

  const alDesplazar = useCallback(() => {
    const vh = window.innerHeight
    // Momentos 1 y 2: el sello crece y su centro se abre como ventana hacia la portada.
    const i = intro.current, z = zoom.current, h = heroe.current
    if (i && z && h) {
      const p = progresoDe(i)
      const k = suave(tramo(p, 0.08, 0.72))
      const escala = 1 + k * k * 9
      z.style.transform = `scale(${escala}) rotate(${-25 * k}deg)`
      z.style.opacity = String(1 - tramo(p, 0.55, 0.75))
      const centro = z.querySelector<HTMLElement>('.sello-centro')
      if (centro) centro.style.opacity = String(1 - tramo(p, 0.04, 0.14))
      if (abrazo.current) abrazo.current.style.transform = `scale(${1 + k * 1.4})`
      const radio = z.offsetWidth * 0.135 * escala * tramo(p, 0.12, 0.3)
      h.style.clipPath = p >= 0.78 ? 'none' : `circle(${radio}px at 50% 50%)`
      h.querySelectorAll<HTMLElement>('[data-h]').forEach((el, n) => {
        const q = suave(tramo(p, 0.6 + n * 0.05, 0.82 + n * 0.04))
        el.style.opacity = String(q)
        el.style.transform = `translateY(${(1 - q) * 60}px)`
      })
      // El título aparece letra por letra cuando la ventana del sello ya mostró la portada.
      const titulo = h.querySelector('#titulo-portada')
      if (titulo && p >= 0.6) titulo.classList.add('animar')
      if (pista.current) pista.current.style.opacity = String(1 - tramo(p, 0, 0.08))
      document.documentElement.dataset.intro = p > 0.85 ? 'fin' : 'activo'
    }
    // Momento 4: los pasos avanzan con el scroll mientras la sección queda fija.
    if (bloquePasos.current) {
      const q = progresoDe(bloquePasos.current)
      setPasoActivo(Math.min(2, Math.floor(q * 3)))
      if (barra.current) barra.current.style.width = `${q * 100}%`
    }
    // Paralaje de las figuras del abrazo
    const n = nosotros.current
    if (n) {
      const r = n.getBoundingClientRect()
      if (r.bottom > 0 && r.top < vh) {
        n.querySelectorAll<HTMLElement>('[data-v]').forEach((im) => {
          const v = Number(im.dataset.v)
          im.style.transform = `translateY(${(r.top + r.height / 2 - vh / 2) * v}px) rotate(${r.top * v * 0.05}deg)`
        })
      }
    }
  }, [])
  useAlDesplazar(alDesplazar, !quieto)

  return (
    <main ref={raiz}>
      {bienvenida && <Bienvenida alTerminar={terminarBienvenida} />}
      {/* Momentos 1 y 2: entrada con el sello */}
      {quieto ? (
        <section className="text-white" style={{ background: FONDO_PORTADA }}>
          <div className="py-16 md:py-24">
            <Sello tema="oscuro" className="mx-auto mb-8 w-48 md:w-56" />
            <TextoPortada destacado={recientes[0]} />
          </div>
        </section>
      ) : (
        <div ref={intro} className="relative h-[320vh]">
          <div className="sticky top-0 h-dvh overflow-hidden" style={{ background: FONDO_ENTRADA }}>
            <div className="absolute inset-0 z-[3] grid place-items-center">
              <div ref={zoom} className="w-[min(500px,82vmin)] will-change-transform">
                <Sello tema="oscuro" className="sello-aparece w-full" abrazoRef={abrazo}
                  style={conBienvenida ? { animationDelay: `${DURACION_BIENVENIDA - 700}ms` } : undefined} />
              </div>
            </div>
            <div ref={heroe} className="absolute inset-0 z-[4] grid grid-cols-[minmax(0,1fr)] place-items-center text-white" style={{ background: FONDO_PORTADA, clipPath: 'circle(0px at 50% 50%)' }}>
              <TextoPortada destacado={recientes[0]} animado />
            </div>
            <div ref={pista} className="absolute bottom-7 left-1/2 z-[5] flex -translate-x-1/2 flex-col items-center gap-2 text-xs uppercase tracking-widest text-marca-100" aria-hidden>
              <span className="pista-raton" />
              Desliza
            </div>
          </div>
        </div>
      )}

      {/* Comunicados: carrusel, 3 a la vez; las flechas recorren los anteriores */}
      <section className="seccion-com">
        <div className="relative mx-auto max-w-6xl px-4 py-16 md:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="revela text-sm font-semibold uppercase tracking-wider text-marca-700">Comunicados</p>
              <h2 className="revela titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900" style={d(1)}>Lo último del sindicato</h2>
            </div>
            <Link to="/comunicados" className="text-sm font-semibold text-marca-700 hover:underline">Ver todos →</Link>
          </div>
          {comunicados.isLoading && <p className="mt-8 text-sm text-slate-500">Cargando…</p>}
          {comunicados.data?.length === 0 && <p className="mt-8 text-sm text-slate-500">Pronto publicaremos nuestros comunicados aquí.</p>}
          {comunicados.error && <p className="mt-8 text-sm text-slate-500">No pudimos cargar los comunicados. Intenta más tarde.</p>}
          {!!comunicados.data?.length && <CarruselComunicados comunicados={comunicados.data.slice(0, 12)} />}
        </div>
      </section>

      {/* Nosotros, con figuras del abrazo flotando */}
      <section id="nosotros" ref={nosotros} className="relative scroll-mt-20 overflow-hidden bg-marca-50">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {FLOTANTES.map(([f, x, y, v, w]) => (
            <img key={f} src={FIGURAS_ABRAZO[f]} alt="" data-v={v} className="absolute opacity-15 will-change-transform"
              style={{ left: `${x}%`, top: `${y}%`, width: w }} />
          ))}
        </div>
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-2">
          <div>
            <p className="revela text-sm font-semibold uppercase tracking-wider text-marca-700">Nosotros</p>
            <h2 className="revela titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900" style={d(1)}>Quiénes somos</h2>
            <div className="mt-5 space-y-4 text-slate-700">
              {SITIO.quienesSomos.map((p, n) => <p key={p} className="revela" style={d(n + 2)}>{p}</p>)}
            </div>
            {SITIO.registro && <p className="revela mt-5 text-sm text-slate-500" style={d(4)}>{SITIO.registro}</p>}
          </div>
          <div className="revela self-center rounded-2xl bg-white p-8 shadow-[inset_4px_0_0_var(--color-oro-500)] ring-1 ring-slate-200" style={d(2)}>
            <p className="text-sm font-semibold uppercase tracking-wider text-marca-700">Beneficio</p>
            <h3 className="mt-1 text-2xl font-bold text-marca-900">{SITIO.presente.titulo}</h3>
            <p className="mt-4 text-slate-700">{SITIO.presente.texto}</p>
            <Link to="/consulta" className="mt-6 flex items-center justify-between gap-3 rounded-xl bg-marca-700 px-4 py-3 text-sm font-semibold text-white hover:bg-marca-800">
              Consulta si te corresponde y si tienes meses pendientes
              <span aria-hidden>→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Momento 4: Afíliate (sección fija mientras avanzan los pasos) */}
      <section id="afiliate" ref={bloquePasos} className={quieto ? 'scroll-mt-20' : 'relative h-[300vh]'}>
        <div className={quieto ? '' : 'sticky top-0 flex h-dvh items-center'}>
          <div className="mx-auto grid w-full max-w-6xl items-center gap-8 px-4 py-20 md:grid-cols-[1fr_1.25fr] md:gap-14">
            <div>
              <p className="text-sm font-semibold uppercase tracking-wider text-marca-700">Afíliate</p>
              <h2 className="titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900">Únete en tres pasos</h2>
              {!quieto && (
                <>
                  <p className="mt-4 text-[clamp(96px,18vw,200px)] font-black leading-[0.85] tracking-tighter text-marca-700 tabular" aria-hidden>
                    {pasoActivo + 1}<span className="text-[0.25em] tracking-normal text-slate-300">/{pasos.length}</span>
                  </p>
                  <div className="mt-6 h-1.5 overflow-hidden rounded-full bg-slate-200" aria-hidden>
                    <span ref={barra} className="block h-full w-0 bg-gradient-to-r from-marca-600 to-marca-700" />
                  </div>
                </>
              )}
            </div>
            <ol className="grid gap-4">
              {pasos.map((p, n) => {
                const estado = quieto ? 'activo' : n === pasoActivo ? 'activo' : n < pasoActivo ? 'hecho' : 'pendiente'
                return (
                  <li key={p.titulo}
                    className={`flex gap-4 rounded-2xl p-5 ring-1 transition duration-500 ${estado === 'activo' ? 'bg-marca-50 ring-2 ring-marca-600' : 'ring-slate-200'} ${estado === 'pendiente' ? 'scale-[0.97] opacity-40' : ''} ${estado === 'hecho' ? 'opacity-80' : ''}`}>
                    <span className={`grid size-10 flex-none place-items-center rounded-full bg-marca-700 text-lg font-bold text-white ${estado === 'activo' && !quieto ? 'ring-[3px] ring-oro-500' : ''}`}>{n + 1}</span>
                    <div>
                      <p className="text-lg font-semibold text-marca-900">{p.titulo}</p>
                      <p className="mt-1 text-sm text-slate-600">{p.texto}</p>
                    </div>
                  </li>
                )
              })}
            </ol>
          </div>
        </div>
      </section>

      {/* Documentos */}
      <section id="documentos" className="scroll-mt-20 bg-marca-50">
        <div className="mx-auto max-w-6xl px-4 py-20">
          <p className="revela text-sm font-semibold uppercase tracking-wider text-marca-700">Transparencia</p>
          <h2 className="revela titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900" style={d(1)}>Documentos</h2>
          {documentos.data?.length === 0 && <p className="mt-6 text-sm text-slate-500">Aún no hay documentos publicados.</p>}
          {!!documentos.data?.length && (
            <ul className="revela mt-8 divide-y divide-slate-200 rounded-2xl bg-white ring-1 ring-slate-200" style={d(2)}>
              {documentos.data.map((x) => (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">{TIPOS_DOC[x.tipo] ?? x.tipo}{x.numero ? ` N.° ${x.numero}` : ''} · {fechaLarga(x.fechaDocumento)}</p>
                    <p className="font-medium text-marca-900">{x.titulo}</p>
                    {x.descripcion && <p className="text-sm text-slate-600">{x.descripcion}</p>}
                  </div>
                  {x.tieneArchivo && (
                    <a href={`/api/publico/documentos/${x.id}/archivo`} target="_blank" rel="noopener noreferrer"
                      className="rounded-lg px-3 py-2 text-sm font-semibold text-marca-700 ring-1 ring-marca-600/30 hover:bg-marca-50">Ver documento</a>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {/* Contacto */}
      {hayContacto && (
        <section className="mx-auto max-w-6xl px-4 py-20">
          <p className="revela text-sm font-semibold uppercase tracking-wider text-marca-700">Contacto</p>
          <h2 className="revela titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900" style={d(1)}>Escríbenos</h2>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            {c.whatsapp && <a href={`https://wa.me/${c.whatsapp}`} target="_blank" rel="noopener noreferrer" className="rounded-lg bg-marca-700 px-4 py-2 font-semibold text-white hover:bg-marca-800">WhatsApp</a>}
            {c.correo && <a href={`mailto:${c.correo}`} className="rounded-lg px-4 py-2 font-semibold text-marca-700 ring-1 ring-marca-600/30 hover:bg-marca-50">{c.correo}</a>}
            {c.facebook && <a href={c.facebook} target="_blank" rel="noopener noreferrer" className="rounded-lg px-4 py-2 font-semibold text-marca-700 ring-1 ring-marca-600/30 hover:bg-marca-50">Facebook</a>}
          </div>
          {(c.direccion || c.horario) && <p className="mt-4 text-sm text-slate-600">{[c.direccion, c.horario].filter(Boolean).join(' · ')}</p>}
        </section>
      )}
    </main>
  )
}
