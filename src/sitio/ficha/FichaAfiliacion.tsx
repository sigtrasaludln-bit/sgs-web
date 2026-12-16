/*
 * Ficha de afiliación en línea (/afiliacion/ficha). Se llena en pantalla y se imprime o guarda en PDF con el mismo
 * formato A4 de la hoja en papel; también sirve para imprimirla en blanco. Los datos NO se envían a ningún servidor:
 * se quedan en el navegador hasta que la persona imprime (Ley 29733: la afiliación sindical es un dato sensible).
 */
import { useState, type CSSProperties, type ReactNode } from 'react'
import { Link } from 'react-router'
import './ficha.css'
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
  establecimiento: string; ris: string; cargo: string; ingreso: string
  condicion: '' | 'NOMBRADO' | 'CAS' | 'OTRO'; otro: string; consiente: boolean
}

const VACIO: Datos = {
  paterno: '', materno: '', nombres: '', tipoDoc: '', documento: '', nacimiento: '', sexo: '', celular: '', correo: '',
  direccion: '', distrito: '', establecimiento: '', ris: '', cargo: '', ingreso: '', condicion: '', otro: '', consiente: false,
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

function errores(d: Datos, anio: number): Partial<Record<keyof Datos, string>> {
  const e: Partial<Record<keyof Datos, string>> = {}
  if (d.documento && d.tipoDoc === 'DNI' && !/^\d{8}$/.test(d.documento)) e.documento = 'El DNI tiene 8 dígitos.'
  if (d.documento && d.tipoDoc === 'CE' && !/^[A-Z0-9]{9}$/.test(d.documento)) e.documento = 'El carné de extranjería tiene 9 caracteres.'
  if (d.documento && !d.tipoDoc) e.tipoDoc = 'Marca si es DNI o CE.'
  if (d.nacimiento) {
    const f = fecha(d.nacimiento)
    const edad = f ? anio - f.getUTCFullYear() : -1
    if (!f) e.nacimiento = 'Fecha incompleta o inválida.'
    else if (edad < 18 || edad > 80) e.nacimiento = 'Revisa el año de nacimiento.'
  }
  if (d.ingreso && !fecha(d.ingreso)) e.ingreso = 'Fecha incompleta o inválida.'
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
  const [verErrores, setVerErrores] = useState(false)
  const hoy = hoyLima()
  const err = errores(d, hoy.anio)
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

  /** Quita el foco (para que no se imprima el cursor) y abre el diálogo de impresión. */
  const imprimirYa = () => { (document.activeElement as HTMLElement | null)?.blur(); print() }
  const imprimir = () => {
    if (lista.length && !verErrores) { setVerErrores(true); scrollTo({ top: 0, behavior: 'smooth' }); return }
    imprimirYa()
  }

  return (
    <div className="fa-pagina">
      <header className="fa-barra">
        <img src={sello} alt="" />
        <h1>Ficha de afiliación<small>Llénala aquí y luego imprímela o guárdala en PDF</small></h1>
        <div className="fa-acciones">
          <button type="button" className="fa-btn fa-prim" onClick={imprimir}>🖨 {usado ? 'Imprimir o guardar PDF' : 'Imprimir en blanco'}</button>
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
          🔒 <b>Tus datos no se envían por internet:</b> se quedan en tu equipo y solo sirven para imprimir la ficha.
          Después fírmala, pon tu huella y entrégala a tu delegado o a la Junta Directiva con la autorización de descuento y copia de tu documento.
        </p>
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
              {campo('establecimiento', 'Establecimiento de salud donde trabajas', texto('establecimiento', 'Establecimiento de salud', { max: 100 }))}
              {campo('ris', 'RIS', texto('ris', 'RIS', { max: 40 }))}
            </div>
            <div className="fa-fila g14">
              {campo('cargo', 'Cargo u ocupación (médico, enfermera, obstetra, técnico, administrativo, etc.)', texto('cargo', 'Cargo u ocupación', { max: 80 }))}
              <div className={`fa-campo ${verErrores && err.ingreso ? 'fa-mal' : ''}`}>
                <span>Fecha de ingreso a la institución{verErrores && err.ingreso && <> · <em className="fa-nota">{err.ingreso}</em></>}</span>
                <Cajas valor={d.ingreso} largo={8} separar={[2, 4]} etiqueta="Fecha de ingreso, día mes y año" alCambiar={(v) => poner('ingreso', v)} />
              </div>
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
            <p>Solicito de manera libre y voluntaria mi <b>afiliación al Sindicato General de Trabajadores de Salud de la DIRIS Lima Norte – SIGTRASALUD Lima Norte</b>. Declaro que los datos consignados son verdaderos; que conozco y me comprometo a cumplir el Estatuto y los acuerdos de la Asamblea General, y a abonar puntualmente mi aporte sindical mensual, cuyo descuento por planilla autorizo en documento aparte:</p>
            <div className="fa-montos">
              <span>Cuota sindical (incluye gastos administrativos)</span><span className="fa-n">S/ 10.00</span>
              <span>Presente Navideño</span><span className="fa-n">S/ 2.00</span>
              <span className="fa-t">Total aporte mensual (descuento por planilla)</span><span className="fa-n fa-t">S/ 12.00</span>
            </div>
            <p><b>Protección de datos personales (Ley N° 29733):</b> autorizo al sindicato a tratar mis datos personales, incluida mi afiliación sindical, solo para la gestión de mi afiliación, aportes y beneficios. Mis datos no se compartirán con terceros, salvo con mi empleador para el descuento por planilla o cuando la ley lo exija. Puedo ejercer mis derechos de acceso, rectificación, cancelación y oposición escribiendo a sigtrasaludlimanorte@outlook.com.pe.</p>
            <label className="fa-check">
              <input type="checkbox" checked={d.consiente} onChange={(e) => poner('consiente', e.target.checked)} />
              Doy mi consentimiento para el tratamiento de mis datos personales en los términos indicados.
            </label>
          </div>
          {/* Con la ficha llenada en línea va la fecha de hoy; en blanco, solo el año en curso */}
          <p className="fa-lugar">
            Lima, <u>{usado ? hoy.dia : ''}</u> de <u className="fa-mes">{usado ? MESES[hoy.mes] : ''}</u> del {hoy.anio}
          </p>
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
            <span><b>Dirección:</b> Carlos Moore Mz F Lote 06 – Collique – Comas – Lima</span>
            <span><b>Correo:</b> sigtrasaludlimanorte@outlook.com.pe</span>
            <span><b>Sec. General:</b> 939 282 035</span>
            <span><b>Sec. de Organización:</b> 993 911 915</span>
            <span><b>Sec. de Defensa:</b> 927 996 883</span>
          </div>
        </footer>
      </form>
    </div>
  )
}
