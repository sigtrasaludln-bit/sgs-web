import { useEffect, useId, useRef, type ReactNode } from 'react'
import './adjuntos.css'

/**
 * Ventana grande de la página pública (video y PDF): título arriba, contenido y pie.
 * Se cierra con ✕, con Esc o tocando fuera; <dialog> devuelve el foco al botón que la abrió.
 * Se monta al abrirla y se desmonta al cerrarla: su contenido deja de sonar o de cargar.
 */
export default function Ventana({ titulo, clase = '', pie, alCerrar, children }: {
  titulo: string
  clase?: string
  pie: ReactNode
  alCerrar: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const idTitulo = useId()

  useEffect(() => {
    const d = ref.current
    if (d && !d.open) d.showModal()
    // La página de atrás no se desplaza mientras la ventana está abierta
    const { style } = document.documentElement
    const antes = { overflow: style.overflow, scrollbarGutter: style.scrollbarGutter }
    style.scrollbarGutter = 'stable'
    style.overflow = 'hidden'
    return () => { Object.assign(style, antes) }
  }, [])

  const cerrar = () => ref.current?.close()

  return (
    <dialog ref={ref} aria-labelledby={idTitulo} className={`vv ${clase}`}
      onClose={alCerrar} onClick={(e) => { if (e.target === e.currentTarget) cerrar() }}>
      <div className="vv-caja">
        <header className="vv-cab">
          <h2 id={idTitulo}>{titulo}</h2>
          <button type="button" className="vv-cerrar" onClick={cerrar} aria-label="Cerrar">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </header>
        {children}
        <footer className="vv-pie">{pie}</footer>
      </div>
    </dialog>
  )
}
