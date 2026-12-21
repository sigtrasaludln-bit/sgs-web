import { useEffect, useId, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { GRUPOS_NOSOTROS, ICONOS, esAnclaPortada } from './opciones'
import logo from '../convenios/img/sigtrasalud.webp'
import './menu-nosotros.css'

/**
 * Menú desplegable «Nosotros» (escritorio): dos columnas de opciones y una tarjeta que invita a afiliarse.
 * Se abre al pasar el mouse o con clic/teclado; se cierra con Esc, al hacer clic fuera o al ir a otra página.
 */
export default function MenuNosotros({ clase, activo }: { clase: string; activo: boolean }) {
  const [abierto, setAbierto] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  const boton = useRef<HTMLButtonElement>(null)
  const espera = useRef<number | undefined>(undefined)
  const id = useId()
  const { pathname, hash } = useLocation()

  // Al cambiar de página o de sección, se cierra
  const [donde, setDonde] = useState(pathname + hash)
  if (donde !== pathname + hash) { setDonde(pathname + hash); setAbierto(false) }

  useEffect(() => {
    if (!abierto) return
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAbierto(false); boton.current?.focus() } }
    const fuera = (e: PointerEvent) => { if (!raiz.current?.contains(e.target as Node)) setAbierto(false) }
    addEventListener('keydown', tecla)
    addEventListener('pointerdown', fuera)
    return () => { removeEventListener('keydown', tecla); removeEventListener('pointerdown', fuera) }
  }, [abierto])
  useEffect(() => () => clearTimeout(espera.current), [])

  const entrar = (e: React.PointerEvent) => { if (e.pointerType === 'mouse') { clearTimeout(espera.current); setAbierto(true) } }
  const salir = (e: React.PointerEvent) => { if (e.pointerType === 'mouse') espera.current = window.setTimeout(() => setAbierto(false), 180) }
  const cerrar = () => setAbierto(false)

  return (
    <div ref={raiz} className={`mn${abierto ? ' abierto' : ''}`} onPointerEnter={entrar} onPointerLeave={salir}>
      <button ref={boton} type="button" className={`${clase} ${activo ? 'activo' : ''} mn-boton`} aria-expanded={abierto} aria-controls={id}
        onClick={() => setAbierto((v) => !v)}>
        Nosotros
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
      </button>
      <div id={id} className="mn-panel" inert={!abierto}>
        <div className="mn-caja">
          {GRUPOS_NOSOTROS.map((g) => (
            <div key={g.titulo}>
              <p className="mn-grupo">{g.titulo}</p>
              {g.opciones.map((o) => {
                const contenido = (
                  <>
                    <span className="mn-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICONOS[o.icono]} /></svg></span>
                    <span><b>{o.texto}</b><span>{o.detalle}</span></span>
                  </>
                )
                return esAnclaPortada(o.a)
                  ? <a key={o.a} href={o.a} className="mn-op" onClick={cerrar}>{contenido}</a>
                  : <Link key={o.a} to={o.a} className="mn-op" onClick={cerrar}>{contenido}</Link>
              })}
            </div>
          ))}
          <div className="mn-destacada">
            <img src={logo} alt="" className="mn-logo" />
            <p><strong>Unidos por nuestros derechos</strong>Defensa laboral, beneficios y representación.</p>
            <a href="/#afiliate" onClick={cerrar}>Afíliate ahora <span aria-hidden>→</span></a>
          </div>
        </div>
      </div>
    </div>
  )
}
