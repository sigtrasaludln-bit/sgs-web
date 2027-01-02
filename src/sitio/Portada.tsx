import { useQuery } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent as EventoPuntero } from 'react'
import { Link } from 'react-router'
import { useAlDesplazar, useRevelar } from './animaciones'
import BotonBrillo from './BotonBrillo'
import { claseBrillo } from './brilloClases'
import CarruselComunicados from './CarruselComunicados'
import SeccionAfiliacion from './SeccionAfiliacion'
import SeccionDocumentos from './SeccionDocumentos'
import SeccionConvenios from './SeccionConvenios'
import SeccionContacto from './contacto/SeccionContacto'
import SeccionCierre from './cierre/SeccionCierre'
import './conocenos/conoce-mas.css'
import SeccionNosotros, { FranjaEstablecimientos } from './SeccionNosotros'
import SeccionEnVivo from './envivo/SeccionEnVivo'
import { SITIO } from './contenido'
import { comunicadosPublicos, documentosPublicos, tarjetasDocumentos, type ComunicadoPublico } from './publico'
import { prefiereQuieto } from './sello/datos'
import pAmarillo from './nosotros/persona-amarillo.webp'
import pAzul from './nosotros/persona-azul.webp'
import pMorado from './nosotros/persona-morado.webp'
import pNaranja from './nosotros/persona-naranja.webp'
import pRojo from './nosotros/persona-rojo.webp'
import pVerde from './nosotros/persona-verde.webp'
import RotatingText from '../components/RotatingText'
import Bienvenida from './Bienvenida'
import FranjaProximos from './agenda/FranjaProximos'
import LucesNoche from './LucesNoche'
import MapaDia from './MapaDia'
import { debeMostrarBienvenida } from './bienvenidaDatos'

const d = (n: number) => ({ '--d': n }) as CSSProperties
const FONDO_PORTADA = 'radial-gradient(circle at 72% 18%, #1D7AD6 0, transparent 46%), radial-gradient(circle at 18% 92%, #1D7AD6 0, transparent 38%), #0B4DA2'

// Figuras de colores que flotan de fondo en «Quiénes somos», solo en los márgenes (fuera de la columna de texto de 72rem):
// [imagen, lado, altura %, velocidad del paralaje, ancho máximo px]. Con pantallas angostas no hay margen y no se muestran.
const FLOTANTES: [string, 'izq' | 'der', number, number, number][] = [
  [pAzul, 'izq', 6, 0.3, 140], [pRojo, 'der', 12, -0.25, 120], [pVerde, 'izq', 42, -0.35, 110],
  [pAmarillo, 'der', 48, 0.4, 140], [pMorado, 'izq', 76, 0.2, 120], [pNaranja, 'der', 82, -0.3, 110],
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

/** Título que aparece letra por letra (con desenfoque) cuando `iniciar` pasa a true; al terminar cae el bloque dorado. */
function TituloLetras({ iniciar }: { iniciar: boolean }) {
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
    <h1 ref={ref} id="titulo-portada" className={`titulo-letras ${iniciar ? 'animar' : ''} mt-5 text-[clamp(2.25rem,6.4vw,4.75rem)] font-extrabold leading-[1.05] tracking-tight`}>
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

function TextoPortada({ destacado, animado = false, iniciar = true }: { destacado?: ComunicadoPublico; animado?: boolean; iniciar?: boolean }) {
  return (
    <div className="relative mx-auto w-full max-w-6xl px-4 text-center">
      <span data-h style={d(0)} className={claseBrillo('oro', false, 'brl-insignia')}>
        Sindicato General de Trabajadores de Salud · DIRIS Lima Norte
      </span>
      {animado ? <TituloLetras iniciar={iniciar} /> : (
        <h1 className="mt-5 text-[clamp(2.25rem,6.4vw,4.75rem)] font-extrabold leading-[1.05] tracking-tight text-balance">
          <span className="sr-only">{LINEAS_TITULO.join(' ')}</span>
          <span aria-hidden>
            <span className={LINEA_1}>{LINEAS_TITULO[0]}</span>
            <span className={`${LINEA_2} mt-1`}><span>{INICIO_LINEA_2}</span><BloqueDorado visible /></span>
          </span>
        </h1>
      )}
      <p data-h style={d(1)} className="mx-auto mt-5 max-w-xl text-lg text-marca-100">{SITIO.lema}.</p>
      <div data-h style={d(2)} className="mt-8 flex flex-wrap justify-center gap-4">
        <BotonBrillo a="#afiliate" principal>Cómo afiliarte</BotonBrillo>
        <BotonBrillo to="/comunicados">Ver comunicados</BotonBrillo>
      </div>
      {destacado?.fijado && (
        <Link data-h style={d(3)} to={`/comunicados/${destacado.id}`} className={claseBrillo('oscuro', false, 'brl-pildora mt-8 text-sm')}>
          <span className="rounded-full bg-oro-500 px-2 py-0.5 text-xs font-bold text-marca-900">Importante</span>
          <span className="truncate">{destacado.titulo}</span>
          <span className="flecha-mov" aria-hidden>→</span>
        </Link>
      )}
    </div>
  )
}

/** Accesos a «Nosotros»: [palabra grande, título, texto, botón, ancla en la página] */
const ACCESOS: [string, string, string, string, string][] = [
  [SITIO.nosotros.fundacion.slice(0, 4), 'Nuestra historia', 'Cómo nacimos, nuestra misión y por qué luchamos', 'Leer la historia', 'historia-origen'],
  ['Junta', 'Junta Directiva', 'Quiénes te representan ante la DIRIS Lima Norte', 'Conócelos', 'equipo'],
  ['¿Dudas?', 'Preguntas frecuentes', 'Afiliación, cambio de sindicato y descuentos', 'Ver respuestas', 'preguntas'],
]
/** La luz dorada de cada acceso sigue al mouse */
function luzAccesos(e: EventoPuntero<HTMLElement>) {
  const item = (e.target as HTMLElement).closest<HTMLElement>('.ac-item')
  if (!item) return
  const r = item.getBoundingClientRect()
  item.style.setProperty('--x', `${e.clientX - r.left}px`)
  item.style.setProperty('--y', `${e.clientY - r.top}px`)
}

export default function Portada() {
  const comunicados = useQuery({ queryKey: ['publico-comunicados'], queryFn: comunicadosPublicos })
  const documentos = useQuery({ queryKey: ['publico-documentos'], queryFn: documentosPublicos })
  const tarjetasDoc = useQuery({ queryKey: ['publico-documentos-institucionales'], queryFn: tarjetasDocumentos, staleTime: 5 * 60_000 })
  const recientes = (comunicados.data ?? []).slice(0, 3)
  const c = SITIO.contacto
  const hayContacto = Boolean(c.direccion || c.correo || c.whatsapp || c.telefonos.length)

  const [quieto] = useState(prefiereQuieto)
  // Entrada: el logo es la pantalla de carga (una vez por visita); luego aparece la portada con los menús
  // Quien llega con un enlace a una sección (/#documentos) va directo a ella, sin la pantalla de bienvenida
  const [conEntrada] = useState(() => debeMostrarBienvenida(prefiereQuieto()) && !location.hash)
  const [bienvenida, setBienvenida] = useState(conEntrada)
  const [revelada, setRevelada] = useState(!conEntrada)
  const revelar = useCallback(() => setRevelada(true), [])
  const terminarBienvenida = useCallback(() => setBienvenida(false), [])
  const raiz = useRef<HTMLElement>(null)
  const nosotros = useRef<HTMLDivElement>(null)

  useRevelar(raiz, [comunicados.data, documentos.data, tarjetasDoc.data])

  // Mientras dura la entrada, la cabecera (menús) y el texto de la portada esperan ocultos.
  useEffect(() => {
    if (revelada) return
    const html = document.documentElement
    html.dataset.intro = 'activo'
    return () => { delete html.dataset.intro }
  }, [revelada])

  // Paralaje de las figuras del abrazo en «Quiénes somos»
  const alDesplazar = useCallback(() => {
    const vh = window.innerHeight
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
      {bienvenida && <Bienvenida alRevelar={revelar} alTerminar={terminarBienvenida} />}
      {/* Portada: título, lema y botones (el logo ya se vio en la entrada) */}
      <section className="relative flex min-h-[min(82dvh,720px)] items-center text-white" style={{ background: FONDO_PORTADA }}>
        <MapaDia />
        <LucesNoche respaldo={<Estrellas />} />
        <div className="portada-texto relative w-full py-20 md:py-24">
          <TextoPortada destacado={recientes[0]} animado={!quieto} iniciar={revelada} />
        </div>
      </section>

      {/* Transmisión en vivo, próxima o grabaciones recientes (no aparece si no hay nada) */}
      <SeccionEnVivo />

      {/* Confederaciones y convenios: bucle de logos */}
      <SeccionConvenios />

      {/* Comunicados: carrusel, 3 a la vez; las flechas recorren los anteriores */}
      <section className="seccion-com">
        <div className="relative mx-auto max-w-6xl px-4 pt-16 pb-12 md:pt-20 md:pb-14">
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

      {/* Agenda: los próximos eventos públicos (no aparece si no hay) */}
      <FranjaProximos />

      {/* Afiliación: beneficios, requisitos y los pasos con la imagen que se revela */}
      <SeccionAfiliacion quieto={quieto} />

      {/* Nosotros, con figuras del abrazo flotando (va después de Afíliate: primero lo que busca quien llega) */}
      <section id="nosotros" ref={nosotros} className="relative scroll-mt-20 overflow-hidden bg-marca-50 pb-20 noche:bg-marca-900">
        <div aria-hidden className="pointer-events-none absolute inset-0">
          {FLOTANTES.map(([src, lado, y, v, w]) => (
            <img key={src} src={src} alt="" loading="lazy" decoding="async" data-v={v} className="nos-flotante absolute hidden will-change-transform min-[1400px]:block"
              style={{ [lado === 'izq' ? 'left' : 'right']: 'calc((100% - 72rem) / 4 - var(--w) / 2)', top: `${y}%`, '--w': `min(${w}px, calc((100% - 72rem) / 2 - 2.5rem))` } as CSSProperties} />
          ))}
        </div>
        <SeccionNosotros quieto={quieto} />
      </section>

      {/* Presencia en Lima Norte (cintas de establecimientos) y accesos a «Nosotros», encima de Transparencia */}
      <section className="relative overflow-hidden bg-marca-50 noche:bg-marca-900">
        <FranjaEstablecimientos quieto={quieto} />
        {/* Tres accesos a la página «Nosotros»: historia, Junta Directiva y preguntas frecuentes */}
        <div className="relative mx-auto max-w-6xl px-4 pb-16">
          <nav className="ac-nos revela" aria-label="Conoce más del sindicato" onPointerMove={luzAccesos}>
            {ACCESOS.map(([grande, titulo, texto, ir, a], i) => (
              <Link key={a} to={`/nosotros#${a}`} className={`ac-item${i === 1 ? ' ac-inversa' : ''}`}>
                <span className="ac-grande" aria-hidden>{grande}</span>
                <span className="ac-titulo">{titulo}</span>
                <span className="ac-texto">{texto}</span>
                <span className="ac-ir" aria-hidden>{ir} <b>→</b></span>
              </Link>
            ))}
          </nav>
        </div>
      </section>

      {/* Documentos institucionales */}
      <SeccionDocumentos documentos={documentos.data} tarjetas={tarjetasDoc.data} d={d} />

      {/* Contacto: Visítanos (mapa), Llámanos y Escríbenos */}
      {hayContacto && <SeccionContacto />}

      {/* Cierre: SIGTRASALUD con imagen dentro de las letras */}
      <SeccionCierre />
    </main>
  )
}
