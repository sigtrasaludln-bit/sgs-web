/*
 * Renuncia a un sindicato y desautorización del descuento (/afiliacion/renuncia). Modelo «Renuncia a sindicato –
 * desautorización de descuento 2026»: carta del trabajador a la DIRIS Lima Norte (Recursos Humanos). Sirve, sobre
 * todo, a quien viene de otro sindicato y debe dejar de pagarle antes de afiliarse. Se llena en pantalla y se imprime
 * en A4; los datos NO se envían a ningún servidor (Ley 29733).
 */
import { useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import './ficha.css'
import sello from './img/sigtrasalud.webp'

type Datos = {
  nombre: string; tipoDoc: 'DNI' | 'CE'; documento: string; condicion: '' | 'NOMBRADO' | 'CAS'
  establecimiento: string; sindicato: string; celular: string
}

const VACIO: Datos = { nombre: '', tipoDoc: 'DNI', documento: '', condicion: '', establecimiento: '', sindicato: '', celular: '' }

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'setiembre', 'octubre', 'noviembre', 'diciembre']

/** Fecha de hoy en Lima (UTC−5 todo el año). */
function hoyLima() {
  const d = new Date(Date.now() - 5 * 3600_000)
  return { dia: d.getUTCDate(), mes: d.getUTCMonth(), anio: d.getUTCFullYear() }
}

/** Dato llenado sobre su línea, o la línea en blanco del formato. */
function Llenar({ valor, ancho }: { valor: string; ancho: string }) {
  return <u className="au-l" style={{ minWidth: ancho }}>{valor}</u>
}

export default function RenunciaSindicato() {
  const [d, setD] = useState<Datos>(VACIO)
  const hoy = hoyLima()
  const usado = d.nombre !== '' || d.documento !== '' || d.condicion !== '' || d.establecimiento !== '' || d.sindicato !== '' || d.celular !== ''
  const poner = <K extends keyof Datos>(k: K, v: Datos[K]) => setD((x) => ({ ...x, [k]: v }))
  const mayus = (v: string) => v.toLocaleUpperCase('es').replace(/\s{2,}/g, ' ')
  const marca = (si: boolean) => <span className="au-x">{si ? 'X' : ''}</span>
  const imprimir = () => { (document.activeElement as HTMLElement | null)?.blur(); print() }

  const campo = (etiqueta: string, hijo: ReactNode, ayuda?: string) => (
    <label className="re-campo">
      <span>{etiqueta}</span>
      {hijo}
      {ayuda && <small>{ayuda}</small>}
    </label>
  )

  return (
    <div className="fa-pagina">
      <header className="fa-barra">
        <img src={sello} alt="" />
        <h1>Renuncia a un sindicato<small>Desautorización del descuento por planilla · Llénala aquí y luego imprímela</small></h1>
        <div className="fa-acciones">
          <button type="button" className="fa-btn fa-prim" onClick={imprimir}>🖨 {usado ? 'Imprimir o guardar PDF' : 'Imprimir en blanco'}</button>
          {usado && <button type="button" className="fa-btn" onClick={() => setD(VACIO)}>Limpiar</button>}
          <Link to="/afiliacion/ficha" className="fa-btn">Ficha de afiliación</Link>
          <Link to="/" className="fa-btn">Volver al sitio</Link>
        </div>
      </header>

      <p className="fa-aviso">
        Si estás afiliado a <b>otro sindicato</b>, con esta carta renuncias a él y pides a la DIRIS que deje de descontarte su cuota.
        Preséntala en <b>Recursos Humanos de la DIRIS Lima Norte</b> (quédate con una copia sellada) y luego afíliate a SIGTRASALUD con la ficha.
        🔒 Tus datos no se envían por internet: solo sirven para imprimir.
      </p>

      <form className="re-datos" onSubmit={(e) => e.preventDefault()}>
        {campo('Apellidos y nombres', <input value={d.nombre} maxLength={120} onChange={(e) => poner('nombre', mayus(e.target.value))} />)}
        <div className="re-fila">
          {campo('Documento',
            <select value={d.tipoDoc} onChange={(e) => poner('tipoDoc', e.target.value as Datos['tipoDoc'])}>
              <option value="DNI">DNI</option><option value="CE">Carnet de Extranjería</option>
            </select>)}
          {campo('Número', <input value={d.documento} maxLength={d.tipoDoc === 'DNI' ? 8 : 9} inputMode={d.tipoDoc === 'DNI' ? 'numeric' : 'text'}
            onChange={(e) => poner('documento', d.tipoDoc === 'DNI' ? e.target.value.replace(/\D/g, '') : e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />)}
          {campo('Celular', <input value={d.celular} maxLength={9} inputMode="tel" onChange={(e) => poner('celular', e.target.value.replace(/\D/g, ''))} />)}
        </div>
        <fieldset className="re-campo">
          <span>Condición laboral</span>
          <div className="re-op">
            {(['NOMBRADO', 'CAS'] as const).map((c) => (
              <label key={c} className={d.condicion === c ? 'activo' : ''}>
                <input type="radio" name="condicion" checked={d.condicion === c} onChange={() => poner('condicion', c)} />
                {c === 'NOMBRADO' ? 'Nombrado (D.L. 276)' : 'CAS (D.L. 1057)'}
              </label>
            ))}
          </div>
        </fieldset>
        {campo('Establecimiento de salud (EESS)', <input value={d.establecimiento} maxLength={100} onChange={(e) => poner('establecimiento', mayus(e.target.value))} />)}
        {campo('Sindicato al que renuncias', <input value={d.sindicato} maxLength={150} onChange={(e) => poner('sindicato', mayus(e.target.value))} />,
          'Escribe el nombre completo del sindicato, como figura en tu boleta.')}
      </form>

      <section className="fa-hoja re-hoja" aria-label="Carta de renuncia al sindicato y desautorización del descuento">
        <div className="au-cuerpo re-cuerpo">
          <p className="re-sumilla">SUMILLA: DESAUTORIZACIÓN DE DESCUENTO DE APORTE SINDICAL POR DESAFILIACIÓN SINDICAL AUTOMÁTICA</p>

          <p className="re-dest">
            <b>SEÑOR(ES)</b><br /><br />
            <b>DIRECTOR GENERAL</b><br />
            <b>DIRECCIÓN DE REDES INTEGRADAS DE SALUD LIMA NORTE</b>
          </p>
          <p className="re-atencion"><b>ATENCIÓN: OFICINA DE RECURSOS HUMANOS – DIRIS LIMA NORTE</b></p>

          <p>De mi especial consideración;</p>

          <p>
            Yo, <Llenar valor={d.nombre} ancho="112mm" />, identificado con el <b>{d.tipoDoc === 'CE' ? 'C.E.' : 'DNI'} Nº</b>{' '}
            <Llenar valor={d.documento} ancho="34mm" />, servidor <b>NOMBRADO ({marca(d.condicion === 'NOMBRADO')})</b> o{' '}
            <b>CAS ({marca(d.condicion === 'CAS')})</b> del EESS <Llenar valor={d.establecimiento} ancho="72mm" />, me presento a su
            despacho y expongo lo siguiente:
          </p>

          <p>
            Que, pongo en conocimiento mi <b>RENUNCIA IRREVOCABLE AL SINDICATO</b> <Llenar valor={d.sindicato} ancho="80mm" /> y{' '}
            <b>DESAUTORIZO</b> de forma <b>INMEDIATA E IMPRORROGABLE</b> el <b>DESCUENTO POR CUOTA SINDICAL</b>.
          </p>

          <p>
            Mi solicitud es legítima, toda vez que se encuentra al amparo del Artículo 51 del reglamento general de la ley 30057 LEY DEL
            SERVICIO CIVIL, en la cual establece el derecho de los servidores civiles a constituir, afiliarse y desafiliarse a
            organizaciones sindicales del ámbito que estimen por conveniente, siendo esto una expresión clara de la <b>LIBERTAD SINDICAL</b>,
            protegido por ley.
          </p>

          <p>Por tanto, este documento tiene validez de acción inmediata al ser recibido.</p>
          <p>De mi especial consideración, me despido de usted.</p>

          <p className="au-fecha">
            <b>Lima,</b> <Llenar valor={usado ? String(hoy.dia) : ''} ancho="10mm" /> <b>de</b>{' '}
            <Llenar valor={usado ? MESES[hoy.mes] : ''} ancho="36mm" /> <b>del {hoy.anio}</b>
          </p>

          <div className="au-firma re-firma">
            <div className="au-datos">
              <div className="au-linea" />
              <p className="au-etq">FIRMA</p>
              <p><b>{d.tipoDoc === 'CE' ? 'C.E.' : 'DNI'} Nº:</b> <Llenar valor={d.documento} ancho="45mm" /></p>
              <p><b>CELULAR:</b> <Llenar valor={d.celular} ancho="45mm" /></p>
            </div>
            <div className="fa-huella au-huella"><span>HUELLA</span></div>
          </div>
        </div>
      </section>
    </div>
  )
}
