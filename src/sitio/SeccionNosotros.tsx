/*
 * «Quiénes somos»: presentación del sindicato.
 * 1. Quiénes somos y a quiénes representamos (con la tarjeta del Presente Navideño al lado).
 * 2. Cifras que cuentan solas al aparecer: afiliados activos y establecimientos salen en vivo del sistema.
 * 3. Lo que nos mueve (valores) y nuestra historia (línea de tiempo que se dibuja al bajar).
 * La franja de establecimientos (FranjaEstablecimientos) se exporta aparte: en la portada va encima de Documentos.
 * Los textos se editan en contenido.ts (quienesSomos, registro y nosotros).
 */
import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { SITIO } from './contenido'
import { CONVENIOS } from './convenios/datos'
import { estadisticasPublicas, establecimientosPublicos } from './publico'
import { ESTABLECIMIENTOS_RESPALDO } from './requisitos/datos'
import TarjetaPresente from './TarjetaPresente'
import CintaEstablecimientos from './CintaEstablecimientos'

const d = (n: number) => ({ '--d': n }) as CSSProperties
const N = SITIO.nosotros

// ---------- Nombres de establecimientos: «C.S SAN JUAN DE AMANCAES» → «C.S San Juan de Amancaes» ----------
const MINUSCULAS = new Set(['de', 'del', 'la', 'las', 'los', 'y', 'el'])
const ROMANOS = /^(I|II|III|IV|V|VI)$/
function nombreBonito(n: string) {
  const [, prefijo = '', resto = n] = n.match(/^((?:[A-Z]\.)+[A-Z]?\.?|SMA MFR)\s+(.*)$/) ?? []
  const palabras = resto.toLowerCase().split(/\s+/).map((p, i) => {
    if (ROMANOS.test(p.toUpperCase())) return p.toUpperCase()
    if (i > 0 && MINUSCULAS.has(p)) return p
    return p.replace(/^(\p{L})/u, (c) => c.toUpperCase())
  })
  const lindo = palabras.join(' ').replace(/(\d)era\b/i, '$1.ª')
  return prefijo ? `${prefijo.replace(/\.$/, '')} ${lindo}` : lindo
}

/** Tipo de establecimiento según su prefijo, para el resumen. */
function tipoDe(n: string) {
  if (/^C\.S\.M\.C/.test(n)) return 'de salud mental comunitaria'
  if (/^C\.S\.M\.I/.test(n)) return 'materno infantiles'
  if (/^C\.S/.test(n)) return 'centros de salud'
  if (/^P\.S/.test(n)) return 'puestos de salud'
  return 'otras sedes'
}

// ---------- Cifra con odómetro: al aparecer, cada dígito rueda hasta su valor (uno tras otro) ----------
function Odometro({ valor, activo, quieto }: { valor: number; activo: boolean; quieto: boolean }) {
  const digitos = String(valor).split('')
  return (
    <span className="nos-od" aria-hidden>
      {digitos.map((c, i) => (
        <span key={`${digitos.length}-${i}`} className={`nos-od-col${quieto ? ' quieta' : ''}`}
          style={{ '--i': i, transform: `translateY(${activo || quieto ? -(10 + Number(c)) : 0}em)` } as CSSProperties}>
          {Array.from({ length: 20 }, (_, k) => <i key={k}>{k % 10}</i>)}
        </span>
      ))}
    </span>
  )
}

function Cifra({ valor, etiqueta, nota, activo, quieto, n }: {
  valor: number; etiqueta: string; nota?: string; activo: boolean; quieto: boolean; n: number
}) {
  return (
    <div className="nos-cifra revela" style={d(n)}>
      {/* Luz dorada que recorre el borde al pasar el mouse */}
      <span className="nos-cifra-luz" aria-hidden />
      <p className="nos-cifra-num"><span className="sr-only">{valor}</span><Odometro valor={valor} activo={activo} quieto={quieto} /></p>
      <p className="nos-cifra-etq">{etiqueta}</p>
      {nota && <p className="nos-cifra-nota">{nota}</p>}
    </div>
  )
}

// ---------- Iconos de los valores ----------
const ICONOS: Record<string, ReactNode> = {
  unidad: <path d="M7 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm10 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM2 20c0-3 2.2-5 5-5s5 2 5 5m0 0c0-3 2.2-5 5-5s5 2 5 5" />,
  dignidad: <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Zm-3.5 9 2.5 2.5 4.5-5" />,
  acuerdos: <path d="M8 3h8l4 4v14H4V3h4Zm0 0v4h8M8 13l2.5 2.5L16 10" />,
  familia: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
}

export default function SeccionNosotros({ quieto }: { quieto: boolean }) {
  const estadisticas = useQuery({ queryKey: ['publico-estadisticas'], queryFn: estadisticasPublicas, retry: false })
  const catalogo = useQuery({ queryKey: ['publico-establecimientos'], queryFn: establecimientosPublicos, retry: false, staleTime: 3_600_000 })
  const establecimientos = catalogo.data?.length ? catalogo.data : ESTABLECIMIENTOS_RESPALDO
  const afiliados = estadisticas.data?.afiliadosActivos ?? 0
  const anioFundacion = Number(N.fundacion.slice(0, 4))
  const aliados = CONVENIOS.filter((c) => c.title !== 'SIGTRASALUD').length

  // Las cifras cuentan cuando su fila entra en pantalla
  const filaCifras = useRef<HTMLDivElement>(null)
  const [cifrasVisibles, setCifrasVisibles] = useState(false)
  useEffect(() => {
    const el = filaCifras.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setCifrasVisibles(true); io.disconnect() } }, { threshold: 0.4 })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  return (
    <>
      <div className="relative mx-auto max-w-6xl px-4 pt-20">
        {/* 1. Quiénes somos */}
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <p className="revela text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Nosotros</p>
            <h2 className="revela titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8] md:text-4xl" style={d(1)}>Quiénes somos</h2>
            {SITIO.quienesSomos[0] && (
              <p className="revela mt-6 text-lg font-medium leading-relaxed text-marca-900 noche:text-[#E6EEF8] md:text-xl" style={d(2)}>{SITIO.quienesSomos[0]}</p>
            )}
            {SITIO.quienesSomos.slice(1).map((p, n) => (
              <p key={p} className="revela mt-4 leading-relaxed text-slate-700 noche:text-[#C9D6EA]" style={d(n + 3)}>{p}</p>
            ))}
            <div className="revela mt-6" style={d(4)}>
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 noche:text-[#A9BCD6]">Representamos a</p>
              <ul className="mt-2 flex flex-wrap gap-2">
                {['Nombrados · D.L. 276', 'CAS · D.L. 1057'].map((t) => <li key={t} className="nos-chip">{t}</li>)}
              </ul>
            </div>
            {SITIO.registro && (
              <p className="revela mt-6 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500 noche:text-[#A9BCD6]" style={d(5)}>
                <span>{SITIO.registro}</span>
                <a href="#documentos" className="font-semibold text-marca-700 hover:underline noche:text-[#7DB8F2]">
                  Ver documentos <span className="flecha-mov" aria-hidden>→</span>
                </a>
              </p>
            )}
          </div>
          <div className="revela self-center" style={d(2)}>
            <TarjetaPresente quieto={quieto} />
          </div>
        </div>

        {/* 2. Cifras */}
        <div ref={filaCifras} className="nos-cifras mt-16">
          {afiliados > 0 && <Cifra n={0} valor={afiliados} etiqueta="afiliados activos" nota="Dato en vivo del sistema" activo={cifrasVisibles} quieto={quieto} />}
          <Cifra n={1} valor={establecimientos.length} etiqueta="establecimientos y sedes" nota="de la DIRIS Lima Norte" activo={cifrasVisibles} quieto={quieto} />
          <Cifra n={2} valor={aliados} etiqueta="confederaciones y convenios" nota="FENTRASSALUD, CTE Perú, CTP y aliados" activo={cifrasVisibles} quieto={quieto} />
          <Cifra n={3} valor={anioFundacion} etiqueta="año de fundación" nota="23 de febrero" activo={cifrasVisibles} quieto={quieto} />
        </div>

        {/* 3. Lo que nos mueve + Nuestra historia */}
        <div className="mt-20 grid gap-14 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <h3 className="revela text-2xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]">Lo que nos mueve</h3>
            <ul className="mt-6 grid gap-4 sm:grid-cols-2">
              {N.valores.map((v, n) => (
                <li key={v.titulo} className="nos-valor revela" style={d(n + 1)}>
                  <span className="nos-valor-icono" aria-hidden>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{ICONOS[v.icono]}</svg>
                  </span>
                  <h4 className="mt-4 text-lg font-bold text-marca-900 noche:text-[#E6EEF8]">{v.titulo}</h4>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-slate-600 noche:text-[#A9BCD6]">{v.texto}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="revela text-2xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]">Nuestra historia</h3>
            <ol className="nos-linea revela mt-6">
              {N.historia.map((h, n) => (
                <li key={h.titulo} className="nos-hito revela" style={d(n + 1)}>
                  <span className="nos-hito-punto" aria-hidden />
                  <p className="text-xs font-bold uppercase tracking-wider text-oro-500 noche:text-oro-300">{h.fecha}</p>
                  <h4 className="mt-0.5 font-bold text-marca-900 noche:text-[#E6EEF8]">{h.titulo}</h4>
                  <p className="mt-1 text-[15px] leading-relaxed text-slate-600 noche:text-[#A9BCD6]">{h.texto}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </div>
    </>
  )
}

/**
 * Franja «Presentes en N establecimientos y sedes de Lima Norte»: resumen por tipo y dos cintas (azul y dorada)
 * con todos los establecimientos del catálogo. En la portada va encima de «Transparencia · Documentos institucionales».
 */
export function FranjaEstablecimientos({ quieto }: { quieto: boolean }) {
  const catalogo = useQuery({ queryKey: ['publico-establecimientos'], queryFn: establecimientosPublicos, retry: false, staleTime: 3_600_000 })
  const establecimientos = catalogo.data?.length ? catalogo.data : ESTABLECIMIENTOS_RESPALDO
  // Resumen por tipo: «16 centros de salud · 8 materno infantiles…»
  const porTipo = new Map<string, number>()
  establecimientos.forEach((e) => porTipo.set(tipoDe(e), (porTipo.get(tipoDe(e)) ?? 0) + 1))
  const resumen = ['centros de salud', 'materno infantiles', 'de salud mental comunitaria', 'puestos de salud', 'otras sedes']
    .filter((t) => porTipo.get(t)).map((t) => `${porTipo.get(t)} ${t}`)
  const nombres = establecimientos.map(nombreBonito)
  return (
    <div className="relative pb-12 pt-16">
      <div className="mx-auto max-w-6xl px-4 text-center">
        <p className="revela text-xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8] md:text-2xl">
          Presentes en {establecimientos.length} establecimientos y sedes de Lima Norte
        </p>
        {resumen.length > 1 && <p className="revela mt-1 text-sm text-slate-500 noche:text-[#A9BCD6]" style={d(1)}>{resumen.join(' · ')}</p>}
      </div>
      {/* Dos filas (azul y dorada) con todos los establecimientos; se actualizan con el catálogo */}
      <div className="revela mt-6" style={d(2)}>
        <CintaEstablecimientos nombres={nombres} enLinea quieto={quieto} />
      </div>
    </div>
  )
}
