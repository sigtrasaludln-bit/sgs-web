/*
 * Categorías de Tesorería (solo la Secretaría General): crear, describir («¿para qué sirve?»), corregir el nombre
 * mientras no tenga movimientos, desactivar y reactivar. No se borran: los movimientos antiguos las usan.
 * «Cuotas por planilla» está protegida porque la conciliación DIRIS depende de ella.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { api, mensajeDeError } from '../lib/api'
import type { Categoria, TipoMovimiento } from '../lib/tipos'
import { useMensaje } from './Toasts'
import { Aviso, Boton, Cargando, Dialogo } from './ui'

/** Sugerencias para empezar (la SG decide cuáles crear). */
const SUGERENCIAS: Record<TipoMovimiento, [string, string][]> = {
  INGRESO: [
    ['Aportes extraordinarios', 'Aportes extra acordados en asamblea (código 62) para un fin específico.'],
    ['Actividades pro fondos', 'Rifas, polladas y venta de boletas.'],
    ['Donaciones y apoyos recibidos', 'Apoyos de la federación o de instituciones.'],
  ],
  EGRESO: [
    ['Defensa legal y laboral', 'Abogados, notaría y trámites por casos de afiliados.'],
    ['Apoyo social', 'Ayuda por salud, fallecimiento o emergencias de afiliados.'],
    ['Cuotas a federación y confederación', 'Cuotas a FENTRASSALUD, CTE o CTP.'],
    ['Comisiones y gastos bancarios', 'Mantenimiento de la cuenta BBVA e ITF.'],
    ['Capacitaciones, asambleas y eventos', 'Cursos, asambleas, Día del Trabajador y aniversario.'],
    ['Servicios y tecnología', 'Telefonía, internet y la página web del sindicato.'],
  ],
}
const MAX_DESC = 150
const normalizar = (s: string) => s.trim().replace(/\s+/g, ' ').toUpperCase()
const sinTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '')
const mismo = (a: string, b: string) => sinTildes(normalizar(a)) === sinTildes(normalizar(b))

export default function CategoriasTesoreria({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  return (
    <Dialogo abierto={abierto} titulo="Categorías de Tesorería" alCerrar={alCerrar} ancho="amplio">
      {abierto && <Contenido />}
    </Dialogo>
  )
}

function Contenido() {
  const qc = useQueryClient()
  const setMensaje = useMensaje()
  const lista = useQuery({ queryKey: ['categorias'], queryFn: () => api<Categoria[]>('/api/tesoreria/categorias') })
  const [tipo, setTipo] = useState<TipoMovimiento>('EGRESO')
  const [nombre, setNombre] = useState('')
  const [descripcion, setDescripcion] = useState('')
  const [recien, setRecien] = useState<number | null>(null)
  const [confirmar, setConfirmar] = useState<number | null>(null)
  const [editando, setEditando] = useState<Categoria | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refrescar = () => {
    qc.invalidateQueries({ queryKey: ['categorias'] })
    qc.invalidateQueries({ queryKey: ['movimientos'] })
  }
  const alFallar = (e: unknown) => setError(mensajeDeError(e))

  const crear = useMutation({
    mutationFn: () => api<Categoria>('/api/tesoreria/categorias', { method: 'POST', body: { tipo, nombre: nombre.trim(), descripcion: descripcion.trim() || null } }),
    onSuccess: (c) => {
      setMensaje({ tipo: 'exito', texto: `Categoría «${c.nombre}» creada. Ya aparece al registrar movimientos.` })
      setRecien(c.id); setNombre(''); setDescripcion(''); setError(null); refrescar()
    },
    onError: alFallar,
  })
  const activar = useMutation({
    mutationFn: ({ c, activo }: { c: Categoria; activo: boolean }) => api<Categoria>(`/api/tesoreria/categorias/${c.id}/${activo ? 'activar' : 'desactivar'}`, { method: 'PATCH' }),
    onSuccess: (c) => { setMensaje({ tipo: 'exito', texto: `«${c.nombre}» ${c.activo ? 'reactivada' : 'desactivada'}.` }); setConfirmar(null); setError(null); refrescar() },
    onError: alFallar,
  })
  // Egresos que toda la directiva puede registrar como gasto operativo (movilidad, alimentación…)
  const marcarGasto = useMutation({
    mutationFn: (c: Categoria) => api<Categoria>(`/api/tesoreria/categorias/${c.id}/gasto-personal`, { method: 'PATCH', body: { gastoPersonal: !c.gastoPersonal } }),
    onSuccess: (c) => { setMensaje({ tipo: 'exito', texto: c.gastoPersonal ? `«${c.nombre}»: toda la directiva puede registrarla como gasto operativo.` : `«${c.nombre}» ya no es gasto del personal: solo Economía la registra.` }); setError(null); refrescar() },
    onError: alFallar,
  })
  const editar = useMutation({
    mutationFn: (e: { c: Categoria; nombre: string; descripcion: string }) =>
      api<Categoria>(`/api/tesoreria/categorias/${e.c.id}`, { method: 'PUT', body: { nombre: e.nombre.trim(), descripcion: e.descripcion.trim() || null } }),
    onSuccess: (c) => { setMensaje({ tipo: 'exito', texto: `«${c.nombre}» actualizada.` }); setEditando(null); setError(null); refrescar() },
    onError: alFallar,
  })

  const todas = lista.data ?? []
  const duplicada = nombre.trim() ? todas.find((c) => c.tipo === tipo && mismo(c.nombre, nombre)) : undefined
  const listo = normalizar(nombre).length >= 3 && !duplicada
  const delTipo = (t: TipoMovimiento) => todas.filter((c) => c.tipo === t)
    .sort((a, b) => Number(b.activo) - Number(a.activo) || a.nombre.localeCompare(b.nombre, 'es'))

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (listo) crear.mutate()
  }

  if (lista.isLoading) return <Cargando />
  if (lista.error) return <Aviso>{mensajeDeError(lista.error)}</Aviso>
  return (
    <div className="space-y-5">
      {error && <Aviso>{error}</Aviso>}

      <form onSubmit={enviar} className="rounded-xl bg-slate-50 p-4 ring-1 ring-slate-200">
        <p className="text-sm font-semibold text-slate-900">Nueva categoría</p>
        <div className="mt-3 grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)_auto] sm:items-end">
          <div>
            <span className="mb-1 block text-sm font-medium text-slate-700">Tipo</span>
            <div className="inline-flex rounded-lg bg-slate-200 p-0.5" role="group" aria-label="Tipo">
              {([['INGRESO', 'Ingreso', 'text-emerald-700'], ['EGRESO', 'Egreso', 'text-rose-700']] as const).map(([t, texto, color]) => (
                <button key={t} type="button" aria-pressed={tipo === t} onClick={() => setTipo(t)}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium ${tipo === t ? `bg-white shadow-sm ${color}` : 'text-slate-600'}`}>{texto}</button>
              ))}
            </div>
          </div>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Nombre</span>
            <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} placeholder="Ej.: Capacitaciones y talleres"
              className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
          </label>
          <Boton type="submit" disabled={!listo} cargando={crear.isPending}>+ Crear</Boton>
        </div>
        <p className={`mt-1.5 text-xs ${duplicada ? 'text-red-700' : 'text-slate-500'}`}>
          {duplicada
            ? duplicada.activo ? `Ya existe «${duplicada.nombre}» en ${tipo === 'INGRESO' ? 'ingresos' : 'egresos'}.` : `Existe «${duplicada.nombre}» pero está desactivada: puedes reactivarla en la lista.`
            : nombre.trim() ? <>Se guardará como <b className="text-slate-900">{normalizar(nombre)}</b> en {tipo === 'INGRESO' ? 'ingresos' : 'egresos'}.</>
              : 'Se guarda en mayúsculas. No se puede repetir un nombre del mismo tipo.'}
        </p>
        <label className="mt-3 block">
          <span className="mb-1 flex justify-between text-sm font-medium text-slate-700">
            <span>¿Para qué sirve? <span className="font-normal text-slate-400">(opcional, ayuda a Economía a elegir bien)</span></span>
            <span className="tabular font-normal text-slate-400">{descripcion.length} / {MAX_DESC}</span>
          </span>
          <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} maxLength={MAX_DESC} rows={2}
            placeholder="Ej.: Cursos, asambleas, Día del Trabajador y aniversario del sindicato"
            className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs text-slate-500">Sugerencias:</span>
          {SUGERENCIAS[tipo].map(([n, d]) => {
            const usada = todas.some((c) => c.tipo === tipo && mismo(c.nombre, n))
            return (
              <button key={n} type="button" disabled={usada} title={d} onClick={() => { setNombre(n); setDescripcion(d) }}
                className="rounded-full border border-dashed border-slate-400 bg-white px-2.5 py-1 text-xs text-slate-700 hover:border-solid hover:border-marca-600 hover:text-marca-700 disabled:opacity-40 disabled:line-through">
                + {n}
              </button>
            )
          })}
        </div>
      </form>

      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_15rem]">
        <div className="space-y-5">
          {(['INGRESO', 'EGRESO'] as const).map((t) => (
            <div key={t}>
              <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-600">
                <i className={`size-2 rounded-full ${t === 'INGRESO' ? 'bg-emerald-500' : 'bg-red-500'}`} />{t === 'INGRESO' ? 'Ingresos' : 'Egresos'}
              </h3>
              <ul className="mt-2 divide-y divide-slate-100 rounded-lg ring-1 ring-slate-200">
                {delTipo(t).map((c) => (
                  <li key={c.id} className={`px-3 py-2.5 ${c.id === recien ? 'bg-emerald-50' : ''}`}>
                    <div className="min-w-0">
                      {editando?.id === c.id ? (
                        <Edicion c={c} guardando={editar.isPending} alCancelar={() => setEditando(null)}
                          alGuardar={(n, d) => editar.mutate({ c, nombre: n, descripcion: d })} />
                      ) : <>
                        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <span className={`text-sm font-medium ${c.activo ? 'text-slate-900' : 'text-slate-400 line-through'}`}>{c.nombre}</span>
                          {c.gastoPersonal && <span className="whitespace-nowrap rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-800 ring-1 ring-amber-200" title="Toda la directiva puede registrarla en «Mis gastos»">GASTO DEL PERSONAL</span>}
                        </p>
                        {c.descripcion && <p className="mt-0.5 text-xs text-slate-600">{c.descripcion}</p>}
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {c.movimientos ? `${c.movimientos} movimiento${c.movimientos === 1 ? '' : 's'} · el nombre ya no se cambia` : 'Sin movimientos aún'}
                        </p>
                        {confirmar === c.id && (
                          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-lg bg-red-50 px-2.5 py-2 text-xs text-red-900">
                            ¿Desactivar? Ya no aparecerá al registrar un movimiento.
                            <Boton variante="peligro" className="!px-2.5 !py-1 !text-xs" cargando={activar.isPending} onClick={() => activar.mutate({ c, activo: false })}>Sí, desactivar</Boton>
                            <Boton variante="secundario" className="!px-2.5 !py-1 !text-xs" onClick={() => setConfirmar(null)}>Cancelar</Boton>
                          </div>
                        )}
                      </>}
                    </div>
                    {editando?.id !== c.id && confirmar !== c.id && (
                      <div className="-ml-1.5 mt-1.5 flex flex-wrap items-center gap-1">
                        {c.id === recien && <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">NUEVA</span>}
                        {c.esCuotaPlanilla ? (
                          <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700" title="La conciliación DIRIS depende de ella">🔒 PROTEGIDA</span>
                        ) : c.activo ? <>
                          <button type="button" onClick={() => setEditando(c)} className="rounded-md px-1.5 py-1 text-xs font-semibold text-marca-700 hover:bg-marca-50">
                            {c.movimientos ? (c.descripcion ? 'Editar descripción' : '+ Para qué sirve') : 'Editar'}
                          </button>
                          {c.tipo === 'EGRESO' && (
                            <button type="button" disabled={marcarGasto.isPending} onClick={() => marcarGasto.mutate(c)}
                              title={c.gastoPersonal ? 'Solo Economía podrá registrarla' : 'Toda la directiva podrá registrarla como gasto operativo'}
                              className="rounded-md px-1.5 py-1 text-xs font-semibold text-amber-800 hover:bg-amber-50 disabled:opacity-50">
                              {c.gastoPersonal ? 'Quitar de gastos del personal' : 'Gasto del personal'}
                            </button>
                          )}
                          <button type="button" onClick={() => setConfirmar(c.id)} className="rounded-md px-1.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-50">Desactivar</button>
                        </> : <>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">INACTIVA</span>
                          <button type="button" onClick={() => activar.mutate({ c, activo: true })} className="rounded-md px-1.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50">Reactivar</button>
                        </>}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-slate-600">Así se ve en «Nuevo movimiento»</p>
          <div className="overflow-hidden rounded-lg bg-white text-xs shadow-md ring-1 ring-slate-300">
            <p className="bg-blue-700 px-2.5 py-1.5 text-white">Elige…</p>
            {(['INGRESO', 'EGRESO'] as const).map((t) => (
              <div key={t} className="pb-1">
                <p className="px-2.5 pt-1.5 font-bold text-slate-900">{t === 'INGRESO' ? 'Ingresos' : 'Egresos'}</p>
                {todas.filter((c) => c.tipo === t && c.activo).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map((c) => (
                  <p key={c.id} className={`py-0.5 pl-5 pr-2 ${c.id === recien ? 'bg-emerald-50 font-semibold text-emerald-700' : 'text-slate-700'}`}>{c.nombre}{c.id === recien ? ' ✨' : ''}</p>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="text-xs leading-relaxed text-slate-500">
        Las categorías no se borran: los movimientos antiguos las usan. Una desactivada ya no aparece al registrar, pero sigue en los reportes,
        el tablero y la auditoría. El nombre solo se corrige mientras no tenga movimientos; la descripción, siempre.
        «Cuotas por planilla» está protegida porque la conciliación DIRIS depende de ella.
      </p>
    </div>
  )
}

function Edicion({ c, guardando, alGuardar, alCancelar }: { c: Categoria; guardando: boolean; alGuardar: (nombre: string, descripcion: string) => void; alCancelar: () => void }) {
  const [nombre, setNombre] = useState(c.nombre)
  const [descripcion, setDescripcion] = useState(c.descripcion ?? '')
  const soloDescripcion = c.movimientos > 0
  return (
    <div className="grid gap-1.5">
      <input value={nombre} onChange={(e) => setNombre(e.target.value)} maxLength={80} disabled={soloDescripcion} aria-label="Nombre"
        title={soloDescripcion ? 'Ya tiene movimientos: el nombre no se cambia' : undefined}
        className="block w-full rounded-md border-0 px-2.5 py-1.5 text-xs shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600 disabled:bg-slate-50 disabled:text-slate-500" />
      <textarea value={descripcion} onChange={(e) => setDescripcion(e.target.value)} maxLength={MAX_DESC} rows={2} placeholder="¿Para qué sirve?" aria-label="Para qué sirve"
        className="block w-full rounded-md border-0 px-2.5 py-1.5 text-xs shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
      <div className="flex gap-1.5">
        <Boton className="!px-2.5 !py-1 !text-xs" cargando={guardando} disabled={normalizar(nombre).length < 3} onClick={() => alGuardar(nombre, descripcion)}>Guardar</Boton>
        <Boton variante="secundario" className="!px-2.5 !py-1 !text-xs" onClick={alCancelar}>Cancelar</Boton>
      </div>
    </div>
  )
}
