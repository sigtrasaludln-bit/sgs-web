/*
 * Popup «Constancia oficial» del ROSSP con la Junta Directiva vigente.
 * ContenidoConstancia también se usa como vista previa en el panel (Web: Junta Directiva).
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { createPortal } from 'react-dom'
import { ANCLA_CONSTANCIA, avanceVigencia, fechaJunta, iniciales, nombrePropio, type JuntaPublica } from './datos'

const Escudo = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" />
  </svg>
)

/** Cabecera y cuerpo de la constancia (sin los botones del pie). `ahora` en milisegundos. */
export function ContenidoConstancia({ junta, ahora, cerrar, idTitulo }: { junta: JuntaPublica; ahora: number; cerrar?: () => void; idTitulo?: string }) {
  const v = avanceVigencia(junta.vigenciaDesde, junta.vigenciaHasta, ahora)
  return (
    <>
      <header className="cj-cab">
        <span className="cj-aro" aria-hidden />
        <div className="cj-fila">
          <span className="cj-sello"><Escudo /></span>
          <div className="min-w-0">
            <small>Constancia oficial</small>
            <h2 id={idTitulo}>ROSSP N° {junta.rossp} · <span>Periodo {junta.periodo}</span></h2>
          </div>
          {cerrar && (
            <button type="button" className="cj-cerrar" onClick={cerrar} aria-label="Cerrar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          )}
        </div>
        <div className="cj-chips">
          <span className={`cj-chip ${junta.vigente ? 'cj-ok' : 'cj-mal'}`}><i />{junta.vigente ? 'Inscripción vigente' : 'Vigencia vencida'}</span>
          {junta.expediente && <span className="cj-chip">Expediente N° {junta.expediente}</span>}
          {junta.resolucion && <span className="cj-chip">R.D. N° {junta.resolucion}</span>}
        </div>
      </header>

      <div className="cj-cuerpo">
        <div className="cj-emisor">
          <b>Ministerio de Trabajo y Promoción del Empleo</b>
          <strong>Registro de Organizaciones Sindicales de Servidores Públicos (ROSSP)</strong>
          <span>Constancia de inscripción automática</span>
        </div>

        {junta.vigenciaHasta && (
          <div className="cj-vigencia">
            <p>Vigencia de la Junta Directiva: <b>hasta el {fechaJunta(junta.vigenciaHasta)}</b></p>
            {v && junta.vigente && <p>{v.meses > 1 ? `Quedan ${v.meses} meses` : v.meses === 1 ? 'Queda 1 mes' : 'Vence este mes'}</p>}
            {v?.avance != null && <div className="cj-barra"><i style={{ '--avance': `${v.avance}%` } as CSSProperties} /></div>}
          </div>
        )}

        <p className="cj-texto">
          Se deja constancia de la inscripción vigente de la Junta Directiva del <b>SINDICATO GENERAL DE TRABAJADORES DE SALUD DE LA
          DIRIS LIMA NORTE ("SIGTRASALUD LIMA NORTE")</b>, conformada por los siguientes cargos directivos:
        </p>

        <ul className="cj-junta">
          {junta.cargos.map((c, i) => (
            <li key={c.cargo} className={`cj-cargo ${i === 0 ? 'cj-sg' : ''}`}>
              <span className="cj-ini" aria-hidden>{iniciales(c.nombre)}</span>
              <div className="min-w-0">
                <small>{c.cargo}</small>
                <b>{c.nombre ? nombrePropio(c.nombre) : <span className="cj-vacio">Por designar</span>}</b>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}

/** El popup de la página pública. Esc, clic afuera o la X lo cierran; mientras está abierto la página no se desplaza. */
export default function ConstanciaJunta({ junta, abierto, alCerrar }: { junta: JuntaPublica; abierto: boolean; alCerrar: () => void }) {
  const caja = useRef<HTMLDivElement>(null)
  const [ahora] = useState(() => Date.now())
  const [copiado, setCopiado] = useState(false)

  useEffect(() => {
    if (!abierto) return
    const antes = document.activeElement as HTMLElement | null
    const desborde = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    caja.current?.querySelector<HTMLElement>('.cj-cerrar')?.focus()
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); alCerrar() }
      if (e.key === 'Tab' && caja.current) { // el foco no sale del popup
        const f = [...caja.current.querySelectorAll<HTMLElement>('button, a[href]')]
        const i = f.indexOf(document.activeElement as HTMLElement)
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1]?.focus() }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0]?.focus() }
      }
    }
    addEventListener('keydown', tecla)
    return () => { removeEventListener('keydown', tecla); document.body.style.overflow = desborde; antes?.focus() }
  }, [abierto, alCerrar])

  if (!abierto) return null
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(`${location.origin}/#${ANCLA_CONSTANCIA}`)
      setCopiado(true)
      window.setTimeout(() => setCopiado(false), 1800)
    } catch { /* sin portapapeles */ }
  }

  return createPortal(
    <div className="cj-velo" onMouseDown={(e) => { if (e.target === e.currentTarget) alCerrar() }}>
      <div ref={caja} className="cj-modal" role="dialog" aria-modal="true" aria-labelledby="cj-titulo">
        <ContenidoConstancia junta={junta} ahora={ahora} cerrar={alCerrar} idTitulo="cj-titulo" />
        <footer className="cj-pie">
          <p>Información pública registrada en el ROSSP del Ministerio de Trabajo.</p>
          <button type="button" className="cj-btn" onClick={() => print()}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M6 9V2h12v7" /><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" /><rect x="6" y="14" width="12" height="8" /></svg>
            Imprimir
          </button>
          <button type="button" className="cj-btn" onClick={copiar}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>
            <span aria-live="polite">{copiado ? '¡Enlace copiado!' : 'Copiar enlace'}</span>
          </button>
          <button type="button" className="cj-btn cj-prim" onClick={alCerrar}>Entendido</button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
