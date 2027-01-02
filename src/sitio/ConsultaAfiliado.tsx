import { useEffect, useRef, useState, type CSSProperties, type FormEvent, type InputHTMLAttributes, type ReactNode } from 'react'
import { Link } from 'react-router'
import { Aviso } from '../components/ui'
import BotonBrillo from './BotonBrillo'
import { ApiError, mensajeDeError } from '../lib/api'
import { enSoles, MESES, MESES_LARGOS } from '../lib/formato'
import { SITIO } from './contenido'
import Envoltura from './Envoltura'
import { anioCampania, avisoDeCampania, diaYMes, fechasDe, rangoEntrega, sinCampania } from './presente'
import { consultarAfiliado, fechaLarga, type ConsultaResponse, type MesConsulta } from './publico'
import './consulta.css'

/**
 * Consulta del afiliado, sin cuenta: se identifica con su documento, el mes y año en que se afilió
 * y los últimos 4 dígitos de su celular. No se guarda nada en el navegador.
 */

const ESTILO_MES: Record<MesConsulta['situacion'], { clase: string; texto: string; icono: string }> = {
  CUMPLIDO: { clase: 'bg-emerald-50 noche:bg-emerald-400/10 text-emerald-700 noche:text-emerald-300 ring-emerald-600/25', texto: 'Cumplido', icono: '✓' },
  PENDIENTE: { clase: 'bg-amber-50 noche:bg-amber-400/10 text-amber-700 noche:text-amber-300 ring-amber-500/40', texto: 'Pendiente', icono: '!' },
  SIN_REGISTRO: { clase: 'bg-red-50 noche:bg-red-400/10 text-red-700 noche:text-red-300 ring-red-500/30', texto: 'Sin registro', icono: '—' },
  EXONERADO: { clase: 'bg-slate-100 noche:bg-white/5 text-slate-500 noche:text-[#A9BCD6] ring-slate-400/30', texto: 'Exonerado', icono: '○' },
}

const LEYENDA: Record<MesConsulta['situacion'], [string, string]> = {
  CUMPLIDO: ['bg-emerald-300', 'Cumplido'],
  PENDIENTE: ['bg-amber-300', `Pendiente S/ ${SITIO.presente.regularizacionMes.toFixed(2)}`],
  SIN_REGISTRO: ['bg-red-300', 'Sin registro'],
  EXONERADO: ['bg-slate-300', 'Exonerado'],
}

const COLORES_CONFETI = ['#F7D154', '#E6A817', '#1D7AD6', '#FFFFFF', '#FBE08A']

/** «16 de diciembre de 2026 · 10:32 a. m.» (la hora solo si el registro la trae). */
function fechaEntrega(iso: string): string {
  if (iso.length <= 10) return fechaLarga(iso)
  const hora = new Date(iso).toLocaleTimeString('es-PE', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Lima' })
  return `${fechaLarga(iso)} · ${hora}`
}

/** Destellos dorados que caen una sola vez al mostrar la entrega. */
function Confeti() {
  const [piezas] = useState(() => Array.from({ length: 46 }, (_, i) => ({
    izq: Math.random() * 100, retraso: Math.random() * 0.5, x: Math.random() * 80 - 40,
    y: 280 + Math.random() * 260, giro: Math.random() * 720 - 360, redondo: i % 3 === 0,
    color: COLORES_CONFETI[i % COLORES_CONFETI.length],
  })))
  return (
    <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden>
      {piezas.map((p, i) => (
        <i key={i} className="confeti-pieza" style={{
          left: `${p.izq}%`, background: p.color, animationDelay: `${p.retraso}s`,
          width: 6, height: p.redondo ? 6 : 10, borderRadius: p.redondo ? '50%' : 2,
          '--x': `${p.x}px`, '--y': `${p.y}px`, '--r': `${p.giro}deg`,
        } as CSSProperties} />
      ))}
    </div>
  )
}

/**
 * Situación del Presente Navideño (también la usa el portal del afiliado).
 * Sin `salir` no muestra el botón de salida; con `enPortal` el saludo pasa a ser el título «Presente Navideño».
 */
export function Resultado({ r, salir, enPortal = false }: { r: ConsultaResponse; salir?: () => void; enPortal?: boolean }) {
  const debidos = r.meses.filter((m) => m.situacion === 'PENDIENTE' || m.situacion === 'SIN_REGISTRO')
  const alDia = r.meses.length - debidos.length
  const nombresDebidos = debidos.map((m) => MESES_LARGOS[m.mes - 1].toLowerCase())
  const listaDebidos = nombresDebidos.length > 1
    ? `${nombresDebidos.slice(0, -1).join(', ')} y ${nombresDebidos.at(-1)}`
    : nombresDebidos[0] ?? ''
  const wa = SITIO.contacto.whatsapp
  // Las fechas solo valen para su año: si aún no se publican, no se muestran las del anterior
  const entrega = fechasDe(r.anio)
  const recibido = r.estado === 'ACREDITA' && r.entregado
  const [verMeses, setVerMeses] = useState(r.estado === 'DEBE')
  const [celebrar] = useState(() => recibido && !window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  // Los mensajes de WhatsApp no llevan el documento ni otros datos personales.
  const waPago = `Hola, quiero regularizar ${enSoles(r.deuda)} de mi Presente Navideño ${r.anio}. ¿Cómo y dónde pago?`
  const waReporte = `Hola, en la consulta figura que recibí el Presente Navideño ${r.anio} en ${r.establecimiento}, pero yo no lo recogí.`
  const situaciones = (Object.keys(LEYENDA) as MesConsulta['situacion'][]).filter((x) => r.meses.some((m) => m.situacion === x))
  const desde = MESES_LARGOS[r.mesInicio - 1].toLowerCase()
  const hasta = MESES_LARGOS[r.mesFin - 1].toLowerCase()

  const aviso = {
    ACREDITA: {
      clase: 'bg-emerald-50 noche:bg-emerald-400/10 ring-emerald-600/20 text-emerald-900 noche:text-emerald-200',
      icono: '🎁',
      titulo: `Te corresponde el Presente Navideño ${r.anio}`,
      texto: `Tus aportes de ${desde} a ${hasta} están completos.`,
    },
    DEBE: {
      clase: 'bg-amber-50 noche:bg-amber-400/10 ring-amber-600/30 text-amber-900 noche:text-amber-200',
      icono: '⏳',
      titulo: `Te falta regularizar ${enSoles(r.deuda)}`,
      texto: `${debidos.length === 1 ? 'Tienes 1 mes pendiente' : `Tienes ${debidos.length} meses pendientes`}. Regulariza ${entrega ? `hasta el ${diaYMes(entrega.limiteRegularizacion)}` : 'antes de la entrega de diciembre'} para recibir tu presente. Los casos especiales los evalúa la Secretaría General.`,
    },
    NO_RECIBE: {
      clase: 'bg-slate-50 noche:bg-white/5 ring-slate-300 noche:ring-white/20 text-slate-800 noche:text-[#E6EEF8]',
      icono: 'ℹ️',
      titulo: `No te corresponde el Presente Navideño ${r.anio}`,
      texto: `${r.motivoNoRecibe ?? 'Figuras como desafiliado.'} Si crees que es un error, comunícate con la Junta Directiva.`,
    },
  }[r.estado]

  const casillas = (
    <ul className="grid grid-cols-6 gap-1.5 lg:grid-cols-11">
      {r.meses.map((m, i) => {
        const e = ESTILO_MES[m.situacion]
        return (
          <li key={m.mes} title={`${MESES_LARGOS[m.mes - 1]}: ${e.texto}${m.monto > 0 ? ` · ${enSoles(m.monto)}` : ''}`}
            className={`mes-consulta rounded-lg py-2 text-center ring-1 ${e.clase}`} style={{ animationDelay: `${i * 45}ms` }}>
            <span className="block text-base font-bold leading-tight" aria-hidden>{e.icono}</span>
            <span className="text-[11px] font-bold">{MESES[m.mes - 1]}</span>
            <span className="sr-only">: {e.texto}</span>
          </li>
        )
      })}
    </ul>
  )

  return (
    <div className="relative space-y-6">
      {celebrar && <Confeti />}
      <div>
        <p className="text-2xl font-bold text-marca-900 noche:text-[#E6EEF8]">{enPortal ? `Presente Navideño ${r.anio}` : recibido ? `¡Felices fiestas, ${r.nombre}! 🎄` : `Hola, ${r.nombre}`}</p>
        <p className="text-sm text-slate-500 noche:text-[#A9BCD6]">{r.establecimiento}</p>
      </div>

      {recibido ? (
        <div className="tarjeta-presente relative overflow-hidden rounded-2xl p-5 text-[#E6EEF8]">
          <div className="flex items-center gap-4">
            <span className="grid size-14 flex-none place-items-center rounded-2xl border border-oro-300/40 bg-oro-300/15 text-3xl" aria-hidden>🎁</span>
            <div>
              <p className="text-lg font-bold text-white">Ya recibiste tu Presente Navideño {r.anio}</p>
              <p className="text-sm text-marca-100">Gracias por mantener tus aportes al día.</p>
            </div>
          </div>
          {r.entregadoEn && (
            <p className="mt-4 rounded-xl bg-white/[.07] px-3 py-2 text-sm">
              <span className="block text-[10px] uppercase tracking-wider text-[#A9BCD6]">Fecha de entrega</span>
              <b className="text-white">{fechaEntrega(r.entregadoEn)}</b>
            </p>
          )}
        </div>
      ) : (
        <div className={`flex items-start gap-4 rounded-2xl p-5 ring-1 ${aviso.clase}`}>
          <span className="grid size-12 flex-none place-items-center rounded-xl bg-white/70 text-2xl noche:bg-white/10" aria-hidden>{aviso.icono}</span>
          <div>
            <p className="text-lg font-semibold">{aviso.titulo}</p>
            <p className="mt-1 text-sm">{aviso.texto}</p>
          </div>
        </div>
      )}

      {r.estado !== 'NO_RECIBE' && (
        <div>
          {r.estado === 'ACREDITA' ? (
            <div className="flex items-center gap-4">
              <div className="anillo-meses grid size-[72px] flex-none place-items-center rounded-full"
                style={{ '--p': Math.round((alDia / Math.max(r.meses.length, 1)) * 100) } as CSSProperties}>
                <span className="grid size-14 place-items-center rounded-full bg-white text-[15px] font-extrabold text-marca-900 noche:bg-[#0A2560] noche:text-[#E6EEF8]">
                  {alDia}/{r.meses.length}
                </span>
              </div>
              <div>
                <p className="font-bold text-marca-900 noche:text-[#E6EEF8]">{alDia} de {r.meses.length} meses al día</p>
                <p className="text-sm text-slate-500 noche:text-[#A9BCD6]">Aportes de {desde} a {hasta} {r.anio}</p>
                <button type="button" onClick={() => setVerMeses((v) => !v)} aria-expanded={verMeses}
                  className="brl-boton brl-claro brl-chico">
                  {verMeses ? 'Ocultar detalle ▴' : 'Ver detalle ▾'}
                </button>
              </div>
            </div>
          ) : (
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Tus aportes {r.anio}</p>
          )}
          {verMeses && (
            <div className={r.estado === 'ACREDITA' ? 'pt-4' : ''}>
              {casillas}
              <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-500 noche:text-[#A9BCD6]">
                {situaciones.map((x) => <span key={x}><i className={`mr-1 inline-block size-2.5 rounded-sm align-[-1px] ${LEYENDA[x][0]}`} />{LEYENDA[x][1]}</span>)}
              </p>
            </div>
          )}
        </div>
      )}

      {r.estado === 'DEBE' && (
        <div className="rounded-2xl bg-gradient-to-b from-amber-50 to-white p-5 ring-1 ring-amber-400/50 noche:from-amber-400/10 noche:to-transparent">
          <p className="font-semibold text-marca-900 noche:text-[#E6EEF8]">Cómo regularizar</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-slate-700 noche:text-[#E6EEF8]">
            <li>Acércate a tu <strong>delegado</strong> o a la Secretaría de Economía.</li>
            <li>Paga <strong>S/ {SITIO.presente.regularizacionMes.toFixed(2)} por cada mes pendiente</strong>{listaDebidos && ` (${listaDebidos})`}.</li>
            <li>Pide tu constancia. Tu consulta se actualizará cuando se registre el pago.</li>
          </ol>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-amber-400/60 pt-4">
            <p className="text-sm text-slate-600 noche:text-[#A9BCD6]">
              Total a regularizar<br />
              <strong className="text-2xl text-amber-700 noche:text-amber-300">{enSoles(r.deuda)}</strong>
              {entrega && <span className="text-xs"> · plazo: {diaYMes(entrega.limiteRegularizacion)}</span>}
            </p>
            {wa && (
              <a href={`https://wa.me/${wa}?text=${encodeURIComponent(waPago)}`} target="_blank" rel="noopener noreferrer"
                className="boton-wa inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold"><svg className="size-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.6-1.3a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" /></svg>Escribir por WhatsApp</a>
            )}
          </div>
        </div>
      )}

      {r.estado !== 'NO_RECIBE' && !r.entregado && (
        <div className="flex gap-3 rounded-xl bg-marca-50 p-4 text-sm text-slate-700 noche:bg-white/5 noche:text-[#E6EEF8]">
          <span aria-hidden>📍</span>
          <p>Recoges en <strong>{r.establecimiento}</strong>, {entrega ? `del ${rangoEntrega()}` : `en diciembre de ${r.anio} (anunciaremos las fechas)`}. Lleva tu DNI o CE; si recoge otra persona, una carta simple firmada.</p>
        </div>
      )}

      {recibido && (
        <>
          <div className="rounded-2xl bg-marca-50 p-4 ring-1 ring-marca-100 noche:bg-white/5 noche:ring-white/10">
            <p className="font-bold text-marca-900 noche:text-[#E6EEF8]">Tu Presente Navideño {r.anio + 1} ya empezó a contar</p>
            <p className="mt-1 text-sm text-slate-600 noche:text-[#A9BCD6]">
              Con tu cuota de S/ {SITIO.presente.cuotaMensual} al mes, de enero a noviembre, aseguras el siguiente.
            </p>
            <div className="mt-3 grid grid-cols-11 gap-[3px]" aria-hidden>
              {MESES.slice(0, 11).map((m) => <i key={m} className="h-2 rounded bg-marca-100 noche:bg-white/15" />)}
            </div>
            <p className="mt-1 flex justify-between text-[11px] text-slate-500 noche:text-[#A9BCD6]"><span>Ene</span><span>Nov</span></p>
          </div>
          <details className="group rounded-xl bg-red-50/60 text-sm ring-1 ring-red-200 noche:bg-red-400/10 noche:ring-red-400/30">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 font-bold text-red-700 noche:text-red-300 [&::-webkit-details-marker]:hidden">
              ¿No lo recibiste tú?
              <span className="font-normal group-open:hidden" aria-hidden>＋</span>
              <span className="hidden font-normal group-open:inline" aria-hidden>－</span>
            </summary>
            <div className="px-4 pb-4 text-slate-700 noche:text-[#E6EEF8]">
              <p>Si tú no recogiste este presente, avísanos de inmediato para revisarlo{wa ? '.' : ': comunícate con tu delegado o con la Junta Directiva.'} No hace falta que envíes tu DNI.</p>
              {wa && (
                <a href={`https://wa.me/${wa}?text=${encodeURIComponent(waReporte)}`} target="_blank" rel="noopener noreferrer"
                  className="boton-wa mt-3 inline-flex items-center gap-2 rounded-xl px-4 py-2.5 font-bold"><svg className="size-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.6-1.3a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" /></svg>Reportar por WhatsApp</a>
              )}
            </div>
          </details>
        </>
      )}

      <p className="text-xs text-slate-500 noche:text-[#A9BCD6]">
        Solo te mostramos tu nombre y tu situación de aportes. Tus datos están protegidos conforme a la Ley N.° 29733.
      </p>
      {salir && <BotonBrillo tono="claro" chico onClick={salir}>Salir de la consulta</BotonBrillo>}
    </div>
  )
}

/** Campo grande con ícono; se marca con ✓ cuando el dato está completo. */
function CampoGrande({ etiqueta, icono, ayuda, error, listo, prefijo, ...resto }: InputHTMLAttributes<HTMLInputElement> & {
  etiqueta: string; icono: ReactNode; ayuda: string; error?: string; listo: boolean; prefijo?: ReactNode
}) {
  const id = resto.name
  return (
    <div>
      <label htmlFor={id} className="cp-etiqueta">{etiqueta}</label>
      <div className={`cp-campo ${error ? 'cp-mal' : ''}`}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{icono}</svg>
        {prefijo}
        <input id={id} {...resto} aria-invalid={error ? true : undefined} aria-describedby={`nota-${id}`} />
        {listo && <span className="cp-listo" aria-hidden>✓</span>}
      </div>
      <p id={`nota-${id}`} className={error ? 'cp-error' : 'cp-ayuda'}>{error ?? ayuda}</p>
    </div>
  )
}

const REGIMENES = [
  { valor: 'DL 276', nombre: 'Nombrado', ley: 'D.L. 276', clase: 'cp-nombrado' },
  { valor: 'DL 1057', nombre: 'CAS', ley: 'D.L. 1057', clase: 'cp-cas' },
] as const

export default function ConsultaAfiliado() {
  const [anio] = useState(() => anioCampania(Date.now()))
  const [documento, setDocumento] = useState('')
  const [regimen, setRegimen] = useState<'' | 'DL 276' | 'DL 1057'>('')
  const [celular4, setCelular4] = useState('')
  const [error, setError] = useState<{ texto: string; tipo: 'error' | 'info' } | null>(null)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [enviando, setEnviando] = useState(false)
  const [resultado, setResultado] = useState<ConsultaResponse | null>(null)
  const tarjeta = useRef<HTMLDivElement>(null)

  // En el celular la tarjeta queda más abajo: al mostrar el resultado o un error, la trae a la vista.
  useEffect(() => {
    if (resultado || error) tarjeta.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [resultado, error])

  function limpiar() {
    setDocumento(''); setRegimen(''); setCelular4('')
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    const doc = documento.replace(/\D/g, '')
    const faltan: Record<string, string> = {}
    if (doc.length < 8 || doc.length > 12) faltan.documento = 'Escribe tu DNI (8 dígitos) o Carnet de Extranjería.'
    if (!regimen) faltan.regimen = 'Elige si eres nombrado o CAS.'
    if (!/^\d{4}$/.test(celular4)) faltan.celular4 = 'Escribe 4 dígitos.'
    setErrores(faltan)
    if (Object.keys(faltan).length) return
    setEnviando(true)
    try {
      if (!regimen) return
      const r = await consultarAfiliado({ documento: doc, regimen, celular4 })
      limpiar()
      setResultado(r)
    } catch (err) {
      const mensaje = mensajeDeError(err)
      setError({
        texto: err instanceof ApiError && err.status === 0 ? 'No pudimos conectarnos. Intenta en unos minutos.' : avisoDeCampania(mensaje),
        tipo: sinCampania(mensaje) ? 'info' : 'error',
      })
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="cp">
      <div className="cp-tarjeta">
        <header className="cp-lado tp-viva">
          <Envoltura anio={resultado?.anio ?? anio} />
          <div className="cp-intro">
            <p className="cp-ceja">Para afiliados</p>
            <h1>Consulta tu Presente Navideño</h1>
            <p>Con tres datos sabrás si te corresponde y si tienes algún mes por regularizar. Sin cuenta ni contraseña.</p>
          </div>
        </header>

        <div ref={tarjeta} className="cp-cuerpo">
          {resultado ? (
            <Resultado r={resultado} salir={() => setResultado(null)} />
          ) : (
            <form onSubmit={enviar} noValidate>
              {error && <Aviso tipo={error.tipo}>{error.texto}</Aviso>}
              <CampoGrande etiqueta="DNI o Carnet de Extranjería" name="documento" inputMode="numeric" autoComplete="off" maxLength={12}
                value={documento} onChange={(e) => setDocumento(e.target.value.replace(/\D/g, ''))}
                listo={documento.length >= 8} error={errores.documento} ayuda="Solo números, sin espacios ni guiones."
                icono={<><rect x="3" y="5" width="18" height="14" rx="2.5" /><circle cx="8.5" cy="11" r="2" /><path d="M14 10h4M14 14h4M5.5 16c.5-1.5 1.5-2 3-2s2.5.5 3 2" /></>} />

              <fieldset>
                <legend className="cp-etiqueta">¿Eres nombrado o CAS?</legend>
                <div className="cp-regimenes" role="radiogroup" aria-describedby="nota-regimen">
                  {REGIMENES.map((x) => (
                    <label key={x.valor} className={x.clase}>
                      <input type="radio" name="regimen" value={x.valor} checked={regimen === x.valor} className="sr-only"
                        onChange={() => { setRegimen(x.valor); setErrores((e) => ({ ...e, regimen: '' })) }} />
                      <span><b>{x.nombre}</b>{x.ley}</span>
                      <i aria-hidden>✓</i>
                    </label>
                  ))}
                </div>
                <p id="nota-regimen" className={errores.regimen ? 'cp-error' : 'cp-ayuda'}>{errores.regimen || 'Lo dice tu boleta de pago. También puedes preguntarle a tu delegado.'}</p>
              </fieldset>

              <CampoGrande etiqueta="Últimos 4 dígitos de tu celular" name="celular4" inputMode="numeric" autoComplete="off" maxLength={4}
                value={celular4} onChange={(e) => setCelular4(e.target.value.replace(/\D/g, ''))}
                listo={celular4.length === 4} error={errores.celular4} ayuda="El que registraste en el sindicato. Si lo cambiaste, pide a tu delegado que lo actualice."
                prefijo={<span className="cp-oculto" aria-hidden>•••••</span>}
                icono={<><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><path d="M11 18.500h2" /></>} />

              <BotonBrillo type="submit" tono="solido" cargando={enviando} className="cp-boton">Consultar</BotonBrillo>
              <p className="cp-seguro">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><rect x="5" y="10.5" width="14" height="10" rx="2.5" /><path d="M8 10.500V7.500a4 4 0 0 1 8 0v3" /></svg>
                No guardamos tus datos en este equipo. Tras varios intentos fallidos, la consulta se bloquea unos minutos.
              </p>
            </form>
          )}
        </div>

        {SITIO.contacto.whatsapp && (
          <aside className="cp-wa">
            <p><b>¿Necesitas ayuda?</b> Escríbele a la Secretaría General.</p>
            <a href={`https://wa.me/${SITIO.contacto.whatsapp}?text=${encodeURIComponent('Hola, necesito ayuda con la consulta de mi Presente Navideño.')}`} target="_blank" rel="noopener noreferrer">
              Abrir WhatsApp <span aria-hidden>↗</span>
            </a>
          </aside>
        )}
      </div>
      <Link to="/" className="cp-volver"><span className="flecha-mov atras" aria-hidden>←</span> Volver al inicio</Link>
    </main>
  )
}
