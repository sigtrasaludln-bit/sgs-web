/*
 * Ficha de afiliación en línea (/afiliacion/ficha). Se llena en pantalla y se imprime o guarda en PDF con el mismo
 * formato A4 de la hoja en papel; también sirve para imprimirla en blanco. Por defecto los datos NO salen del navegador
 * (Ley 29733: la afiliación sindical es un dato sensible). Solo si la persona marca «Guardar una copia en el sindicato»
 * (consentimiento aparte, opcional) se envía la ficha al imprimir: llega al panel (Fichas de afiliación), donde la
 * Junta Directiva adjunta el escaneo firmado y la registra en el padrón.
 * Con los mismos datos se llena la segunda hoja: la autorización de descuento por planilla dirigida a la DIRIS
 * (texto del modelo oficial «Autorización de descuento por aporte sindical 2026 V3»).
 */
import { useQuery } from '@tanstack/react-query'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import { api, mensajeDeError } from '../../lib/api'
import './ficha.css'
import {
  OCUPACIONES_FRECUENTES, ORDEN_ESTABLECIMIENTOS, ORDEN_OCUPACIONES, grupoEstablecimiento, grupoOcupacion, nombreOcupacion,
} from './catalogoFicha'
import ListaCatalogo from './ListaCatalogo'
import ctePeru from './img/cte-peru.webp'
import cideps from './img/cideps.webp'
import ctp from './img/ctp.webp'
import fentrassalud from './img/fentrassalud.webp'
import proPoliclinico from './img/pro-policlinico.webp'
import roggeroni from './img/roggeroni.webp'
import sello from './img/sigtrasalud.webp'

type Datos = {
  paterno: string; materno: string; nombres: string
  tipoDoc: '' | 'DNI' | 'CE'; documento: string; nacimiento: string; sexo: '' | 'F' | 'M'
  celular: string; correo: string; direccion: string; distrito: string
  establecimiento: string; ris: string; cargo: string
  condicion: '' | 'NOMBRADO' | 'CAS' | 'OTRO'; otro: string; consiente: boolean
}

const VACIO: Datos = {
  paterno: '', materno: '', nombres: '', tipoDoc: '', documento: '', nacimiento: '', sexo: '', celular: '', correo: '',
  direccion: '', distrito: '', establecimiento: '', ris: '', cargo: '', condicion: '', otro: '', consiente: false,
}

const ALIADOS: [string, string, string][] = [
  [fentrassalud, 'FENTRASSALUD', 'Federación'], [ctePeru, 'CTE Perú', 'Confederación'], [ctp, 'CTP', 'Confederación'],
  [roggeroni, 'Roggeroni Abogados', 'Jurídico'], [cideps, 'CIDEPS', 'Educativo'], [proPoliclinico, 'Pro Policlínico', 'Salud'],
]

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre']

/** Fecha de hoy en Lima (UTC−5 todo el año). */
function hoyLima() {
  const d = new Date(Date.now() - 5 * 3600_000)
  return { dia: d.getUTCDate(), mes: d.getUTCMonth(), anio: d.getUTCFullYear() }
}

/** «15081990» → Date, o null si no es una fecha real. */
function fecha(ddmmaaaa: string): Date | null {
  if (!/^\d{8}$/.test(ddmmaaaa)) return null
  const d = +ddmmaaaa.slice(0, 2), m = +ddmmaaaa.slice(2, 4), a = +ddmmaaaa.slice(4)
  const f = new Date(Date.UTC(a, m - 1, d))
  return f.getUTCFullYear() === a && f.getUTCMonth() === m - 1 && f.getUTCDate() === d ? f : null
}

const LARGO_DOC = { DNI: 8, CE: 9, '': 9 } as const

/** Opciones de la ficha: los catálogos que la Junta Directiva mantiene en el panel (Catálogos). */
type CatalogosFicha = { establecimientos: { nombre: string; ris: string | null }[]; ocupaciones: string[] }
const catalogosFicha = () => api<CatalogosFicha>('/api/publico/ficha/catalogos', { token: '' })

function errores(d: Datos, anio: number, guardar = false): Partial<Record<keyof Datos, string>> {
  const e: Partial<Record<keyof Datos, string>> = {}
  // Para guardar la copia en el sindicato hacen falta al menos nombre completo y documento
  if (guardar) {
    if (!d.paterno.trim()) e.paterno = 'Para guardar tu ficha, escribe tu apellido paterno.'
    if (!d.materno.trim()) e.materno = 'Para guardar tu ficha, escribe tu apellido materno.'
    if (!d.nombres.trim()) e.nombres = 'Para guardar tu ficha, escribe tus nombres.'
    if (!d.documento) e.documento = 'Para guardar tu ficha, escribe tu número de documento.'
  }
  if (d.documento && d.tipoDoc === 'DNI' && !/^\d{8}$/.test(d.documento)) e.documento = 'El DNI tiene 8 dígitos.'
  if (d.documento && d.tipoDoc === 'CE' && !/^[A-Z0-9]{9}$/.test(d.documento)) e.documento = 'El carné de extranjería tiene 9 caracteres.'
  if (d.documento && !d.tipoDoc) e.tipoDoc = 'Marca si es DNI o CE.'
  if (d.nacimiento) {
    const f = fecha(d.nacimiento)
    const edad = f ? anio - f.getUTCFullYear() : -1
    if (!f) e.nacimiento = 'Fecha incompleta o inválida.'
    else if (edad < 18 || edad > 80) e.nacimiento = 'Revisa el año de nacimiento.'
  }
  if (d.celular && !/^9\d{8}$/.test(d.celular)) e.celular = 'El celular tiene 9 dígitos y empieza con 9.'
  if (d.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.correo)) e.correo = 'Revisa el correo, por ejemplo: juanperez@gmail.com'
  if (d.condicion === 'OTRO' && !d.otro.trim()) e.otro = 'Indica cuál.'
  return e
}

/** Casillas de un carácter: un campo invisible encima y cada carácter en su casilla. */
function Cajas({ valor, largo, alCambiar, etiqueta, separar = [], numerico = true }: {
  valor: string; largo: number; alCambiar: (v: string) => void; etiqueta: string; separar?: number[]; numerico?: boolean
}) {
  const casillas: ReactNode[] = []
  for (let i = 0; i < largo; i++) {
    if (separar.includes(i)) casillas.push(<b key={`s${i}`} aria-hidden>/</b>)
    casillas.push(<i key={i} className={i === Math.min(valor.length, largo - 1) ? 'fa-cursor' : ''} aria-hidden>{valor[i] ?? ''}</i>)
  }
  return (
    <span className="fa-cajas">
      {casillas}
      <input aria-label={etiqueta} value={valor} maxLength={largo} inputMode={numerico ? 'numeric' : 'text'} autoComplete="off"
        onChange={(e) => alCambiar((numerico ? e.target.value.replace(/\D/g, '') : e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '')).slice(0, largo))} />
    </span>
  )
}

export default function FichaAfiliacion() {
  const [d, setD] = useState<Datos>(VACIO)
  // Sin catálogo (sin conexión o error), los campos quedan como texto libre
  const catalogos = useQuery({ queryKey: ['ficha-catalogos'], queryFn: catalogosFicha, staleTime: 10 * 60_000, retry: 1 })
  const establecimientos = catalogos.data?.establecimientos ?? []
  const [verErrores, setVerErrores] = useState(false)
  const hoy = hoyLima()
  // Copia en el sindicato: solo con este consentimiento aparte (no se imprime)
  const [guardar, setGuardar] = useState(false)
  const [envio, setEnvio] = useState<{ estado: 'enviando' | 'ok' | 'error'; texto?: string; datos?: string } | null>(null)
  const err = errores(d, hoy.anio, guardar)
  const lista = Object.values(err)
  const usado = Object.entries(d).some(([k, v]) => k !== 'consiente' && v !== '')

  const poner = <K extends keyof Datos>(k: K, v: Datos[K]) => setD((x) => ({ ...x, [k]: v }))
  /** Texto en MAYÚSCULAS (como pide la ficha), sin espacios dobles. */
  const texto = (k: keyof Datos, etiqueta: string, extra: { placeholder?: string; max?: number } = {}) => (
    <input className="fa-linea" aria-label={etiqueta} value={d[k] as string} maxLength={extra.max ?? 80} placeholder={extra.placeholder}
      onChange={(e) => poner(k, e.target.value.toLocaleUpperCase('es').replace(/\s{2,}/g, ' ') as never)} />
  )
  const campo = (k: keyof Datos, etiqueta: string, hijo: ReactNode) => (
    <label className={`fa-campo ${verErrores && err[k] ? 'fa-mal' : ''}`}>
      <span>{etiqueta}{verErrores && err[k] && <> · <em className="fa-nota">{err[k]}</em></>}</span>
      {hijo}
    </label>
  )

  const nombreCompleto = [d.nombres, d.paterno, d.materno].map((x) => x.trim()).filter(Boolean).join(' ')
  const tipoDocTexto = d.tipoDoc === 'CE' ? 'C.E.' : 'DNI'

  /** Quita el foco (para que no se imprima el cursor) y abre el diálogo de impresión. */
  const imprimirYa = () => { (document.activeElement as HTMLElement | null)?.blur(); print() }

  /** Envía la ficha al sindicato (una vez por versión de los datos); si falla, igual se imprime. */
  async function guardarCopia(): Promise<void> {
    const cuerpo = {
      tipoDocumento: d.tipoDoc, documento: d.documento, apellidoPaterno: d.paterno.trim(), apellidoMaterno: d.materno.trim(), nombres: d.nombres.trim(),
      nacimiento: (() => { const f = fecha(d.nacimiento); return f ? f.toISOString().slice(0, 10) : null })(),
      sexo: d.sexo || null, celular: /^9\d{8}$/.test(d.celular) ? d.celular : null, correo: err.correo ? null : d.correo || null,
      direccion: d.direccion.trim() || null, distrito: d.distrito.trim() || null, establecimiento: d.establecimiento.trim() || null,
      ris: d.ris.trim() || null, cargo: d.cargo.trim() || null, condicion: d.condicion || null, condicionOtro: d.otro.trim() || null, consentimiento: true,
    }
    const firma = JSON.stringify(cuerpo)
    if (envio?.estado === 'ok' && envio.datos === firma) return
    setEnvio({ estado: 'enviando' })
    try {
      await Promise.race([
        api('/api/publico/fichas', { method: 'POST', body: cuerpo, token: '' }),
        new Promise((_, no) => setTimeout(() => no(new Error('El servidor tardó demasiado. Tu ficha se imprimirá igual.')), 8000)),
      ])
      setEnvio({ estado: 'ok', datos: firma })
    } catch (e) {
      setEnvio({ estado: 'error', texto: mensajeDeError(e) })
    }
  }

  const imprimir = async () => {
    if (lista.length && !verErrores) { setVerErrores(true); scrollTo({ top: 0, behavior: 'smooth' }); return }
    // Sin datos obligatorios no se guarda (pero sí se puede imprimir de todos modos)
    if (guardar && usado && !err.paterno && !err.materno && !err.nombres && !err.documento && !err.tipoDoc) await guardarCopia()
    imprimirYa()
  }

  return (
    <div className="fa-pagina">
      <header className="fa-barra">
        <img src={sello} alt="" />
        <h1>Ficha de afiliación<small>Llénala aquí y luego imprímela o guárdala en PDF</small></h1>
        <div className="fa-acciones">
          <button type="button" className="fa-btn fa-prim" onClick={imprimir}>🖨 {usado ? 'Imprimir o guardar PDF (2 hojas)' : 'Imprimir en blanco (2 hojas)'}</button>
          {usado && <button type="button" className="fa-btn" onClick={() => { setD(VACIO); setVerErrores(false) }}>Limpiar</button>}
          <Link to="/" className="fa-btn">Volver al sitio</Link>
        </div>
      </header>

      {verErrores && lista.length > 0 ? (
        <div className="fa-aviso fa-errores" role="alert">
          <b>Revisa estos datos antes de imprimir</b> (están marcados en la ficha):
          <ul>{lista.map((m) => <li key={m}>{m}</li>)}</ul>
          <button type="button" className="mt-2 font-semibold underline" onClick={imprimirYa}>Imprimir de todos modos</button>
        </div>
      ) : (
        <p className="fa-aviso">
          🔒 {guardar
            ? <><b>Guardaremos una copia de tu ficha en el sindicato</b> al imprimir, para agilizar tu afiliación.</>
            : <><b>Tus datos no se envían por internet:</b> se quedan en tu equipo y solo sirven para imprimir.</>}{' '}
          Se imprimen <b>2 hojas</b>: la ficha de afiliación (para el sindicato) y la <b>autorización de descuento</b> (para la DIRIS), ya llenada con tus datos.
          Firma y pon tu huella en las dos, y entrégalas a tu delegado o a la Junta Directiva con copia de tu documento.
          <br />¿Estás afiliado a <b>otro sindicato</b>? Primero presenta tu <Link to="/afiliacion/renuncia" className="font-semibold underline">carta de renuncia y desautorización del descuento</Link>.
        </p>
      )}

      {/* Consentimiento aparte para guardar una copia: no se imprime */}
      {usado && (
        <div className={`fa-aviso fa-guardar ${guardar ? 'on' : ''}`}>
          <label>
            <input type="checkbox" checked={guardar} onChange={(e) => { setGuardar(e.target.checked); setEnvio(null) }} />
            <span className="fa-caja" aria-hidden><svg viewBox="0 0 20 20"><path d="M4.5 10.5l3.5 3.5 7.5-8" /></svg></span>
            <span>
              <span className="fa-guardar-tit">
                <b>Guardar una copia en el sindicato</b>
                <span className="fa-insignia">{guardar ? '✓ Copia activada' : '★ Recomendado'}</span>
                <span className="fa-opcional">(opcional)</span>
              </span>
              <small>
                Acepto que SIGTRASALUD Lima Norte guarde esta ficha solo para tramitar mi afiliación y registrarme en el padrón.
                La verá únicamente la Junta Directiva del sindicato. Puedo pedir que se borre escribiendo a sigtrasaludln@gmail.com.
              </small>
              {!envio && (
                <span className="fa-pista">
                  {guardar ? 'Listo: al imprimir, tu ficha también queda guardada en el sindicato.' : <><i aria-hidden>👈</i> Márcala y tu afiliación se registra más rápido</>}
                </span>
              )}
            </span>
          </label>
          {envio && (
            <p className={`fa-envio ${envio.estado}`} role="status">
              {envio.estado === 'enviando' ? 'Guardando tu ficha…'
                : envio.estado === 'ok' ? '✓ Tu ficha quedó guardada en el sindicato. Igual entrega la versión impresa con tu firma y huella.'
                : `No se pudo guardar la copia (${envio.texto}). Tu ficha impresa sigue siendo válida.`}
            </p>
          )}
        </div>
      )}

      <form className="fa-hoja" style={{ '--fa-agua': `url(${sello})` } as CSSProperties} onSubmit={(e) => e.preventDefault()}>
        <header className="fa-cab">
          <img src={sello} alt="Logo de SIGTRASALUD Lima Norte" />
          <div className="fa-centro">
            <h2>SIGTRASALUD LIMA NORTE</h2>
            <p className="fa-nombre">SINDICATO GENERAL DE TRABAJADORES DE SALUD DE LA DIRIS LIMA NORTE</p>
            <p className="fa-datos">Fundado el 23 de febrero de 2024 · <b>ROSSP N° 25528-2024/MTPE</b> · <b>RUC N° 20614344629</b></p>
            <p className="fa-lema">Justicia, Honor, Verdad y Lealtad para la Clase Trabajadora</p>
          </div>
          <div className="fa-ficha"><span>FICHA N°</span><i>(uso del sindicato)</i></div>
        </header>

        <div className="fa-titulo">
          <h3>FICHA DE <em>AFILIACIÓN</em></h3>
          <span>Llenar con letra imprenta y en MAYÚSCULAS</span>
        </div>
        <p className="fa-intro">Entrégala firmada y con tu huella a tu delegado o a la Junta Directiva, junto con la autorización de descuento y copia de tu DNI o CE.</p>

        <section className="fa-sec">
          <h4><b>1</b> Datos personales</h4>
          <div className="fa-filas">
            <div className="fa-fila g3">
              {campo('paterno', 'Apellido paterno', texto('paterno', 'Apellido paterno', { max: 40 }))}
              {campo('materno', 'Apellido materno', texto('materno', 'Apellido materno', { max: 40 }))}
              {campo('nombres', 'Nombres', texto('nombres', 'Nombres', { max: 60 }))}
            </div>
            <div className="fa-fila g-doc">
              <div className={`fa-campo ${verErrores && err.tipoDoc ? 'fa-mal' : ''}`}>
                <span>Documento</span>
                <div className="fa-op" role="radiogroup" aria-label="Tipo de documento">
                  {(['DNI', 'CE'] as const).map((t) => (
                    <label key={t}>
                      <input type="radio" name="tipoDoc" checked={d.tipoDoc === t}
                        onChange={() => setD((x) => ({ ...x, tipoDoc: t, documento: t === 'DNI' ? x.documento.replace(/\D/g, '').slice(0, 8) : x.documento }))} />{t}
                    </label>
                  ))}
                </div>
              </div>
              <div className={`fa-campo ${verErrores && err.documento ? 'fa-mal' : ''}`}>
                <span>Número de {d.tipoDoc === 'CE' ? 'carné de extranjería' : d.tipoDoc === 'DNI' ? 'DNI' : 'documento'}{verErrores && err.documento && <> · <em className="fa-nota">{err.documento}</em></>}</span>
                <Cajas valor={d.documento} largo={LARGO_DOC[d.tipoDoc]} etiqueta="Número de documento" numerico={d.tipoDoc !== 'CE'}
                  alCambiar={(v) => poner('documento', v)} />
              </div>
              <div className={`fa-campo ${verErrores && err.nacimiento ? 'fa-mal' : ''}`}>
                <span>Fecha de nacimiento (día / mes / año){verErrores && err.nacimiento && <> · <em className="fa-nota">{err.nacimiento}</em></>}</span>
                <Cajas valor={d.nacimiento} largo={8} separar={[2, 4]} etiqueta="Fecha de nacimiento, día mes y año" alCambiar={(v) => poner('nacimiento', v)} />
              </div>
            </div>
            <div className="fa-fila g-sexo">
              <div className="fa-campo">
                <span>Sexo</span>
                <div className="fa-op" role="radiogroup" aria-label="Sexo">
                  {(['F', 'M'] as const).map((s) => (
                    <label key={s}><input type="radio" name="sexo" checked={d.sexo === s} onChange={() => poner('sexo', s)} />{s}</label>
                  ))}
                </div>
              </div>
              {campo('celular', 'Celular (WhatsApp)',
                <input className="fa-linea" aria-label="Celular" inputMode="tel" value={d.celular} maxLength={9} placeholder="987 654 321"
                  onChange={(e) => poner('celular', e.target.value.replace(/\D/g, '').slice(0, 9))} />)}
              {campo('correo', 'Correo electrónico',
                <input className="fa-linea" aria-label="Correo electrónico" type="email" inputMode="email" value={d.correo} maxLength={100}
                  placeholder="ejemplo: juanperez@gmail.com" onChange={(e) => poner('correo', e.target.value.trim().toLowerCase())} />)}
            </div>
            <div className="fa-fila g21">
              {campo('direccion', 'Dirección de domicilio', texto('direccion', 'Dirección de domicilio', { max: 120, placeholder: 'Ej.: Av. Túpac Amaru 1234, Mz A Lt 5' }))}
              {campo('distrito', 'Distrito', texto('distrito', 'Distrito', { max: 40, placeholder: 'Ej.: Comas' }))}
            </div>
          </div>
        </section>

        <section className="fa-sec">
          <h4><b>2</b> Datos laborales</h4>
          <div className="fa-filas">
            <div className="fa-fila g21">
              {campo('establecimiento', 'Establecimiento de salud donde trabajas',
                <ListaCatalogo valor={d.establecimiento} etiqueta="Establecimiento de salud" max={100} placeholder="Escribe para buscar, ej.: Santa Luzmila"
                  opciones={establecimientos.map((e) => e.nombre)} grupo={grupoEstablecimiento} orden={ORDEN_ESTABLECIMIENTOS}
                  alCambiar={(t, elegido) => {
                    // Al elegir de la lista, la RIS se completa con la del catálogo (si la tiene)
                    const ris = elegido ? establecimientos.find((e) => e.nombre === elegido)?.ris : null
                    setD((x) => ({ ...x, establecimiento: t, ris: ris ? ris.toLocaleUpperCase('es') : x.ris }))
                  }} />)}
              {campo('ris', 'RIS', texto('ris', 'RIS', { max: 40 }))}
            </div>
            <div className="fa-fila g1">
              {campo('cargo', 'Cargo u ocupación (médico, enfermera, obstetra, técnico, administrativo, etc.)',
                <ListaCatalogo valor={d.cargo} etiqueta="Cargo u ocupación" max={80} placeholder="Elige o escribe, ej.: Técnico en enfermería"
                  opciones={catalogos.data?.ocupaciones ?? []} mostrar={nombreOcupacion} grupo={grupoOcupacion} orden={ORDEN_OCUPACIONES}
                  frecuentes={OCUPACIONES_FRECUENTES} alCambiar={(t) => poner('cargo', t)} />)}
            </div>
            <div className="fa-fila g1">
              <div className={`fa-campo ${verErrores && err.otro ? 'fa-mal' : ''}`}>
                <span>Condición laboral{verErrores && err.otro && <> · <em className="fa-nota">{err.otro}</em></>}</span>
                <div className="fa-op" role="radiogroup" aria-label="Condición laboral">
                  <label><input type="radio" name="condicion" checked={d.condicion === 'NOMBRADO'} onChange={() => poner('condicion', 'NOMBRADO')} />Nombrado (D.L. 276)</label>
                  <label><input type="radio" name="condicion" checked={d.condicion === 'CAS'} onChange={() => poner('condicion', 'CAS')} />CAS (D.L. 1057)</label>
                  <label><input type="radio" name="condicion" checked={d.condicion === 'OTRO'} onChange={() => poner('condicion', 'OTRO')} />Otro:</label>
                  <span className="fa-otro">
                    <input className="fa-linea" aria-label="Otra condición laboral" value={d.otro} maxLength={30}
                      onChange={(e) => setD((x) => ({ ...x, otro: e.target.value.toLocaleUpperCase('es'), condicion: e.target.value ? 'OTRO' : x.condicion }))} />
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="fa-sec">
          <h4><b>3</b> Solicitud y compromiso</h4>
          <div className="fa-texto">
            <p>Solicito de manera libre y voluntaria mi <b>afiliación al Sindicato General de Trabajadores de Salud de la DIRIS Lima Norte – SIGTRASALUD Lima Norte</b>. Declaro que los datos consignados son verdaderos; que conozco y me comprometo a cumplir el Estatuto y los acuerdos de la Asamblea General, y a abonar puntualmente mi aporte sindical mensual de <b>S/ 12.00 (DOCE SOLES con presente NAVIDEÑO)</b>, que comprende S/ 10.00 de cuota sindical (incluye gastos administrativos) y S/ 2.00 para el Presente Navideño, cuyo descuento por planilla autorizo en documento aparte.</p>
            <p><b>Protección de datos personales (Ley N° 29733):</b> autorizo al sindicato a tratar mis datos personales, incluida mi afiliación sindical, solo para la gestión de mi afiliación, aportes y beneficios. Mis datos no se compartirán con terceros, salvo con mi empleador para el descuento por planilla o cuando la ley lo exija. Puedo ejercer mis derechos de acceso, rectificación, cancelación y oposición escribiendo a sigtrasaludln@gmail.com.</p>
            <label className="fa-check">
              <input type="checkbox" checked={d.consiente} onChange={(e) => poner('consiente', e.target.checked)} />
              Doy mi consentimiento para el tratamiento de mis datos personales en los términos indicados.
            </label>
          </div>
          {/* Con la ficha llenada en línea va la fecha de hoy; en blanco, solo el año en curso */}
          <p className="fa-lugar">
            Lima, <u>{usado ? hoy.dia : ''}</u> de <u className="fa-mes">{usado ? MESES[hoy.mes] : ''}</u> del {hoy.anio}
          </p>
          {/* Espacio amplio para firmar a mano */}
          <div className="fa-firmas">
            <div className="fa-f"><div />Firma del afiliado</div>
            <div className="fa-f"><div />Firma y sello del delegado</div>
            <div className="fa-huella"><span>HUELLA</span></div>
          </div>
        </section>

        <div className="fa-uso">
          <h5>Para uso del sindicato</h5>
          <div className="fa-fila">
            <div className="fa-campo"><span>Recibido por</span><div /></div>
            <div className="fa-campo"><span>Fecha de recepción</span><div /></div>
            <div className="fa-campo"><span>V°B° Secretaría de Organización</span><div /></div>
          </div>
        </div>

        <footer className="fa-pie">
          <div className="fa-aliados">
            <span>Confederaciones<br />adscritas y<br />convenios</span>
            <div className="fa-logos">
              {ALIADOS.map(([src, alt, rot]) => (
                <div key={alt} className="fa-aliado"><img src={src} alt={alt} /><small>{rot}</small></div>
              ))}
            </div>
          </div>
          <p className="fa-frase">"Por la defensa de los derechos laborales, la igualdad, la dignidad humana y la transparencia en la gestión pública"</p>
          <div className="fa-contacto">
            <span><b>Dirección:</b> Cal. 7 Mz P5 Lte 31 – Urb. Pro (2da) – Los Olivos – Lima</span>
            <span><b>Correo:</b> sigtrasaludln@gmail.com</span>
            <span><b>Secretaría General:</b> 927 996 883</span>
            <span><b>Sub Secretaría General:</b> 950 043 797</span>
          </div>
        </footer>
      </form>

      <p className="fa-entre">Hoja 2 · Para la DIRIS Lima Norte (Recursos Humanos) — se llena sola con los datos de la ficha</p>
      <Autorizacion nombre={nombreCompleto} tipoDoc={tipoDocTexto} documento={d.documento} condicion={d.condicion}
        cargo={d.cargo} establecimiento={d.establecimiento} celular={d.celular} fecha={usado ? hoy : null} anio={hoy.anio} />
    </div>
  )
}

/** Texto en una línea para llenar: el dato si lo hay, o el espacio en blanco del formato. */
function Llenar({ valor, ancho }: { valor: string; ancho: string }) {
  return <u className="au-l" style={{ minWidth: ancho }}>{valor}</u>
}

/**
 * Hoja 2: autorización de descuento por planilla dirigida al Director General de la DIRIS Lima Norte.
 * El texto es el del modelo oficial (V3); solo se llenan los datos. Con la ficha en blanco sale en blanco.
 */
function Autorizacion({ nombre, tipoDoc, documento, condicion, cargo, establecimiento, celular, fecha, anio }: {
  nombre: string; tipoDoc: string; documento: string; condicion: Datos['condicion']
  cargo: string; establecimiento: string; celular: string; fecha: { dia: number; mes: number; anio: number } | null; anio: number
}) {
  const marca = (si: boolean) => <span className="au-x">{si ? 'X' : ''}</span>
  return (
    <section className="fa-hoja au-hoja" aria-label="Autorización de descuento por aporte sindical" style={{ '--fa-agua': `url(${sello})` } as CSSProperties}>
      <header className="fa-cab au-cab">
        <img src={sello} alt="Logo de SIGTRASALUD Lima Norte" />
        <div className="fa-centro">
          <h2>SIGTRASALUD LIMA NORTE</h2>
          <p className="fa-nombre">SINDICATO GENERAL DE TRABAJADORES DE SALUD DE LA DIRIS LIMA NORTE</p>
          <p className="fa-datos">Fundado el 23 de febrero de 2024 · <b>ROSSP N° 25528-2024/MTPE</b> · <b>RUC N° 20614344629</b></p>
          <p className="fa-lema">Justicia, Honor, Verdad y Lealtad para la Clase Trabajadora</p>
        </div>
        <img src={roggeroni} alt="Roggeroni Abogados" className="au-convenio" />
      </header>

      <div className="au-cuerpo">
        <p className="au-sumilla">SUMILLA: AUTORIZACIÓN DE DESCUENTO POR CONCEPTO DE “APORTE SINDICAL”</p>

        <p className="au-dest">
          Sr.(a)<br />
          <b><i>DIRECTOR GENERAL</i></b><br />
          <b><i>DIRECCIÓN DE REDES INTEGRADAS DE SALUD LIMA NORTE</i></b><br />
          <i>Jr. Indoamérica Mz 02 Lt 03 Asoc. Víctor Raúl Haya de la Torre. Distrito de Independencia - Lima - Lima – Perú.</i>
        </p>

        <p><b>De mi especial consideración:</b></p>

        <p className="au-sangria">
          Yo, <Llenar valor={nombre} ancho="118mm" />, identificado con <b>{tipoDoc} N°</b> <Llenar valor={documento} ancho="30mm" /> en mi
          condición laboral <b>({marca(condicion === 'CAS')}) CAS – NOMBRADO ({marca(condicion === 'NOMBRADO')})</b>, en el cargo de{' '}
          <Llenar valor={cargo} ancho="52mm" /> del establecimiento de salud: <Llenar valor={establecimiento} ancho="60mm" />, afiliado al{' '}
          <b>SINDICATO GENERAL DE TRABAJADORES DE SALUD DE LA DIRIS LIMA NORTE – SIGTRASALUD LIMA NORTE</b>; a usted respetuosamente me
          presento y expongo lo siguiente:
        </p>

        <p>
          Por medio de la presente <b><u>AUTORIZO</u></b> de manera expresa se me realicen los descuentos por planilla de haberes por la suma
          de <b>({marca(!!fecha)}) S/12.00 (DOCE SOLES con presente NAVIDEÑO)</b> por concepto de <b><u>APORTE SINDICAL</u></b>, así como
          también cualquier tipo de cotizaciones gremiales, incluyendo multas, cuotas sindicales ordinarias y extraordinarias a favor del{' '}
          <b>SINDICATO GENERAL DE TRABAJADORES DE SALUD DE LA DIRIS LIMA NORTE – SIGTRASALUD LIMA NORTE</b>, atendiéndose que dicha
          autorización es de plazo indeterminado.
        </p>

        <p>
          Sustento el presente pedido en lo dispuesto en el Artículo 2° del <b>DECRETO SUPREMO N° 114-2002-PCM,</b> que indica “
          <b><i><u>la autorización expresa, que al amparo del artículo 46.1 de la ley N°27209 realicen los trabajadores a efectos de
          implementar los descuentos por planilla de sus cotizaciones gremiales asociativos, deberá entenderse otorgada por plazo
          indeterminado, salvo declaración expresa en contrato del trabajador”,</u></i></b> así como también comprendida en la{' '}
          <b>Ley N° 30057</b>, ley del Servicio Civil, <b>Convenio 87, 98, 151 de la OIT</b> y el <b>Artículo 48</b> de la{' '}
          <b><i>Constitución Política del Perú</i></b> y en conformidad con los estatutos que rigen nuestro gremio.
        </p>

        <p><b><u>POR LO EXPUESTO:</u></b></p>
        <p>Solicito a usted acceder a mi pedido por ser de justicia y estar conforme a Ley.</p>
        <p className="au-centro"><b>Sindicalmente.</b></p>
        <p className="au-fecha">
          <b>Lima,</b> <Llenar valor={fecha ? String(fecha.dia) : ''} ancho="10mm" /> <b>de</b>{' '}
          <Llenar valor={fecha ? MESES[fecha.mes] : ''} ancho="36mm" /> <b>del {anio}</b>
        </p>

        <div className="au-firma">
          <div className="au-datos">
            <div className="au-linea" />
            <p className="au-etq">FIRMA</p>
            <p><b>NOMBRES:</b> <Llenar valor={nombre} ancho="100mm" /></p>
            <p><b>{tipoDoc} N°:</b> <Llenar valor={documento} ancho="45mm" /></p>
            <p><b>CELULAR N°:</b> <Llenar valor={celular} ancho="45mm" /></p>
          </div>
          <div className="fa-huella au-huella"><span>HUELLA</span></div>
        </div>
      </div>

      <footer className="fa-pie">
        <p className="fa-frase">"Por la defensa de los derechos laborales, la igualdad, la dignidad humana y la transparencia en la gestión pública"</p>
        <div className="fa-contacto">
          <span><b>Dirección:</b> Cal. 7 Mz P5 Lte 31 – Urb. Pro (2da) – Los Olivos – Lima</span>
          <span><b>Correo:</b> sigtrasaludln@gmail.com</span>
          <span><b>Secretaría General:</b> 927 996 883</span>
          <span><b>Sub Secretaría General:</b> 950 043 797</span>
        </div>
      </footer>
    </section>
  )
}
