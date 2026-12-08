import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { TextoEnriquecido } from '../components/TextoEnriquecido'
import { Aviso, Boton, Campo, Cargando, Dialogo, Encabezado, Insignia, Tarjeta, Vacio } from '../components/ui'
import { api, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fechaHora } from '../lib/formato'

type Comunicado = {
  id: number
  titulo: string
  resumen: string | null
  contenido: string
  estado: 'BORRADOR' | 'PUBLICADO' | 'ARCHIVADO'
  fijado: boolean
  publicadoEn: string | null
  creadoEn: string
  actualizadoEn: string
}

/** Redacción y publicación de comunicados para la web pública (Actas y Archivo, SG y SSG). */
export default function Comunicados() {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const puedeEditar = tiene('COMUNICADOS:EDITAR')
  const [editando, setEditando] = useState<Comunicado | 'nuevo' | null>(null)
  const [viendo, setViendo] = useState<Comunicado | null>(null)
  const [mensaje, setMensaje] = useState<{ tipo: 'error' | 'exito'; texto: string } | null>(null)
  const lista = useQuery({ queryKey: ['comunicados'], queryFn: () => api<Comunicado[]>('/api/comunicados') })
  const refrescar = () => qc.invalidateQueries({ queryKey: ['comunicados'] })

  const accion = useMutation({
    mutationFn: ({ c, que }: { c: Comunicado; que: 'publicar' | 'archivar' | 'eliminar' }) =>
      que === 'eliminar' ? api(`/api/comunicados/${c.id}`, { method: 'DELETE' }) : api(`/api/comunicados/${c.id}/${que}`, { method: 'PATCH' }),
    onSuccess: (_r, { c, que }) => {
      setMensaje({ tipo: 'exito', texto: { publicar: `«${c.titulo}» publicado en la web.`, archivar: `«${c.titulo}» retirado de la web.`, eliminar: 'Borrador eliminado.' }[que] })
      refrescar()
    },
    onError: (e) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) }),
  })

  return (
    <>
      <Encabezado
        titulo="Comunicados"
        descripcion="Se redactan como borrador y aparecen en la página pública solo al publicarlos. Lo publicado no se borra: se archiva."
        acciones={puedeEditar && <Boton onClick={() => setEditando('nuevo')}>+ Nuevo comunicado</Boton>}
      />
      {mensaje && <div className="mb-4"><Aviso tipo={mensaje.tipo}>{mensaje.texto}</Aviso></div>}
      <Tarjeta>
        {lista.isLoading && <Cargando />}
        {lista.error && <Aviso>{mensajeDeError(lista.error)}</Aviso>}
        {lista.data?.length === 0 && <Vacio>Todavía no hay comunicados.</Vacio>}
        {!!lista.data?.length && (
          <ul className="-my-5 divide-y divide-slate-100">
            {lista.data.map((c) => (
              <li key={c.id} className="flex flex-wrap items-start justify-between gap-3 py-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <button onClick={() => setViendo(c)} className="text-left font-medium text-slate-900 hover:text-marca-700">{c.titulo}</button>
                    <Insignia valor={c.estado} />
                    {c.fijado && <span className="text-xs font-medium text-marca-700">📌 Fijado</span>}
                  </div>
                  {c.resumen && <p className="mt-1 text-sm text-slate-600">{c.resumen}</p>}
                  <p className="mt-1 text-xs text-slate-400">
                    {c.publicadoEn ? `Publicado ${fechaHora(c.publicadoEn)}` : `Creado ${fechaHora(c.creadoEn)}`} · Última edición {fechaHora(c.actualizadoEn)}
                  </p>
                </div>
                {puedeEditar && (
                  <div className="flex gap-1">
                    <Boton variante="fantasma" onClick={() => setEditando(c)}>Editar</Boton>
                    {c.estado !== 'PUBLICADO' && (
                      <Boton variante="fantasma" onClick={() => confirm(`¿Publicar «${c.titulo}» en la página pública?`) && accion.mutate({ c, que: 'publicar' })}>
                        {c.estado === 'ARCHIVADO' ? 'Volver a publicar' : 'Publicar'}
                      </Boton>
                    )}
                    {c.estado === 'PUBLICADO' && <Boton variante="fantasma" onClick={() => accion.mutate({ c, que: 'archivar' })}>Archivar</Boton>}
                    {c.estado === 'BORRADOR' && (
                      <Boton variante="fantasma" className="text-red-700 hover:bg-red-50" onClick={() => confirm('¿Eliminar este borrador?') && accion.mutate({ c, que: 'eliminar' })}>Eliminar</Boton>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>

      <Dialogo abierto={editando !== null} titulo={editando && editando !== 'nuevo' ? 'Editar comunicado' : 'Nuevo comunicado'} alCerrar={() => setEditando(null)} ancho="amplio">
        <FormularioComunicado
          key={editando && editando !== 'nuevo' ? editando.id : 'nuevo'}
          existente={editando && editando !== 'nuevo' ? editando : null}
          alCerrar={() => setEditando(null)}
          alGuardar={(texto) => { setMensaje({ tipo: 'exito', texto }); refrescar() }}
        />
      </Dialogo>

      <Dialogo abierto={viendo !== null} titulo={viendo?.titulo ?? ''} alCerrar={() => setViendo(null)} ancho="amplio">
        {viendo && (
          <div className="space-y-3">
            {viendo.resumen && <p className="font-medium text-slate-700">{viendo.resumen}</p>}
            <TextoEnriquecido texto={viendo.contenido} />
          </div>
        )}
      </Dialogo>
    </>
  )
}

function FormularioComunicado({ existente, alCerrar, alGuardar }: { existente: Comunicado | null; alCerrar: () => void; alGuardar: (texto: string) => void }) {
  const [titulo, setTitulo] = useState(existente?.titulo ?? '')
  const [resumen, setResumen] = useState(existente?.resumen ?? '')
  const [contenido, setContenido] = useState(existente?.contenido ?? '')
  const [fijado, setFijado] = useState(existente?.fijado ?? false)
  const [vista, setVista] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const guardar = useMutation({
    mutationFn: () => {
      const datos = { titulo: titulo.trim(), resumen: resumen.trim() || null, contenido, fijado }
      return existente ? api(`/api/comunicados/${existente.id}`, { method: 'PUT', body: datos }) : api('/api/comunicados', { method: 'POST', body: datos })
    },
    onSuccess: () => {
      alGuardar(existente?.estado === 'PUBLICADO' ? 'Cambios guardados: ya se ven en la página pública.' : 'Guardado como borrador. Publícalo cuando esté listo.')
      alCerrar()
    },
    onError: (e) => setError(mensajeDeError(e)),
  })

  function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    guardar.mutate()
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {existente?.estado === 'PUBLICADO' && <Aviso tipo="info">Este comunicado está publicado: los cambios se verán de inmediato en la página pública.</Aviso>}
      {error && <Aviso>{error}</Aviso>}
      <Campo etiqueta="Título" name="titulo" maxLength={200} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      <Campo etiqueta="Resumen (opcional)" name="resumen" maxLength={300} value={resumen} onChange={(e) => setResumen(e.target.value)} ayuda="Una o dos líneas que se muestran en la lista de la web." />
      <div>
        <div className="mb-1 flex items-center justify-between">
          <label htmlFor="contenido" className="text-sm font-medium text-slate-700">Contenido</label>
          <button type="button" onClick={() => setVista((v) => !v)} className="text-xs font-medium text-marca-700 hover:underline">{vista ? 'Editar' : 'Vista previa'}</button>
        </div>
        {vista ? (
          <div className="min-h-48 rounded-lg p-3 ring-1 ring-slate-200"><TextoEnriquecido texto={contenido || '(vacío)'} /></div>
        ) : (
          <textarea id="contenido" rows={12} maxLength={20000} value={contenido} onChange={(e) => setContenido(e.target.value)}
            className="block w-full rounded-lg border-0 px-3 py-2 font-mono text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
        )}
        <p className="mt-1 text-xs text-slate-500">Deja una línea en blanco entre párrafos. Formato: **negrita**, *cursiva*, listas con «- » y enlaces [texto](https://…).</p>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={fijado} onChange={(e) => setFijado(e.target.checked)} className="rounded border-slate-300" />
        Fijar al inicio de la página pública
      </label>
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton type="submit" cargando={guardar.isPending} disabled={!titulo.trim() || !contenido.trim()}>Guardar</Boton>
      </div>
    </form>
  )
}
