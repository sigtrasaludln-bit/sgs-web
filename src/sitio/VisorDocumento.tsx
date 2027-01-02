/*
 * Documento público (PDF o imagen) en una ventana sobre la página, con el mismo estilo que la constancia ROSSP.
 * Esc, clic afuera o la X lo cierran; el foco no sale de la ventana. En celulares sin visor de PDF integrado
 * se ofrece abrirlo en otra pestaña.
 */
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { fechaLarga, TIPOS_DOC, type DocumentoPublico } from './publico'

export default function VisorDocumento({ doc, alCerrar }: { doc: DocumentoPublico; alCerrar: () => void }) {
  const caja = useRef<HTMLDivElement>(null)
  const ruta = `/api/publico/documentos/${doc.id}/archivo`
  const [archivo, setArchivo] = useState<{ url: string; tipo: string } | null>(null)
  const [error, setError] = useState(false)

  // Se baja una vez para saber si es PDF o imagen y mostrarlo sin descargarlo
  useEffect(() => {
    let url: string | null = null
    let vigente = true
    fetch(ruta)
      .then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.blob() })
      .then((b) => { url = URL.createObjectURL(b); if (vigente) setArchivo({ url, tipo: b.type }); else URL.revokeObjectURL(url) })
      .catch(() => { if (vigente) setError(true) })
    return () => { vigente = false; if (url) URL.revokeObjectURL(url) }
  }, [ruta])

  useEffect(() => {
    const antes = document.activeElement as HTMLElement | null
    const desborde = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    caja.current?.querySelector<HTMLElement>('.cj-cerrar')?.focus()
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); alCerrar() }
      if (e.key === 'Tab' && caja.current) {
        const f = [...caja.current.querySelectorAll<HTMLElement>('button, a[href], iframe')]
        const i = f.indexOf(document.activeElement as HTMLElement)
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1]?.focus() }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0]?.focus() }
      }
    }
    addEventListener('keydown', tecla)
    return () => { removeEventListener('keydown', tecla); document.body.style.overflow = desborde; antes?.focus() }
  }, [alCerrar])

  const nombreArchivo = `${doc.titulo.replace(/[^\p{L}\p{N} ._-]/gu, '').trim() || 'documento'}${archivo?.tipo === 'image/png' ? '.png' : archivo?.tipo === 'image/jpeg' ? '.jpg' : '.pdf'}`

  return createPortal(
    <div className="cj-velo" onMouseDown={(e) => { if (e.target === e.currentTarget) alCerrar() }}>
      <div ref={caja} className="cj-modal vd-modal" role="dialog" aria-modal="true" aria-labelledby="vd-titulo">
        <header className="cj-cab">
          <span className="cj-aro" aria-hidden />
          <div className="cj-fila">
            <div className="min-w-0">
              <small>{TIPOS_DOC[doc.tipo] ?? doc.tipo}{doc.numero ? ` N.° ${doc.numero}` : ''} · {fechaLarga(doc.fechaDocumento)}</small>
              <h2 id="vd-titulo">{doc.titulo}</h2>
            </div>
            <button type="button" className="cj-cerrar" onClick={alCerrar} aria-label="Cerrar">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M18 6 6 18M6 6l12 12" /></svg>
            </button>
          </div>
        </header>

        <div className="vd-cuerpo">
          {error && <p className="vd-aviso">No se pudo abrir el documento. Inténtalo de nuevo en unos minutos.</p>}
          {!archivo && !error && <p className="vd-aviso"><span className="vd-giro" aria-hidden />Abriendo el documento…</p>}
          {archivo && (archivo.tipo.startsWith('image/')
            ? <img src={archivo.url} alt={doc.titulo} className="vd-imagen" />
            : navigator.pdfViewerEnabled === false
              ? <p className="vd-aviso">Este equipo no muestra el PDF dentro de la página. <a href={archivo.url} target="_blank" rel="noopener noreferrer">Ábrelo aquí</a> o descárgalo.</p>
              : <iframe title={doc.titulo} src={`${archivo.url}#view=FitH`} className="vd-pdf" />)}
        </div>

        <footer className="cj-pie">
          <p>Documento público de SIGTRASALUD Lima Norte.</p>
          {archivo && (
            <a className="cj-btn" href={archivo.url} download={nombreArchivo}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M12 3v12" /><path d="m7 10 5 5 5-5" /><path d="M5 21h14" /></svg>
              Descargar
            </a>
          )}
          <button type="button" className="cj-btn cj-prim" onClick={alCerrar}>Cerrar</button>
        </footer>
      </div>
    </div>,
    document.body,
  )
}
