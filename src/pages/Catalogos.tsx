import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, type FormEvent } from 'react'
import { Aviso, Boton, Campo, Cargando, Dialogo, Encabezado, Insignia, Selector, Tarjeta, Vacio } from '../components/ui'
import { api, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import type { Catalogo } from '../lib/tipos'

/*
 * Catálogos: establecimientos (EESS), ocupaciones y equivalencias de nombres de EESS.
 * Editan SG, SSG y Organización (CATALOGOS:EDITAR); el resto solo ve.
 * Nada se borra: se desactiva y se puede reactivar.
 */

type Pestana = 'eess' | 'ocupaciones' | 'equivalencias'
type Equivalencia = { alias: string; establecimientoId?: number; establecimiento?: string | { id: number; nombre: string } }

export default function Catalogos() {
  const [pestana, setPestana] = useState<Pestana>('eess')
  const pestanas: { valor: Pestana; texto: string }[] = [
    { valor: 'eess', texto: 'Establecimientos' },
    { valor: 'ocupaciones', texto: 'Ocupaciones' },
    { valor: 'equivalencias', texto: 'Equivalencias de nombres' },
  ]
  return (
    <>
      <Encabezado
        titulo="Catálogos"
        descripcion="Listas que usan las fichas y la importación de la nómina. Nada se borra: se desactiva y se puede reactivar."
      />
      <div role="tablist" className="mb-4 flex flex-wrap gap-1">
        {pestanas.map((p) => (
          <button key={p.valor} role="tab" aria-selected={pestana === p.valor} onClick={() => setPestana(p.valor)}
            className={`rounded-md px-3 py-1.5 text-sm font-medium ${pestana === p.valor ? 'bg-marca-700 text-white' : 'text-slate-600 hover:bg-slate-200/60'}`}>
            {p.texto}
          </button>
        ))}
      </div>
      {pestana === 'eess' && <ListaCatalogo ruta="/api/establecimientos" clave="establecimientos" singular="establecimiento" conRis />}
      {pestana === 'ocupaciones' && <ListaCatalogo ruta="/api/ocupaciones" clave="ocupaciones" singular="ocupación" />}
      {pestana === 'equivalencias' && <Equivalencias />}
    </>
  )
}

function ListaCatalogo({ ruta, clave, singular, conRis = false }: { ruta: string; clave: string; singular: string; conRis?: boolean }) {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const puedeEditar = tiene('CATALOGOS:EDITAR')
  const [texto, setTexto] = useState('')
  const [verInactivos, setVerInactivos] = useState(false)
  const [editando, setEditando] = useState<Catalogo | 'nuevo' | null>(null)
  const [mensaje, setMensaje] = useState<{ tipo: 'error' | 'exito'; texto: string } | null>(null)

  const lista = useQuery({ queryKey: [clave, 'todos'], queryFn: () => api<Catalogo[]>(`${ruta}?soloActivos=false`) })
  const filtrados = useMemo(() => {
    const t = texto.trim().toUpperCase()
    return (lista.data ?? []).filter((c) => (verInactivos || c.activo) && (!t || c.nombre.includes(t) || (c.ris ?? '').toUpperCase().includes(t)))
  }, [lista.data, texto, verInactivos])

  function refrescar() {
    qc.invalidateQueries({ queryKey: [clave] })
  }

  const cambiarEstado = useMutation({
    mutationFn: (c: Catalogo) => c.activo ? api(`${ruta}/${c.id}`, { method: 'DELETE' }) : api(`${ruta}/${c.id}/activar`, { method: 'PATCH' }),
    onSuccess: (_r, c) => { setMensaje({ tipo: 'exito', texto: `${c.nombre} ${c.activo ? 'desactivado' : 'reactivado'}.` }); refrescar() },
    onError: (e) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) }),
  })

  return (
    <Tarjeta
      titulo={lista.data ? `${filtrados.length} ${singular === 'ocupación' ? 'ocupaciones' : 'establecimientos'}` : ''}
      accion={
        <div className="flex flex-wrap items-center gap-3">
          <input type="search" placeholder="Buscar" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar"
            className="w-52 rounded-lg border-0 px-3 py-1.5 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={verInactivos} onChange={(e) => setVerInactivos(e.target.checked)} className="rounded border-slate-300" />
            Ver desactivados
          </label>
          {puedeEditar && <Boton onClick={() => setEditando('nuevo')}>+ Nuevo</Boton>}
        </div>
      }
    >
      {mensaje && <div className="mb-4"><Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso></div>}
      {lista.isLoading && <Cargando />}
      {lista.error && <Aviso>{mensajeDeError(lista.error)}</Aviso>}
      {lista.data && filtrados.length === 0 && <Vacio>Sin resultados.</Vacio>}
      {filtrados.length > 0 && (
        <div className="-mx-5 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
              <tr>
                <th className="px-5 py-2">Nombre</th>
                {conRis && <th className="px-2 py-2">RIS</th>}
                <th className="px-2 py-2">Estado</th>
                <th className="px-5 py-2"><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtrados.map((c) => (
                <tr key={c.id} className={c.activo ? '' : 'text-slate-400'}>
                  <td className="px-5 py-2 font-medium">{c.nombre}</td>
                  {conRis && <td className="px-2 py-2">{c.ris ?? '—'}</td>}
                  <td className="px-2 py-2"><Insignia valor={c.activo ? 'ACTIVO' : 'DESACTIVADA'} /></td>
                  <td className="whitespace-nowrap px-5 py-2 text-right">
                    {puedeEditar && (
                      <div className="flex justify-end gap-1">
                        {c.activo && <Boton variante="fantasma" onClick={() => setEditando(c)}>Editar</Boton>}
                        <Boton variante="fantasma" className={c.activo ? 'text-red-700 hover:bg-red-50' : ''}
                          onClick={() => (!c.activo || confirm(`¿Desactivar «${c.nombre}»? Dejará de aparecer en las listas para elegir; los afiliados que ya lo tienen no cambian.`)) && cambiarEstado.mutate(c)}>
                          {c.activo ? 'Desactivar' : 'Reactivar'}
                        </Boton>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Dialogo abierto={editando !== null} titulo={editando && editando !== 'nuevo' ? `Editar ${singular}` : `Nuevo ${singular}`} alCerrar={() => setEditando(null)}>
        <FormularioCatalogo
          key={editando && editando !== 'nuevo' ? editando.id : 'nuevo'}
          ruta={ruta}
          conRis={conRis}
          existente={editando && editando !== 'nuevo' ? editando : null}
          alCerrar={() => setEditando(null)}
          alGuardar={(nombre, nuevo) => { setMensaje({ tipo: 'exito', texto: `${nombre} ${nuevo ? 'creado' : 'actualizado'}.` }); refrescar() }}
        />
      </Dialogo>
    </Tarjeta>
  )
}

function FormularioCatalogo({ ruta, conRis, existente, alCerrar, alGuardar }: {
  ruta: string
  conRis: boolean
  existente: Catalogo | null
  alCerrar: () => void
  alGuardar: (nombre: string, nuevo: boolean) => void
}) {
  const [nombre, setNombre] = useState(existente?.nombre ?? '')
  const [ris, setRis] = useState(existente?.ris ?? '')
  const [error, setError] = useState<string | null>(null)
  const guardar = useMutation({
    mutationFn: () => {
      const datos = conRis ? { nombre: nombre.trim(), ris: ris.trim() || null } : { nombre: nombre.trim() }
      return existente ? api<Catalogo>(`${ruta}/${existente.id}`, { method: 'PUT', body: datos }) : api<Catalogo>(ruta, { method: 'POST', body: datos })
    },
    onSuccess: (c) => { alGuardar(c?.nombre ?? nombre.trim().toUpperCase(), !existente); alCerrar() },
    onError: (e) => setError(mensajeDeError(e)),
  })
  function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    guardar.mutate()
  }
  return (
    <form onSubmit={enviar} className="space-y-4">
      {error && <Aviso>{error}</Aviso>}
      <Campo etiqueta="Nombre" name="nombre" maxLength={120} value={nombre} onChange={(e) => setNombre(e.target.value)} ayuda="Se guarda en mayúsculas, como en el catálogo oficial." />
      {conRis && <Campo etiqueta="RIS (opcional)" name="ris" maxLength={60} value={ris} onChange={(e) => setRis(e.target.value)} />}
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton type="submit" cargando={guardar.isPending} disabled={!nombre.trim()}>Guardar</Boton>
      </div>
    </form>
  )
}

function nombreDe(e: Equivalencia, eess: Catalogo[]): string {
  if (typeof e.establecimiento === 'string') return e.establecimiento
  if (e.establecimiento) return e.establecimiento.nombre
  return eess.find((x) => x.id === e.establecimientoId)?.nombre ?? '—'
}

function Equivalencias() {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const puedeEditar = tiene('CATALOGOS:EDITAR')
  const [alias, setAlias] = useState('')
  const [eessId, setEessId] = useState('')
  const [mensaje, setMensaje] = useState<{ tipo: 'error' | 'exito'; texto: string } | null>(null)

  const lista = useQuery({ queryKey: ['equivalencias'], queryFn: () => api<Equivalencia[]>('/api/establecimientos/equivalencias') })
  const eess = useQuery({ queryKey: ['establecimientos'], queryFn: () => api<Catalogo[]>('/api/establecimientos'), staleTime: 300_000 })

  const crear = useMutation({
    mutationFn: () => api('/api/establecimientos/equivalencias', { method: 'POST', body: { alias: alias.trim(), establecimientoId: Number(eessId) } }),
    onSuccess: () => {
      setMensaje({ tipo: 'exito', texto: `Equivalencia agregada: «${alias.trim().toUpperCase()}» se reconocerá en la importación.` })
      setAlias('')
      setEessId('')
      qc.invalidateQueries({ queryKey: ['equivalencias'] })
    },
    onError: (e) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) }),
  })
  const quitar = useMutation({
    mutationFn: (a: string) => api(`/api/establecimientos/equivalencias?alias=${encodeURIComponent(a)}`, { method: 'DELETE' }),
    onSuccess: () => { setMensaje({ tipo: 'exito', texto: 'Equivalencia quitada.' }); qc.invalidateQueries({ queryKey: ['equivalencias'] }) },
    onError: (e) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) }),
  })

  return (
    <Tarjeta titulo="Equivalencias de nombres de establecimientos">
      <p className="mb-4 text-sm text-slate-600">
        Cuando la nómina escribe un establecimiento con otro nombre (por ejemplo «C.M.I ANCON»), aquí se indica a qué establecimiento oficial corresponde.
        Así la importación lo reconoce. Agrega solo las equivalencias aprobadas por la directiva.
      </p>
      {mensaje && <div className="mb-4"><Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso></div>}
      {puedeEditar && (
        <form onSubmit={(e) => { e.preventDefault(); setMensaje(null); crear.mutate() }} className="mb-6 grid items-end gap-3 rounded-lg bg-slate-50 p-4 ring-1 ring-slate-200 sm:grid-cols-[1fr_1fr_auto]">
          <Campo etiqueta="Nombre como viene en la nómina" name="alias" maxLength={120} value={alias} onChange={(e) => setAlias(e.target.value)} />
          <Selector etiqueta="Establecimiento oficial" name="eess" value={eessId} onChange={(e) => setEessId(e.target.value)}>
            <option value="">Elige…</option>
            {(eess.data ?? []).map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
          </Selector>
          <Boton type="submit" cargando={crear.isPending} disabled={!alias.trim() || !eessId}>Agregar</Boton>
        </form>
      )}
      {lista.isLoading && <Cargando />}
      {lista.error && <Aviso>{mensajeDeError(lista.error)}</Aviso>}
      {lista.data?.length === 0 && <Vacio>Todavía no hay equivalencias.</Vacio>}
      {!!lista.data?.length && (
        <div className="-mx-5 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
              <tr><th className="px-5 py-2">En la nómina</th><th className="px-2 py-2">Establecimiento oficial</th><th className="px-5 py-2"><span className="sr-only">Acciones</span></th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lista.data.map((e) => (
                <tr key={e.alias}>
                  <td className="px-5 py-2 font-medium">{e.alias}</td>
                  <td className="px-2 py-2">→ {nombreDe(e, eess.data ?? [])}</td>
                  <td className="px-5 py-2 text-right">
                    {puedeEditar && (
                      <Boton variante="fantasma" className="text-red-700 hover:bg-red-50"
                        onClick={() => confirm(`¿Quitar la equivalencia «${e.alias}»?`) && quitar.mutate(e.alias)}>Quitar</Boton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Tarjeta>
  )
}
