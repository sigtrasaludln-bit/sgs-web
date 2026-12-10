/*
 * From Uiverse.io by JkHuger - https://uiverse.io/JkHuger/fat-bat-0
 * MIT License, Copyright (c) JHEY - https://codepen.io/jh3y/pen/LYJMPBL, Jhey - https://codepen.io/jh3y/pen/LYJMPBL
 *
 * Adaptado a React y a la paleta del sindicato: fondo azul, borde dorado, brillo y destellos dorados al pasar el mouse.
 * Las clases llevan el prefijo "dst-" para no chocar con otros estilos.
 */
import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router'

// Posiciones de los destellos: fijas (semilla), como el azar del original pero sin cambiar en cada render
function generarParticulas(n: number) {
  let s = 1209
  const azar = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648)
  const entre = (a: number, b: number) => Math.floor(azar() * (b - a + 1) + a)
  return Array.from({ length: n }, () => ({
    '--x': entre(20, 80), '--y': entre(20, 80), '--duration': entre(6, 20), '--delay': entre(1, 10),
    '--alpha': entre(40, 90) / 100, '--size': entre(40, 90) / 100,
    '--origin-x': `${(azar() > 0.5 ? -1 : 1) * entre(300, 800)}%`, '--origin-y': `${(azar() > 0.5 ? -1 : 1) * entre(300, 800)}%`,
  }) as CSSProperties)
}
const PARTICULAS = generarParticulas(20)

function Contenido({ children }: { children: ReactNode }) {
  return (
    <>
      <span className="dst-spark" aria-hidden />
      <span className="dst-backdrop" aria-hidden />
      <span className="dst-texto">{children}</span>
    </>
  )
}

/** Botón con destellos. `a` = enlace a un ancla de la página; `to` = otra página del sitio. */
export default function BotonDestello({ a, to, principal = false, children }: { a?: string; to?: string; principal?: boolean; children: ReactNode }) {
  const clase = `dst-boton ${principal ? 'dst-principal' : ''}`
  return (
    <span className="dst-sp">
      {to ? <Link to={to} className={clase}><Contenido>{children}</Contenido></Link>
        : <a href={a} className={clase}><Contenido>{children}</Contenido></a>}
      <span aria-hidden className="dst-particulas">
        {PARTICULAS.map((estilo, i) => (
          <svg key={i} className="dst-particula" viewBox="0 0 15 15" fill="none" style={estilo}><circle cx="7.5" cy="7.5" r="4" /></svg>
        ))}
      </span>
    </span>
  )
}
