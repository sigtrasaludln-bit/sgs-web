import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link, NavLink, useLocation } from 'react-router'
import { GRUPOS_NOSOTROS, esAnclaPortada } from './menu/opciones'

/**
 * Menú para celular (pantallas menores a md): botón ☰ que abre un panel bajo la cabecera.
 * Se cierra al tocar un enlace, al tocar fuera, con Escape o al cambiar de página.
 * Mientras está abierto, la página de fondo no se desplaza.
 */
const ENLACES: { a: string; texto: string; detalle: string; ancla?: boolean; fin?: boolean }[] = [
  { a: '/', texto: 'Inicio', detalle: 'Portada del sindicato', fin: true },
  { a: '/nosotros', texto: 'Nosotros', detalle: 'Historia, Junta Directiva y convenios' },
  { a: '/#afiliate', texto: 'Afíliate', detalle: 'Requisitos y pasos para unirte', ancla: true },
  { a: '/comunicados', texto: 'Comunicados', detalle: 'Noticias y avisos de la directiva' },
  { a: '/#documentos', texto: 'Documentos', detalle: 'Resoluciones y registros', ancla: true },
  { a: '/mi-cuenta', texto: 'Mi cuenta', detalle: 'Portal del afiliado' },
]

export default function MenuMovil() {
  const boton = useRef<HTMLButtonElement>(null)
  const { pathname, hash } = useLocation()
  // Se guarda en qué dirección se abrió: si cambia la página (o la sección con #), queda cerrado solo
  const lugar = pathname + hash
  const [abiertoEn, setAbiertoEn] = useState<string | null>(null)
  const abierto = abiertoEn === lugar
  const setAbierto = (v: boolean) => setAbiertoEn(v ? lugar : null)

  useEffect(() => {
    if (!abierto) return
    const previo = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') { setAbiertoEn(null); boton.current?.focus() } }
    window.addEventListener('keydown', tecla)
    return () => { document.body.style.overflow = previo; window.removeEventListener('keydown', tecla) }
  }, [abierto])

  const cerrar = () => setAbierto(false)
  // «Nosotros» se abre como acordeón con sus opciones
  const [nosAbierto, setNosAbierto] = useState(false)

  return (
    <div className="md:hidden">
      <button
        ref={boton}
        type="button"
        className={`mm-boton ${abierto ? 'abierto' : ''}`}
        aria-expanded={abierto}
        aria-controls="menu-movil"
        aria-label={abierto ? 'Cerrar menú' : 'Abrir menú'}
        onClick={() => setAbierto(!abierto)}
      >
        <span /><span /><span />
      </button>

      <div className={`mm-fondo ${abierto ? 'abierto' : ''}`} onClick={cerrar} aria-hidden />
      <nav id="menu-movil" aria-label="Sitio" className={`mm-panel ${abierto ? 'abierto' : ''}`} inert={!abierto}>
        <ul>
          {ENLACES.map((e, i) => (
            <li key={e.a} style={{ '--i': i } as CSSProperties}>
              {e.a === '/nosotros' ? (
                <>
                  <button type="button" className={`mm-enlace mm-acordeon${nosAbierto ? ' abierto' : ''}${pathname === '/nosotros' ? ' active' : ''}`}
                    aria-expanded={nosAbierto} aria-controls="mm-nosotros" onClick={() => setNosAbierto((v) => !v)}>
                    <strong>{e.texto}</strong><span>{e.detalle}</span>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden><path d="m6 9 6 6 6-6" /></svg>
                  </button>
                  <div id="mm-nosotros" className={`mm-sub${nosAbierto ? ' abierto' : ''}`} inert={!nosAbierto}>
                    <div>
                      {GRUPOS_NOSOTROS.flatMap((g) => g.opciones).map((o) => esAnclaPortada(o.a)
                        ? <a key={o.a} href={o.a} onClick={cerrar}>{o.texto}</a>
                        : <Link key={o.a} to={o.a} onClick={cerrar}>{o.texto}</Link>)}
                    </div>
                  </div>
                </>
              ) : e.ancla
                ? <a href={e.a} onClick={cerrar} className="mm-enlace"><strong>{e.texto}</strong><span>{e.detalle}</span></a>
                : <NavLink to={e.a} end={e.fin} onClick={cerrar} className="mm-enlace"><strong>{e.texto}</strong><span>{e.detalle}</span></NavLink>}
            </li>
          ))}
        </ul>
        <div className="mm-acciones" style={{ '--i': ENLACES.length } as CSSProperties}>
          <Link to="/consulta" onClick={cerrar} className="mm-accion mm-accion-oro">Mi consulta · Presente Navideño</Link>
          <Link to="/ingresar" onClick={cerrar} className="mm-accion">Acceso directiva</Link>
        </div>
      </nav>
    </div>
  )
}
