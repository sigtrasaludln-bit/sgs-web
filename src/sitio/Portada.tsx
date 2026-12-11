import { useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { useAlDesplazar, progresoDe, suave, tramo, useRevelar } from './animaciones'
import BotonBrillo from './BotonBrillo'
import { claseBrillo } from './brilloClases'
import CarruselComunicados from './CarruselComunicados'
import SeccionAfiliacion from './SeccionAfiliacion'
import TarjetaPresente from './TarjetaPresente'
import SeccionDocumentos from './SeccionDocumentos'
import { SITIO } from './contenido'
import { comunicadosPublicos, documentosPublicos, type ComunicadoPublico } from './publico'
import { FIGURAS_ABRAZO, prefiereQuieto } from './sello/datos'
import Sello from './sello/Sello'
import RotatingText from '../components/RotatingText'
import Bienvenida from './Bienvenida'
import LucesNoche from './LucesNoche'
import { DURACION_BIENVENIDA, debeMostrarBienvenida } from './bienvenidaDatos'

const d = (n: number) => ({ '--d': n }) as CSSProperties
const FONDO_ENTRADA = 'radial-gradient(circle at 50% 45%, #0B4DA2 0, #061E54 62%)'
const FONDO_PORTADA = 'radial-gradient(circle at 72% 18%, #1D7AD6 0, transparent 46%), radial-gradient(circle at 18% 92%, #1D7AD6 0, transparent 38%), #0B4DA2'

// Figuras del abrazo que flotan de fondo en «Quiénes somos»: [figura, x %, y %, velocidad, ancho px]
const FLOTANTES: [number, number, number, number, number][] = [
  [1, 6, 8, 0.35, 150], [4, 80, 10, -0.25, 120], [6, 88, 62, 0.5, 170], [8, 10, 72, -0.4, 110], [2, 46, 88, 0.2, 90],
]

// Estrellas de la portada en modo noche (posiciones fijas): quedan de respaldo si el navegador no puede mostrar las luces
const ESTRELLAS = Array.from({ length: 40 }, (_, i) => ({
  left: `${(i * 37.3) % 100}%`, top: `${(i * 61.7) % 100}%`, animationDelay: `${-((i * 0.77) % 3)}s`, opacity: 0.3 + ((i * 13) % 7) / 10,
}))
function Estrellas() {
  return <div className="estrellas noche:bg-[#030F2E]/45" aria-hidden>{ESTRELLAS.map((s, i) => <i key={i} style={s} />)}</div>
}

const LINEAS_TITULO = ['Unidos por nuestros derechos', 'y por una salud digna']
const MS_POR_LETRA = 40

// Final del título: «y por una» fijo y las frases que caen en el bloque dorado (efecto Rotating Text de React Bits).
// La primera frase es la del lema; la directiva puede cambiar o agregar frases aquí.
const INICIO_LINEA_2 = 'y por una'
const FRASES_TITULO = ['salud digna', 'atención de calidad', 'jornada justa']
const LINEAS_ANIMADAS = [LINEAS_TITULO[0], INICIO_LINEA_2]
const LETRAS_ANIMADAS = LINEAS_ANIMADAS.join('').replace(/ /g, '').length

/** Bloque dorado con la frase que va cambiando. Antes de aparecer deja el espacio reservado para que el título no salte. */
function BloqueDorado({ visible }: { visible: boolean }) {
  if (!visible) {
    return <span className="invisible inline-flex whitespace-pre px-[0.28em] py-[0.1em]">{FRASES_TITULO[0]}</span>
  }
  return (
    <RotatingText
      texts={FRASES_TITULO}
      effect="drop"
      highlight
      highlightColor="#e6a817"
      staggerDuration={0.04}
      staggerFrom="first"
      rotationInterval={2400}
      splitLevelClassName="overflow-hidden pb-[0.06em]"
      animatePresenceInitial
    />
  )
}

// Desde tablet el título va en dos líneas sin cortarse; en celular puede partirse
const LINEA_1 = 'block md:whitespace-nowrap'
const LINEA_2 = 'flex flex-wrap items-center justify-center gap-x-[0.22em] gap-y-1 md:flex-nowrap'

/** Título que aparece letra por letra (con desenfoque) cuando se le agrega la clase "animar"; al terminar cae el bloque dorado. */
function TituloLetras() {
  const ref = useRef<HTMLHeadingElement>(null)
  const [bloque, setBloque] = useState(false)
  useEffect(() => {
    const h = ref.current
    if (!h) return
    let t: ReturnType<typeof setTimeout> | undefined
    const revisar = () => {
      if (t === undefined && h.classList.contains('animar')) t = setTimeout(() => setBloque(true), LETRAS_ANIMADAS * MS_POR_LETRA + 250)
    }
    const obs = new MutationObserver(revisar)
    obs.observe(h, { attributes: true, attributeFilter: ['class'] })
    revisar()
    return () => { obs.disconnect(); if (t !== undefined) clearTimeout(t) }
  }, [])
  let n = 0
  const letras = (linea: string) => linea.split(' ').map((palabra, pi) => (
    <span key={pi}>
      {pi > 0 && ' '}
      <span className="inline-block whitespace-nowrap">
        {[...palabra].map((letra, i) => (
          <span key={i} className="letra" style={{ animationDelay: `${n++ * MS_POR_LETRA}ms` }}>{letra}</span>
        ))}
      </span>
    </span>
  ))
  return (
    <h1 ref={ref} id="titulo-portada" className="titulo-letras mt-5 text-[clamp(2.25rem,6.4vw,4.75rem)] font-extrabold leading-[1.05] tracking-tight">
      {/* Los lectores de pantalla leen la frase completa, no letra por letra */}
      <span className="sr-only">{LINEAS_TITULO.join(' ')}</span>
      <span aria-hidden>
        <span className={LINEA_1}>{letras(LINEAS_ANIMADAS[0])}</span>
        <span className={`${LINEA_2} mt-1`}>
          <span>{letras(INICIO_LINEA_2)}</span>
          <BloqueDorado visible={bloque} />
        </span>
      </span>
    </h1>
  )
}

function TextoPortada({ destacado, animado = false }: { destacado?: ComunicadoPublico; animado?: boolean }) {
  return (
    <div className="relative mx-auto w-full max-w-6xl px-4 text-center">
      <span data-h className={claseBrillo('oro', false, 'brl-insignia')}>
        Sindicato General de Trabajadores de Salud · DIRIS Lima Norte
      </span>
      {animado ? <TituloLetras /> : (
        <h1 className="mt-5 text-[clamp(2.25rem,6.4vw,4.75rem)] font-extrabold leading-[1.05] tracking-tight text-balance">
          <span className="sr-only">{LINEAS_TITULO.join(' ')}</span>
          <span aria-hidden>
            <span className={LINEA_1}>{LINEAS_TITULO[0]}</span>
            <span className={`${LINEA_2} mt-1`}><span>{INICIO_LINEA_2}</span><BloqueDorado visible /></span>
          </span>
        </h1>
      )}
      <p data-h className="mx-auto mt-5 max-w-xl text-lg text-marca-100">{SITIO.lema}.</p>
      <div data-h className="mt-8 flex flex-wrap justify-center gap-4">
        <BotonBrillo a="#afiliate" principal>Cómo afiliarte</BotonBrillo>
        <BotonBrillo to="/comunicados">Ver comunicados</BotonBrillo>
      </div>
      {destacado?.fijado && (
        <Link data-h to={`/comunicados/${destacado.id}`} className={claseBrillo('oscuro', false, 'brl-pildora mt-8 text-sm')}>
          <span className="rounded-full bg-oro-500 px-2 py-0.5 text-xs font-bold text-marca-900">Importante</span>
          <span className="truncate">{destacado.titulo}</span>
          <span className="flecha-mov" aria-hidden>→</span>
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
        <section className="relative text-white" style={{ background: FONDO_PORTADA }}>
          <LucesNoche respaldo={<Estrellas />} />
          <div className="relative py-16 md:py-24">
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
              <LucesNoche respaldo={<Estrellas />} />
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
              <p className="revela text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Comunicados</p>
              <h2 className="revela titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]" style={d(1)}>Lo último del sindicato</h2>
            </div>
            <Link to="/comunicados" className="text-sm font-semibold text-marca-700 noche:text-[#7DB8F2] hover:underline">Ver todos <span className="flecha-mov" aria-hidden>→</span></Link>
          </div>
          {comunicados.isLoading && <p className="mt-8 text-sm text-slate-500 noche:text-[#A9BCD6]">Cargando…</p>}
          {comunicados.data?.length === 0 && <p className="mt-8 text-sm text-slate-500 noche:text-[#A9BCD6]">Pronto publicaremos nuestros comunicados aquí.</p>}
          {comunicados.error && <p className="mt-8 text-sm text-slate-500 noche:text-[#A9BCD6]">No pudimos cargar los comunicados. Intenta más tarde.</p>}
          {!!comunicados.data?.length && <CarruselComunicados comunicados={comunicados.data.slice(0, 12)} />}
        </div>
      </section>

      {/* Nosotros, con figuras del abrazo flotando */}
      <section id="nosotros" ref={nosotros} className="relative scroll-mt-20 overflow-hidden bg-marca-50 noche:bg-marca-900">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {FLOTANTES.map(([f, x, y, v, w]) => (
            <img key={f} src={FIGURAS_ABRAZO[f]} alt="" data-v={v} className="absolute opacity-15 will-change-transform"
              style={{ left: `${x}%`, top: `${y}%`, width: w }} />
          ))}
        </div>
        <div className="relative mx-auto grid max-w-6xl gap-10 px-4 py-20 md:grid-cols-2">
          <div>
            <p className="revela text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Nosotros</p>
            <h2 className="revela titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]" style={d(1)}>Quiénes somos</h2>
            <div className="mt-5 space-y-4 text-slate-700 noche:text-[#E6EEF8]">
              {SITIO.quienesSomos.map((p, n) => <p key={p} className="revela" style={d(n + 2)}>{p}</p>)}
            </div>
            {SITIO.registro && <p className="revela mt-5 text-sm text-slate-500 noche:text-[#A9BCD6]" style={d(4)}>{SITIO.registro}</p>}
          </div>
          <div className="revela self-center" style={d(2)}>
            <TarjetaPresente quieto={quieto} />
          </div>
        </div>
      </section>

      {/* Afiliación: beneficios, requisitos y los pasos con la imagen que se revela */}
      <SeccionAfiliacion quieto={quieto} />

      {/* Documentos institucionales */}
      <SeccionDocumentos documentos={documentos.data} d={d} />

      {/* Contacto */}
      {hayContacto && (
        <section className="mx-auto max-w-6xl px-4 py-20">
          <p className="revela text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Contacto</p>
          <h2 className="revela titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]" style={d(1)}>Escríbenos</h2>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            {c.whatsapp && <a href={`https://wa.me/${c.whatsapp}`} target="_blank" rel="noopener noreferrer" className={claseBrillo('solido', true)}>WhatsApp</a>}
            {c.correo && <a href={`mailto:${c.correo}`} className={claseBrillo('claro', true, 'brl-normal')}>{c.correo}</a>}
            {c.facebook && <a href={c.facebook} target="_blank" rel="noopener noreferrer" className={claseBrillo('claro', true)}>Facebook</a>}
          </div>
          {(c.direccion || c.horario) && <p className="mt-4 text-sm text-slate-600 noche:text-[#A9BCD6]">{[c.direccion, c.horario].filter(Boolean).join(' · ')}</p>}
        </section>
      )}
    </main>
  )
}
