import { useEffect, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'

type Variante = 'primario' | 'secundario' | 'peligro' | 'fantasma'

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-marca-700 text-white hover:bg-marca-800 focus-visible:outline-marca-700',
  secundario: 'bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-50 focus-visible:outline-slate-400 noche:bg-white/5 noche:text-[#E6EEF8] noche:ring-white/20 noche:hover:bg-white/10',
  peligro: 'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600',
  fantasma: 'text-marca-700 hover:bg-marca-50 focus-visible:outline-marca-700',
}

export function Boton({
  variante = 'primario',
  cargando = false,
  className = '',
  children,
  disabled,
  ...resto
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; cargando?: boolean }) {
  return (
    <button
      {...resto}
      disabled={disabled || cargando}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium shadow-sm transition focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTES[variante]} ${className}`}
    >
      {cargando && <Spinner pequeno />}
      {children}
    </button>
  )
}

export function Spinner({ pequeno = false }: { pequeno?: boolean }) {
  return (
    <span
      role="status"
      aria-label="Cargando"
      className={`inline-block animate-spin rounded-full border-2 border-current border-r-transparent ${pequeno ? 'size-3.5' : 'size-6 text-marca-700'}`}
    />
  )
}

export function Cargando({ texto = 'Cargando…' }: { texto?: string }) {
  return (
    <div className="flex items-center gap-3 py-10 text-sm text-slate-500">
      <Spinner /> {texto}
    </div>
  )
}

export function Tarjeta({ titulo, accion, children, className = '' }: { titulo?: ReactNode; accion?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-xl bg-white shadow-sm ring-1 ring-slate-200 ${className}`}>
      {(titulo || accion) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          {titulo && <h2 className="min-w-0 max-w-full text-sm font-semibold text-slate-800">{titulo}</h2>}
          {accion}
        </header>
      )}
      <div className="p-5">{children}</div>
    </section>
  )
}

export function Cifra({ etiqueta, valor, detalle, tono = 'neutro' }: { etiqueta: string; valor: ReactNode; detalle?: ReactNode; tono?: 'neutro' | 'bien' | 'alerta' | 'mal' }) {
  const color = { neutro: 'text-slate-900', bien: 'text-emerald-700', alerta: 'text-amber-700', mal: 'text-red-700' }[tono]
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{etiqueta}</p>
      <p className={`tabular mt-1 text-2xl font-semibold ${color}`}>{valor}</p>
      {detalle && <p className="mt-1 text-xs text-slate-500">{detalle}</p>}
    </div>
  )
}

const INSIGNIAS: Record<string, string> = {
  ACREDITA: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  APROBADO: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  CUADRA: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  ACTIVO: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  DEBE: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  REGISTRADO: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  OBSERVADO: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  FALTA: 'bg-red-50 text-red-700 ring-red-600/20',
  SOBRA: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  ANULADO: 'bg-slate-100 text-slate-500 ring-slate-500/20 line-through',
  NO_RECIBE: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  DESAFILIADO: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  BORRADOR: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  PUBLICADO: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  ARCHIVADO: 'bg-slate-100 text-slate-500 ring-slate-500/20',
  DESACTIVADA: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  BLOQUEADA: 'bg-red-50 text-red-700 ring-red-600/20',
  SIN_DEPOSITO: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  INGRESO: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  LLENADA: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  FIRMADA: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  OBSERVADA: 'bg-orange-50 text-orange-700 ring-orange-600/20',
  AFILIADA: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  EGRESO: 'bg-rose-50 text-rose-700 ring-rose-600/20',
}

const TEXTOS: Record<string, string> = {
  NO_RECIBE: 'No recibe',
  SIN_DEPOSITO: 'Sin depósito',
}

export function Insignia({ valor }: { valor: string | null | undefined }) {
  if (!valor) return null
  return (
    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${INSIGNIAS[valor] ?? 'bg-slate-100 text-slate-600 ring-slate-500/20'}`}>
      {TEXTOS[valor] ?? valor.charAt(0) + valor.slice(1).toLowerCase()}
    </span>
  )
}

export function Aviso({ tipo = 'error', children }: { tipo?: 'error' | 'exito' | 'info'; children: ReactNode }) {
  const estilos = {
    error: 'bg-red-50 text-red-800 ring-red-200 noche:bg-red-400/10 noche:text-red-200 noche:ring-red-400/30',
    exito: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
    info: 'bg-sky-50 text-sky-800 ring-sky-200',
  }[tipo]
  return (
    <div role={tipo === 'error' ? 'alert' : 'status'} className={`rounded-lg px-4 py-3 text-sm ring-1 ${estilos}`}>
      {children}
    </div>
  )
}

const CAMPO = 'block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm text-slate-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-marca-600 disabled:bg-slate-50 disabled:text-slate-500 noche:bg-white/5 noche:text-[#E6EEF8] noche:ring-white/20 noche:placeholder:text-[#7f93b3] noche:focus:ring-[#7DB8F2]'

export function Campo({ etiqueta, ayuda, error, id, ...resto }: InputHTMLAttributes<HTMLInputElement> & { etiqueta: string; ayuda?: string; error?: string }) {
  const idCampo = id ?? resto.name
  return (
    <div>
      <label htmlFor={idCampo} className="mb-1 block text-sm font-medium text-slate-700 noche:text-[#E6EEF8]">{etiqueta}</label>
      <input id={idCampo} {...resto} className={`${CAMPO} ${error ? 'ring-red-400' : ''}`} aria-invalid={error ? true : undefined} />
      {error ? <p className="mt-1 text-xs text-red-600">{error}</p> : ayuda && <p className="mt-1 text-xs text-slate-500 noche:text-[#A9BCD6]">{ayuda}</p>}
    </div>
  )
}

export function Selector({ etiqueta, ayuda, id, children, ...resto }: SelectHTMLAttributes<HTMLSelectElement> & { etiqueta?: string; ayuda?: string }) {
  const idCampo = id ?? resto.name
  return (
    <div>
      {etiqueta && <label htmlFor={idCampo} className="mb-1 block text-sm font-medium text-slate-700 noche:text-[#E6EEF8]">{etiqueta}</label>}
      <select id={idCampo} {...resto} className={CAMPO}>{children}</select>
      {ayuda && <p className="mt-1 text-xs text-slate-500 noche:text-[#A9BCD6]">{ayuda}</p>}
    </div>
  )
}

export function Encabezado({ titulo, descripcion, acciones }: { titulo: string; descripcion?: string; acciones?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">{titulo}</h1>
        {descripcion && <p className="mt-1 text-sm text-slate-500">{descripcion}</p>}
      </div>
      {acciones && <div className="flex flex-wrap items-end gap-2">{acciones}</div>}
    </div>
  )
}

/** Ventana modal nativa (<dialog>): accesible y se cierra con Esc. */
export function Dialogo({ abierto, titulo, alCerrar, children, ancho = 'normal' }: { abierto: boolean; titulo: string; alCerrar: () => void; children: ReactNode; ancho?: 'normal' | 'amplio' | 'visor' }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (abierto && !d.open) d.showModal()
    if (!abierto && d.open) d.close()
  }, [abierto])
  return (
    <dialog
      ref={ref}
      // Solo su propio cierre: el de un diálogo anidado (p. ej. el editor de imagen) no debe cerrar este
      onClose={(e) => { if (e.target === e.currentTarget) alCerrar() }}
      className={`m-auto ${ancho === 'visor' ? 'w-[min(64rem,calc(100vw-2rem))]' : ancho === 'amplio' ? 'w-[min(48rem,calc(100vw-2rem))]' : 'w-[min(32rem,calc(100vw-2rem))]'} rounded-xl p-0 shadow-xl backdrop:bg-slate-900/40`}
    >
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-3.5">
        <h2 className="text-base font-semibold text-slate-900">{titulo}</h2>
        <button type="button" onClick={alCerrar} aria-label="Cerrar" className="rounded-md px-2 text-lg leading-none text-slate-400 hover:bg-slate-100 hover:text-slate-600">×</button>
      </div>
      <div className="p-5">{abierto && children}</div>
    </dialog>
  )
}

export function Vacio({ children }: { children: ReactNode }) {
  return <p className="py-8 text-center text-sm text-slate-500">{children}</p>
}
