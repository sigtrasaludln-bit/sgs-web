import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

/**
 * Avisos breves (toasts) en la esquina inferior derecha.
 * - éxito e info: se van solos en 4 s (6 s si traen "Deshacer").
 * - error: se queda hasta que la persona lo cierra.
 * Los errores de un formulario se siguen mostrando también dentro del formulario, junto al campo.
 */
type Tipo = 'exito' | 'error' | 'info'
export type Toast = {
  tipo: Tipo
  titulo: string
  detalle?: string
  deshacer?: () => Promise<unknown> | void
}
type ToastConId = Toast & { id: number }

const Contexto = createContext<(t: Toast) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [lista, setLista] = useState<ToastConId[]>([])
  const siguiente = useRef(1)
  const quitar = useCallback((id: number) => setLista((l) => l.filter((t) => t.id !== id)), [])
  const avisar = useCallback((t: Toast) => {
    const id = siguiente.current++
    setLista((l) => [...l.slice(-3), { ...t, id }])
  }, [])

  return (
    <Contexto.Provider value={avisar}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-50 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
        {lista.map((t) => <ToastVista key={t.id} t={t} alCerrar={() => quitar(t.id)} />)}
      </div>
    </Contexto.Provider>
  )
}

const ESTILO: Record<Tipo, { caja: string; icono: string; titulo: string; detalle: string; simbolo: string }> = {
  exito: { caja: 'bg-white ring-1 ring-marca-600/25 border-l-4 border-marca-700', icono: 'text-marca-700', titulo: 'text-marca-900', detalle: 'text-marca-700', simbolo: '✓' },
  error: { caja: 'bg-white ring-1 ring-red-200 border-l-4 border-red-600', icono: 'text-red-600', titulo: 'text-red-900', detalle: 'text-red-700', simbolo: '!' },
  info: { caja: 'bg-marca-900 text-white', icono: 'text-marca-100', titulo: 'text-white', detalle: 'text-marca-100', simbolo: 'i' },
}

function ToastVista({ t, alCerrar }: { t: ToastConId; alCerrar: () => void }) {
  const [deshaciendo, setDeshaciendo] = useState(false)
  const [pausado, setPausado] = useState(false)
  const e = ESTILO[t.tipo]

  useEffect(() => {
    if (t.tipo === 'error' || pausado || deshaciendo) return
    const id = window.setTimeout(alCerrar, t.deshacer ? 6000 : 4000)
    return () => window.clearTimeout(id)
  }, [t, pausado, deshaciendo, alCerrar])

  async function deshacer() {
    if (!t.deshacer) return
    setDeshaciendo(true)
    try {
      await t.deshacer()
    } finally {
      alCerrar()
    }
  }

  return (
    <div
      role={t.tipo === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPausado(true)}
      onMouseLeave={() => setPausado(false)}
      className={`pointer-events-auto flex items-start gap-3 rounded-r-xl rounded-l-md px-4 py-3 shadow-lg ${e.caja}`}
    >
      <span aria-hidden className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-xs font-bold ring-1 ring-current ${e.icono}`}>{e.simbolo}</span>
      <div className="min-w-0 flex-1">
        <p className={`text-sm font-medium ${e.titulo}`}>{t.titulo}</p>
        {t.detalle && <p className={`mt-0.5 text-xs ${e.detalle}`}>{t.detalle}</p>}
      </div>
      {t.deshacer && (
        <button onClick={deshacer} disabled={deshaciendo} className={`shrink-0 text-sm font-semibold underline-offset-2 hover:underline disabled:opacity-50 ${t.tipo === 'info' ? 'text-marca-100' : 'text-marca-700'}`}>
          {deshaciendo ? 'Deshaciendo…' : 'Deshacer'}
        </button>
      )}
      <button onClick={alCerrar} aria-label="Cerrar aviso" className={`shrink-0 text-lg leading-none opacity-60 hover:opacity-100 ${e.titulo}`}>×</button>
    </div>
  )
}

/** Muestra un aviso breve. */
// eslint-disable-next-line react-refresh/only-export-components
export function useToast() {
  return useContext(Contexto)
}

/**
 * Para las pantallas que ya usaban setMensaje({ tipo, texto }): el mismo uso, ahora como aviso breve.
 * Pasar null no hace nada (antes servía para limpiar la franja de arriba).
 */
// eslint-disable-next-line react-refresh/only-export-components
export function useMensaje() {
  const avisar = useToast()
  return useMemo(
    () => (m: { tipo: 'error' | 'exito' | 'info'; texto: string } | null) => {
      if (m) avisar({ tipo: m.tipo, titulo: m.texto })
    },
    [avisar],
  )
}
