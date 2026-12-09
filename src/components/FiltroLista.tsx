import { useEffect, useMemo, useRef, useState } from 'react'

type Opcion = { valor: string; texto: string; cantidad?: number }

/**
 * Filtro estilo Excel: un botón que despliega un buscador, "(Seleccionar todo)"
 * y una lista con casillas. Se aplica con «Aceptar». Sin nada marcado (o todo marcado) = sin filtro.
 */
export function FiltroLista({ etiqueta, todos, opciones, seleccion, alCambiar }: {
  etiqueta: string
  /** Texto cuando no hay filtro, p. ej. "Todos los EESS". */
  todos: string
  opciones: Opcion[]
  /** Valores elegidos; vacío = todos. */
  seleccion: string[]
  alCambiar: (valores: string[]) => void
}) {
  const [abierto, setAbierto] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [marcados, setMarcados] = useState<Set<string>>(new Set())
  const caja = useRef<HTMLDivElement>(null)

  function abrir() {
    setMarcados(new Set(seleccion.length ? seleccion : opciones.map((o) => o.valor)))
    setBusqueda('')
    setAbierto(true)
  }

  // Cerrar al hacer clic fuera o con Esc.
  useEffect(() => {
    if (!abierto) return
    const fuera = (e: MouseEvent) => { if (caja.current && !caja.current.contains(e.target as Node)) setAbierto(false) }
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') setAbierto(false) }
    document.addEventListener('mousedown', fuera)
    document.addEventListener('keydown', tecla)
    return () => { document.removeEventListener('mousedown', fuera); document.removeEventListener('keydown', tecla) }
  }, [abierto])

  const visibles = useMemo(() => {
    const t = sinTildes(busqueda.trim().toUpperCase())
    return t ? opciones.filter((o) => sinTildes(o.texto.toUpperCase()).includes(t)) : opciones
  }, [opciones, busqueda])

  const todosVisiblesMarcados = visibles.length > 0 && visibles.every((o) => marcados.has(o.valor))
  const algunoVisibleMarcado = visibles.some((o) => marcados.has(o.valor))

  function alternarTodos() {
    setMarcados((m) => {
      const n = new Set(m)
      visibles.forEach((o) => (todosVisiblesMarcados ? n.delete(o.valor) : n.add(o.valor)))
      return n
    })
  }

  function alternar(valor: string) {
    setMarcados((m) => {
      const n = new Set(m)
      if (n.has(valor)) n.delete(valor)
      else n.add(valor)
      return n
    })
  }

  function aceptar() {
    // Como en Excel: si hay búsqueda, se queda solo con lo marcado entre lo visible.
    const elegidos = busqueda.trim() ? visibles.filter((o) => marcados.has(o.valor)).map((o) => o.valor) : [...marcados]
    alCambiar(elegidos.length === opciones.length ? [] : elegidos)
    setAbierto(false)
  }

  const resumen = seleccion.length === 0
    ? todos
    : seleccion.length === 1
      ? opciones.find((o) => o.valor === seleccion[0])?.texto ?? todos
      : `${etiqueta}: ${seleccion.length} elegidos`

  return (
    <div ref={caja} className="relative">
      <button
        type="button"
        onClick={() => (abierto ? setAbierto(false) : abrir())}
        aria-haspopup="dialog"
        aria-expanded={abierto}
        className={`flex max-w-64 items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm shadow-sm ring-1 ring-inset hover:bg-slate-50 ${seleccion.length ? 'font-medium text-marca-800 ring-marca-600' : 'text-slate-700 ring-slate-300'}`}
      >
        {seleccion.length > 0 && <span aria-hidden className="text-marca-700">⏷</span>}
        <span className="truncate">{resumen}</span>
        <span aria-hidden className="ml-auto text-slate-400">▾</span>
      </button>

      {abierto && (
        // En celular: fondo oscuro detrás, para tocar fuera y cerrar.
        <div aria-hidden className="fixed inset-0 z-40 bg-slate-900/40 sm:hidden" onClick={() => setAbierto(false)} />
      )}
      {abierto && (
        // En celular: panel centrado arriba, de borde a borde, para que no se salga de la pantalla
        // ni lo tape el teclado. En computadora: desplegable bajo el botón.
        <div role="dialog" aria-label={`Filtrar por ${etiqueta}`}
          className="fixed inset-x-3 top-16 z-50 flex max-h-[calc(100dvh-5rem)] flex-col rounded-2xl bg-white p-4 shadow-2xl ring-1 ring-slate-200 sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:z-20 sm:mt-1 sm:max-h-none sm:w-80 sm:rounded-xl sm:p-3 sm:shadow-xl">
          <div className="mb-3 flex items-center justify-between sm:hidden">
            <p className="text-base font-semibold text-marca-900">Filtrar por {etiqueta}</p>
            <button type="button" onClick={() => setAbierto(false)} aria-label="Cerrar"
              className="grid size-9 place-items-center rounded-full text-xl text-slate-500 hover:bg-slate-100">×</button>
          </div>
          <input
            type="search"
            // En celular no abre el teclado de inmediato: primero se ve la lista.
            autoFocus={window.matchMedia('(pointer: fine)').matches}
            placeholder="Buscar"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') aceptar() }}
            className="mb-2 block w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600"
          />
          <div className="min-h-0 flex-1 overflow-y-auto rounded-lg ring-1 ring-slate-100 sm:max-h-72 sm:flex-none">
            <label className="flex cursor-pointer items-center gap-3 border-b border-slate-100 px-3 py-3 text-sm font-medium hover:bg-slate-50 sm:gap-2 sm:py-2">
              <input
                type="checkbox"
                checked={todosVisiblesMarcados}
                ref={(el) => { if (el) el.indeterminate = !todosVisiblesMarcados && algunoVisibleMarcado }}
                onChange={alternarTodos}
                className="rounded border-slate-300 text-marca-700 focus:ring-marca-600"
              />
              {busqueda.trim() ? '(Seleccionar todos los resultados)' : '(Seleccionar todo)'}
            </label>
            {visibles.length === 0 && <p className="px-3 py-4 text-center text-sm text-slate-500">Sin coincidencias</p>}
            {visibles.map((o) => (
              <label key={o.valor} className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm hover:bg-slate-50 sm:gap-2 sm:py-1.5">
                <input
                  type="checkbox"
                  checked={marcados.has(o.valor)}
                  onChange={() => alternar(o.valor)}
                  className="rounded border-slate-300 text-marca-700 focus:ring-marca-600"
                />
                <span className="flex-1">{o.texto}</span>
                {o.cantidad !== undefined && <span className="tabular text-xs text-slate-400">{o.cantidad}</span>}
              </label>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={() => { alCambiar([]); setAbierto(false) }} className="text-sm text-slate-500 hover:text-slate-700">
              Quitar filtro
            </button>
            <div className="flex gap-2">
              <button type="button" onClick={() => setAbierto(false)}
                className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 sm:py-1.5">Cancelar</button>
              <button type="button" onClick={aceptar} disabled={busqueda.trim() ? !algunoVisibleMarcado : marcados.size === 0}
                className="rounded-lg bg-marca-700 px-4 py-2 text-sm font-medium text-white hover:bg-marca-800 disabled:opacity-50 sm:px-3 sm:py-1.5">Aceptar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function sinTildes(s: string): string {
  return s.normalize('NFD').replace(/\p{M}/gu, '')
}
