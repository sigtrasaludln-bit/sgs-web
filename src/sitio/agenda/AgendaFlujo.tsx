/**
 * Agenda al estilo «Center Flow»: el mes en el centro y sus eventos alrededor, unidos por curvas por donde viajan
 * pulsos de luz. En computadora la figura es un óvalo que usa todo el ancho (y crece al plegar la lista); en el celular
 * es un círculo con la lista debajo. Los nombres van siempre hacia afuera para no cruzar su curva.
 * Recibe solo los eventos que la sesión puede ver (el filtro lo hace la API).
 * Se usa en la página /agenda y como vista previa en el panel (Web: Agenda).
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import {
  DIAS, MESES, TIPOS, VISIBILIDAD, diasEntre, enlaceCalendario, enlaceWhatsApp, fechaDe, horaLegible, mesActual, moverMes,
  nombreArchivo, nombreMes, type EventoAgenda, type Visibilidad,
} from './datos'
import './agenda.css'

type Props = {
  mes: string
  /** Fecha de hoy en Lima según el servidor («2027-01-01»). */
  hoy: string
  eventos: EventoAgenda[]
  rol: Visibilidad
  /** Eventos para afiliados que esta sesión no ve (vista pública). */
  reservados?: number
  cargando?: boolean
  alCambiarMes: (mes: string) => void
  /** Panel: botón «Editar» en la tarjeta del evento. */
  alEditar?: (e: EventoAgenda) => void
}

const Icono = ({ svg, caja = 20 }: { svg: string; caja?: number }) => (
  <svg viewBox={`0 0 ${caja} ${caja}`} aria-hidden dangerouslySetInnerHTML={{ __html: svg }} />
)

function Insignia({ v }: { v: Visibilidad }) {
  return <span className={`ag-vis ${v}`}><Icono svg={VISIBILIDAD[v].icono} caja={12} />{VISIBILIDAD[v].nombre}</span>
}

const quieto = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Texto que se escribe letra por letra (al instante con movimiento reducido). */
function Escribe({ texto }: { texto: string }) {
  const [n, setN] = useState(() => (quieto() ? texto.length : 0))
  useEffect(() => {
    if (quieto()) return
    const id = setInterval(() => setN((i) => { if (i + 1 >= texto.length) clearInterval(id); return i + 1 }), 24)
    return () => clearInterval(id)
  }, [texto])
  return <p className={`ag-desc${n >= texto.length ? ' fin' : ''}`}>{texto.slice(0, n)}</p>
}

const VIAJE = 2200, CADA = 6600

export default function AgendaFlujo({ mes, hoy, eventos, rol, reservados = 0, cargando, alCambiarMes, alEditar }: Props) {
  const flujo = useRef<HTMLDivElement>(null)
  const hub = useRef<HTMLDivElement>(null)
  const pulsos = useRef<(SVGPathElement | null)[]>([])
  const largos = useRef<number[]>([])
  const manual = useRef<(number | null)[]>([])
  const [tam, setTam] = useState({ w: 0, h: 0 })
  const [elegido, setElegido] = useState<number | null>(null)
  const [plegado, setPlegado] = useState(false)
  const [entra, setEntra] = useState(true)
  const [barraDe, setBarraDe] = useState<number | null>(null)
  const [previos, setPrevios] = useState(eventos)
  const [encima, setEncima] = useState<number | null>(null)

  // Tamaño real de la figura (cambia al plegar la lista o al girar el celular)
  useLayoutEffect(() => {
    const el = flujo.current
    if (!el) return
    const medir = () => setTam({ w: el.clientWidth, h: el.clientHeight || el.clientWidth })
    medir()
    const ro = new ResizeObserver(medir)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Cambió el mes o los eventos: vuelve a la lista y los nodos aparecen
  if (previos !== eventos) {
    setPrevios(eventos)
    setElegido(null)
    setEntra(true)
  }
  useEffect(() => {
    manual.current = []
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setEntra(false)))
    return () => cancelAnimationFrame(id)
  }, [eventos])

  // Óvalo: más ancho cuando hay más espacio (en el celular es un círculo)
  const geo = useMemo(() => {
    const { w, h } = tam
    const VW = w && h ? (100 * w) / h : 100
    const cx = VW / 2, cy = 50, RY = 34, RX = Math.max(34, Math.min(VW * 0.36, VW / 2 - 18))
    const N = Math.max(eventos.length, 1)
    return {
      VW,
      puntos: eventos.map((_, k) => {
        const ang = -Math.PI / 2 + (k * 2 * Math.PI) / N, cos = Math.cos(ang), sin = Math.sin(ang)
        const x = cx + RX * cos, y = cy + RY * sin
        const mx = (x + cx) / 2, my = (y + cy) / 2, dx = cx - x, dy = cy - y
        const d = `M${x.toFixed(2)} ${y.toFixed(2)} Q${(mx - dy * 0.3).toFixed(2)} ${(my + dx * 0.3).toFixed(2)} ${cx.toFixed(2)} ${cy}`
        // Nombre hacia afuera (lejos del mes): así nunca cruza su curva
        const ex = x + cos * 11.5, ey = y + sin * 11.5
        const vertical = Math.abs(sin) > 0.75
        return {
          d, left: `${(x / VW) * 100}%`, top: `${y}%`,
          eti: {
            left: `${(ex / VW) * 100}%`, top: `${ey}%`,
            translate: vertical ? `-50% ${sin < 0 ? '-100%' : '0'}` : `${cos > 0 ? '0' : '-100%'} -50%`,
            textAlign: (vertical ? 'center' : cos > 0 ? 'left' : 'right') as 'center' | 'left' | 'right',
          },
        }
      }),
    }
  }, [tam, eventos])

  // Largo de cada curva para el pulso
  useLayoutEffect(() => {
    geo.puntos.forEach((_, k) => {
      const p = pulsos.current[k]
      if (!p) return
      const L = p.getTotalLength(), seg = L * 0.4
      largos.current[k] = L
      p.setAttribute('stroke-dasharray', `${seg} ${L + seg}`)
      p.setAttribute('stroke-dashoffset', String(seg))
    })
  }, [geo])

  // Pulsos que viajan hacia el mes, uno tras otro; el mes brilla cuando llegan
  useEffect(() => {
    if (quieto()) return
    let t0: number | null = null, brillo = 0, id = 0
    const cuadro = (t: number) => {
      if (t0 === null) t0 = t
      const ahora = t - t0
      pulsos.current.forEach((p, k) => {
        if (!p) return
        const L = largos.current[k] ?? 1, seg = L * 0.4, inicio = -k * 1100
        let q: number | null = null
        const m = manual.current[k]
        if (m != null) { q = (t - m) / 1000; if (q > 1) { manual.current[k] = null; brillo = 1 } }
        else { const e = (ahora - inicio) % CADA; if (ahora >= inicio && e < VIAJE) q = e / VIAJE; if (q !== null && q > 0.985) brillo = Math.max(brillo, 0.55) }
        p.setAttribute('stroke-dashoffset', String(q === null ? seg : seg - Math.min(q, 1) * (L + seg)))
      })
      brillo *= 0.94
      hub.current?.style.setProperty('--glow', brillo.toFixed(3))
      id = requestAnimationFrame(cuadro)
    }
    id = requestAnimationFrame(cuadro)
    return () => cancelAnimationFrame(id)
  }, [])

  const ev = elegido !== null ? eventos[elegido] : null
  const faltan = ev ? diasEntre(hoy, ev.fecha) : 0
  // La barra de «faltan N días» se llena al abrir el evento
  const barra = ev && barraDe === ev.id ? (faltan < 0 ? 100 : Math.max(4, Math.min(100, 100 - (faltan / 31) * 100))) : 0
  useEffect(() => {
    if (!ev) return
    const id = requestAnimationFrame(() => setBarraDe(ev.id))
    return () => cancelAnimationFrame(id)
  }, [ev])

  function abrir(k: number) {
    setPlegado(false)
    setBarraDe(null)
    setElegido(k)
    if (!quieto()) manual.current[k] = performance.now()
  }

  const [anio, m] = mes.split('-')
  const nombre = nombreMes(mes)
  const t = ev ? TIPOS[ev.tipo] : null
  const f = ev ? fechaDe(ev.fecha) : null
  const verVis = rol !== 'PUB'

  return (
    <div className={`ag${plegado ? ' plegado' : ''}`} style={t ? ({ '--c': t.color, '--c2': t.c2 } as React.CSSProperties) : undefined}>
      <div className="ag-cab">
        <div className="ag-nav">
          <button type="button" onClick={() => alCambiarMes(moverMes(mes, -1))} aria-label="Mes anterior"><svg viewBox="0 0 16 16"><path d="M10 3L5 8l5 5" /></svg></button>
          <h2 className="ag-mes" aria-live="polite">{nombre} <b>{anio}</b></h2>
          <button type="button" onClick={() => alCambiarMes(moverMes(mes, 1))} aria-label="Mes siguiente"><svg viewBox="0 0 16 16"><path d="M6 3l5 5-5 5" /></svg></button>
          {mes !== mesActual() && <button type="button" className="ag-hoy" onClick={() => alCambiarMes(mesActual())}>Este mes</button>}
        </div>
        {cargando && <span className="ag-cargando" role="status">Cargando…</span>}
      </div>

      <div className="ag-cuerpo">
        <div className="ag-escena">
          <div className={`ag-flujo${entra ? ' entra' : ''}`} ref={flujo}>
            <svg viewBox={`0 0 ${geo.VW.toFixed(2)} 100`} aria-hidden>
              {geo.puntos.map((p, k) => {
                const c = TIPOS[eventos[k].tipo].color
                return (
                  <g key={eventos[k].id} style={{ '--c': c } as React.CSSProperties}>
                    <path className={`ag-via${elegido === k || encima === k ? ' lit' : ''}`} d={p.d} />
                    <path className="ag-pulso" d={p.d} stroke={c} ref={(el) => { pulsos.current[k] = el }} />
                  </g>
                )
              })}
            </svg>
            <div className="ag-hub" ref={hub}>
              {ev && f && t ? (
                <div><div className="d">{f.getDate()}</div><div className="m">{MESES[f.getMonth()].toUpperCase()}</div><div className="n">{t.nombre}</div></div>
              ) : (
                <div><div className="d">{eventos.length}</div><div className="m">{eventos.length === 1 ? 'EVENTO' : 'EVENTOS'}</div><div className="n">{nombre} {anio}</div></div>
              )}
            </div>
            {eventos.map((e, k) => {
              const tp = TIPOS[e.tipo], p = geo.puntos[k]
              if (!p) return null
              return [
                <button key={`n${e.id}`} type="button" className={`ag-nodo${e.tipo === 'CUM' ? ' cumple' : ''}${elegido === k ? ' sel' : ''}`}
                  style={{ '--c': tp.color, left: p.left, top: p.top } as React.CSSProperties} aria-pressed={elegido === k}
                  aria-label={`${tp.nombre}: ${e.titulo}, ${fechaDe(e.fecha).getDate()} de ${MESES[Number(m) - 1]}${e.visibilidad !== 'PUB' ? ` (${VISIBILIDAD[e.visibilidad].nombre.toLowerCase()})` : ''}`}
                  onClick={() => abrir(k)} onMouseEnter={() => setEncima(k)} onMouseLeave={() => setEncima(null)}>
                  <Icono svg={tp.icono} />
                  <span className="dia">{fechaDe(e.fecha).getDate()}</span>
                  {e.visibilidad !== 'PUB' && <span className={`candado ${e.visibilidad}`} title={VISIBILIDAD[e.visibilidad].nombre}><Icono svg={VISIBILIDAD[e.visibilidad].icono} caja={12} /></span>}
                </button>,
                <span key={`e${e.id}`} className="ag-eti" style={p.eti}>{e.titulo}</span>,
              ]
            })}
          </div>
        </div>

        <aside className="ag-panel">
          <button type="button" className="ag-pestana" onClick={() => setPlegado(!plegado)} aria-expanded={!plegado}
            aria-label={plegado ? 'Mostrar la lista de eventos' : 'Ocultar la lista de eventos'}>
            <svg viewBox="0 0 14 14"><path d="M9 2L4 7l5 5" /></svg>
          </button>
          <div className="ag-tarjeta">
            <div className="ag-contenido">
              {ev && t && f ? (
                <div className="ag-det" key={ev.id}>
                  <div className="ag-tc">
                    <button type="button" className="ag-cerrar" onClick={() => setElegido(null)} aria-label="Volver a la lista">×</button>
                    {verVis && <span className="ag-tvis"><Insignia v={ev.visibilidad} /></span>}
                    <div className="ag-fecha"><small>{MESES[f.getMonth()].slice(0, 3).toUpperCase()}</small><b>{f.getDate()}</b><span>{DIAS[f.getDay()]}</span></div>
                    <div className="ag-tc-txt">
                      <span className="ag-tipo"><Icono svg={t.icono} />{t.nombre}</span>
                      <h3>{ev.titulo}</h3>
                    </div>
                  </div>
                  <div className="ag-cuerpo-t">
                    <div className="ag-datos">
                      <div className="ag-dato"><small><svg viewBox="0 0 14 14"><circle cx="7" cy="7" r="5.5" /><path className="aguja" d="M7 7V3.6" /></svg>Hora</small><b>{horaLegible(ev.hora)}</b></div>
                      <div className="ag-dato"><small><svg viewBox="0 0 14 14"><path d="M7 12.5s4.2-3.6 4.2-7a4.2 4.2 0 0 0-8.4 0c0 3.4 4.2 7 4.2 7z" /><circle cx="7" cy="5.5" r="1.4" /></svg>Lugar</small><b>{ev.lugar ?? 'Por confirmar'}</b></div>
                    </div>
                    {ev.descripcion && <Escribe key={ev.id} texto={ev.descripcion} />}
                    <div className="ag-falta">
                      <p><b>{faltan > 1 ? `Faltan ${faltan} días` : faltan === 1 ? 'Es mañana' : faltan === 0 ? '¡Es hoy!' : 'Ya se realizó'}</b><span>{DIAS[f.getDay()]} {f.getDate()} de {MESES[f.getMonth()]}</span></p>
                      <div className="ag-barra"><i style={{ width: `${barra}%` }} /></div>
                    </div>
                    <div className="ag-acciones">
                      {alEditar ? (
                        <button type="button" className="a-cal" onClick={() => alEditar(ev)}>Editar evento</button>
                      ) : faltan >= 0 && (
                        <a className="a-cal" href={enlaceCalendario(ev)} download={nombreArchivo(ev)}>
                          <svg viewBox="0 0 16 16"><rect x="2" y="3" width="12" height="11" rx="2" /><path d="M2 7h12M5.5 1.5v3M10.5 1.5v3M8 9v3M6.5 10.5h3" /></svg>A mi calendario
                        </a>
                      )}
                      {ev.visibilidad === 'PUB' && (
                        <a className="a-wa" href={enlaceWhatsApp(ev)} target="_blank" rel="noopener noreferrer">
                          <svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.2 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .2-3.3-.7-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.8 2c.1.2.1.4 0 .5l-.4.6-.4.4c-.1.2-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.7-.1l.9-1.1c.2-.3.4-.2.7-.1l1.9.9c.3.1.5.2.5.3.1.2.1.7-.1 1.2z" /></svg>Compartir
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="ag-lista">
                  {eventos.length ? (
                    <>
                      <p>En {MESES[Number(m) - 1]} hay <b>{eventos.length} {eventos.length === 1 ? 'evento' : 'eventos'}</b>. Toca un ícono o un evento de la lista.</p>
                      <ul>
                        {eventos.map((e, k) => (
                          <li key={e.id} style={{ '--c': TIPOS[e.tipo].color } as React.CSSProperties}>
                            <button type="button" onClick={() => abrir(k)}>
                              <i />{e.titulo}{verVis && e.visibilidad !== 'PUB' && <Insignia v={e.visibilidad} />}
                              <span>{fechaDe(e.fecha).getDate()} {MESES[Number(m) - 1].slice(0, 3)}</span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <>
                      <p>{cargando ? 'Cargando…' : `Sin eventos en ${MESES[Number(m) - 1]} ${anio}.`}</p>
                      {!cargando && <p className="ag-sin">La Junta Directiva todavía no ha publicado actividades para este mes.</p>}
                    </>
                  )}
                  {rol === 'PUB' && reservados > 0 && (
                    <p className="ag-bloq">
                      <svg viewBox="0 0 16 16"><rect x="3" y="7" width="10" height="7" rx="1.5" /><path d="M5 7V5a3 3 0 0 1 6 0v2" /></svg>
                      <span><b>+{reservados}</b> {reservados === 1 ? 'evento' : 'eventos'} para afiliados. <Link to="/mi-cuenta/ingresar">Ingresa a Mi cuenta</Link> para {reservados === 1 ? 'verlo' : 'verlos'}.</span>
                    </p>
                  )}
                </div>
              )}
            </div>
            <div className="ag-resumen">
              <button type="button" onClick={() => setPlegado(false)}><b>{eventos.length}</b> {eventos.length === 1 ? 'evento' : 'eventos'} · ver lista</button>
            </div>
          </div>
        </aside>
      </div>

      <div className="ag-pista">
        {Object.values(TIPOS).map((tp) => <span key={tp.nombre} style={{ '--c': tp.color } as React.CSSProperties}><Icono svg={tp.icono} />{tp.nombre}</span>)}
      </div>
    </div>
  )
}
