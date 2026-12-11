/*
 * From Uiverse.io by mrhyddenn - https://uiverse.io/mrhyddenn/stale-cheetah-42
 * MIT License, Copyright (c) mrhyddenn
 *
 * Adaptado a React y a la paleta del sindicato: relleno y resplandor al pasar el mouse, y un reflejo blanco que cruza el botón.
 * Las clases llevan el prefijo "brl-" para no chocar con otros estilos (ver index.css).
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router'
import { Spinner } from '../components/ui'
import { claseBrillo, type TonoBrillo } from './brilloClases'

type Props = {
  /** Enlace a un ancla o a una dirección externa */
  a?: string
  /** Otra página del sitio */
  to?: string
  /** Atajo de `tono="oro"` (se mantiene por compatibilidad) */
  principal?: boolean
  tono?: TonoBrillo
  chico?: boolean
  cargando?: boolean
  className?: string
  children: ReactNode
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'className' | 'children'>

/** Botón con reflejo. `a` = enlace; `to` = otra página del sitio; sin ninguno de los dos es un <button>. */
export default function BotonBrillo({ a, to, principal = false, tono, chico = false, cargando = false, className = '', children, disabled, type = 'button', ...resto }: Props) {
  const clase = claseBrillo(tono ?? (principal ? 'oro' : 'oscuro'), chico, className)
  if (to) return <Link to={to} className={clase}>{children}</Link>
  if (a) return <a href={a} className={clase}>{children}</a>
  return (
    <button {...resto} type={type} disabled={disabled || cargando} className={clase}>
      {cargando && <Spinner pequeno />}
      {children}
    </button>
  )
}
