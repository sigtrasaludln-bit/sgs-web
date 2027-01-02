/**
 * Campo de la ficha con opciones de un catálogo del sistema (establecimientos u ocupaciones).
 * Se escribe para buscar (sin importar tildes ni mayúsculas) y se elige de la lista agrupada; si no está, se deja lo escrito.
 * En la hoja impresa solo queda el texto, como una línea más de la ficha. La lista no se imprime.
 * Sin catálogo (por ejemplo, sin conexión) funciona como un campo de texto normal.
 */
import { useId, useRef, useState } from 'react'

const sinTilde = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()

type Props = {
  valor: string
  etiqueta: string
  opciones: string[]
  /** Nombre que se muestra en la lista (se guarda el del catálogo). */
  mostrar?: (o: string) => string
  grupo: (o: string) => string
  orden: string[]
  frecuentes?: string[]
  max: number
  placeholder?: string
  /** texto: lo que queda escrito; elegido: la opción del catálogo, o null si se escribió a mano. */
  alCambiar: (texto: string, elegido: string | null) => void
}

export default function ListaCatalogo({ valor, etiqueta, opciones, mostrar = (o) => o, grupo, orden, frecuentes = [], max, placeholder, alCambiar }: Props) {
  const id = useId()
  const [abierta, setAbierta] = useState(false)
  const [activa, setActiva] = useState(-1)
  const entrada = useRef<HTMLInputElement>(null)

  const q = valor.trim()
  const exacta = opciones.includes(valor)
  // Con una opción ya elegida se muestra la lista completa (para cambiarla)
  const filtro = exacta ? '' : q
  const vistas = opciones.filter((o) => !filtro || sinTilde(`${mostrar(o)} ${o}`).includes(sinTilde(filtro)))
  const grupos = orden.map((g) => [g, vistas.filter((o) => grupo(o) === g)] as const).filter(([, l]) => l.length)
  const planas = grupos.flatMap(([, l]) => l)
  const rapidas = !filtro ? frecuentes.filter((f) => opciones.includes(f)) : []

  function elegir(o: string) {
    alCambiar(o, o)
    setAbierta(false)
    entrada.current?.blur()
  }
  const marcar = (t: string) => {
    if (!filtro) return t
    const i = sinTilde(t).indexOf(sinTilde(filtro))
    return i < 0 ? t : <>{t.slice(0, i)}<mark>{t.slice(i, i + filtro.length)}</mark>{t.slice(i + filtro.length)}</>
  }

  return (
    <span className="fa-combo">
      <input ref={entrada} className="fa-linea" aria-label={etiqueta} value={valor} maxLength={max} placeholder={placeholder} autoComplete="off"
        role="combobox" aria-expanded={abierta && opciones.length > 0} aria-controls={id} aria-autocomplete="list"
        onFocus={() => { setAbierta(true); setActiva(-1) }}
        onBlur={() => setTimeout(() => setAbierta(false), 120)}
        onChange={(e) => {
          const t = e.target.value.toLocaleUpperCase('es').replace(/\s{2,}/g, ' ')
          alCambiar(t, opciones.includes(t) ? t : null)
          setAbierta(true); setActiva(-1)
        }}
        onKeyDown={(e) => {
          if (!opciones.length) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setAbierta(true); setActiva((a) => Math.min(a + 1, planas.length - 1)) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActiva((a) => Math.max(a - 1, 0)) }
          else if (e.key === 'Enter' && abierta && activa >= 0) { e.preventDefault(); elegir(planas[activa]) }
          else if (e.key === 'Escape') setAbierta(false)
        }} />
      {abierta && opciones.length > 0 && (
        <span className="fa-opciones" id={id} role="listbox" aria-label={etiqueta}>
          {rapidas.length > 0 && (
            <span className="fa-rapidas">
              <small>Frecuentes</small>
              {rapidas.map((o) => (
                <button key={o} type="button" tabIndex={-1} className={valor === o ? 'sel' : ''} onMouseDown={(e) => { e.preventDefault(); elegir(o) }}>{mostrar(o)}</button>
              ))}
            </span>
          )}
          {grupos.map(([g, l]) => (
            <span key={g} role="group" aria-label={g}>
              <span className="fa-grupo">{g}</span>
              {l.map((o) => {
                const i = planas.indexOf(o)
                return (
                  <button key={o} type="button" tabIndex={-1} role="option" aria-selected={valor === o}
                    className={`${i === activa ? 'act' : ''}${valor === o ? ' sel' : ''}`}
                    onMouseDown={(e) => { e.preventDefault(); elegir(o) }}>{marcar(mostrar(o))}</button>
                )
              })}
            </span>
          ))}
          {!planas.length && <span className="fa-vacio">No está en la lista. Déjalo escrito así y continúa.</span>}
          {planas.length > 0 && q && !exacta && <span className="fa-vacio">¿No está? Déjalo escrito tal cual y continúa.</span>}
        </span>
      )}
    </span>
  )
}
