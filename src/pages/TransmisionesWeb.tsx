import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Aviso, Boton, Campo, Cargando, Dialogo, Encabezado, Tarjeta, Vacio } from '../components/ui'
import { useMensaje } from '../components/Toasts'
import { api, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fechaHora } from '../lib/formato'
import { idYoutube } from '../sitio/beneficios/datos'
import CintaEnVivo from '../sitio/envivo/CintaEnVivo'
import SeccionEnVivo from '../sitio/envivo/SeccionEnVivo'
import { estadoEn, fechaTransmision, miniatura, urlYoutube, useReloj, type EstadoTransmision, type Transmision, type TransmisionesPublicas } from '../sitio/envivo/datos'

type TransmisionPanel = Transmision & { visible: boolean; actualizadoEn: string }

const OCHO_HORAS = 8 * 3600_000
const TREINTA_DIAS = 30 * 24 * 3600_000

const ESTILO_ESTADO: Record<EstadoTransmision, [string, string]> = {
  PROGRAMADA: ['Programada', 'bg-amber-50 text-amber-800 ring-amber-600/20'],
  EN_VIVO: ['🔴 En vivo', 'bg-red-50 text-red-700 ring-red-600/20'],
  TERMINADA: ['Terminada', 'bg-slate-100 text-slate-600 ring-slate-500/20'],
}

/** Lo mismo que arma el servidor para la portada, con las visibles, para la vista previa. */
function armarPublicas(lista: TransmisionPanel[], ahora: number): TransmisionesPublicas {
  const visibles = lista.filter((t) => t.visible).map((t) => ({ ...t, estado: estadoEn(t, ahora) })).sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))
  const enVivo = visibles.filter((t) => t.estado === 'EN_VIVO').reverse()
  const programadas = visibles.filter((t) => t.estado === 'PROGRAMADA')
  const actual = enVivo[0] ?? programadas.find((t) => Date.parse(t.inicio) - ahora < TREINTA_DIAS) ?? null
  const fin = (t: Transmision) => (t.finEn ? Date.parse(t.finEn) : Date.parse(t.inicio) + OCHO_HORAS)
  return {
    ahora: new Date(ahora).toISOString(), actual,
    proximas: programadas.filter((t) => t !== actual).slice(0, 4),
    anteriores: visibles.filter((t) => t.estado === 'TERMINADA').sort((a, b) => fin(b) - fin(a)).slice(0, 6),
  }
}

/** «2026-12-20T10:00» (hora de Lima) para el campo de fecha y hora. Perú no cambia de hora en el año: siempre UTC−5. */
function aCampoLima(iso: string): string {
  return new Date(Date.parse(iso) - 5 * 3600_000).toISOString().slice(0, 16)
}

/** Transmisiones en vivo de la página pública (YouTube): se programan aquí y la web cambia sola a la hora indicada. */
export default function TransmisionesWeb() {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const setMensaje = useMensaje()
  const puedeEditar = tiene('COMUNICADOS:EDITAR')
  const ahora = useReloj(30_000)
  const [editando, setEditando] = useState<TransmisionPanel | 'nueva' | null>(null)
  const [eliminando, setEliminando] = useState<TransmisionPanel | null>(null)
  const lista = useQuery({ queryKey: ['transmisiones-web'], queryFn: () => api<TransmisionPanel[]>('/api/transmisiones'), refetchInterval: 60_000 })
  const refrescar = () => {
    qc.invalidateQueries({ queryKey: ['transmisiones-web'] })
    qc.invalidateQueries({ queryKey: ['publico-transmisiones'] })
  }
  const alFallar = (e: unknown) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) })

  const accion = useMutation({
    mutationFn: ({ t, que }: { t: TransmisionPanel; que: 'terminar' | 'reanudar' }) => api(`/api/transmisiones/${t.id}/${que}`, { method: 'PATCH' }),
    onSuccess: (_r, { t, que }) => {
      setMensaje({ tipo: 'exito', texto: que === 'terminar' ? `«${t.titulo}» terminó: la grabación queda en la web.` : `«${t.titulo}» vuelve a estar en vivo.` })
      refrescar()
    },
    onError: alFallar,
  })
  const visibilidad = useMutation({
    mutationFn: (t: TransmisionPanel) => api(`/api/transmisiones/${t.id}`, {
      method: 'PUT', body: { titulo: t.titulo, descripcion: t.descripcion, videoYoutube: t.videoYoutube, inicio: t.inicio, visible: !t.visible },
    }),
    onSuccess: (_r, t) => { setMensaje({ tipo: 'exito', texto: t.visible ? `«${t.titulo}» ya no se muestra en la web.` : `«${t.titulo}» vuelve a mostrarse en la web.` }); refrescar() },
    onError: alFallar,
  })
  const eliminar = useMutation({
    mutationFn: (t: TransmisionPanel) => api(`/api/transmisiones/${t.id}`, { method: 'DELETE' }),
    onSuccess: (_r, t) => { setMensaje({ tipo: 'exito', texto: `«${t.titulo}» se eliminó de la web (el video sigue en YouTube).` }); setEliminando(null); refrescar() },
    onError: alFallar,
  })

  const datos = lista.data ?? []
  const publicas = armarPublicas(datos, ahora)

  return (
    <>
      <Encabezado titulo="Web: Transmisiones en vivo"
        descripcion="Programa el en vivo de YouTube y la página pública lo anuncia, lo muestra a la hora indicada y luego deja la grabación."
        acciones={puedeEditar && <Boton onClick={() => setEditando('nueva')}>+ Programar transmisión</Boton>} />

      {lista.isLoading && <Cargando />}
      {lista.error && <Aviso>{mensajeDeError(lista.error)}</Aviso>}
      {lista.data && (
        <div className="space-y-6">
          <Tarjeta titulo="Transmisiones">
            {datos.length === 0 ? <Vacio>Aún no hay transmisiones. Pulsa «Programar transmisión» cuando tengas el enlace de YouTube.</Vacio> : (
              <ul className="-my-5 divide-y divide-slate-100">
                {datos.map((t) => {
                  const estado = estadoEn(t, ahora)
                  const [texto, clase] = ESTILO_ESTADO[estado]
                  const puedeReanudar = !!t.finEn && ahora < Date.parse(t.inicio) + OCHO_HORAS
                  return (
                    <li key={t.id} className={`flex flex-wrap items-center gap-3 py-4 ${t.visible ? '' : 'opacity-60'}`}>
                      <img src={miniatura(t.videoYoutube)} alt="" className="aspect-video w-24 flex-none rounded-md bg-slate-200 object-cover" loading="lazy" />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <b className="font-medium text-slate-900">{t.titulo}</b>
                          <span className={`rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${clase}`}>{texto}</span>
                          {!t.visible && <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/20">Oculta</span>}
                        </div>
                        <p className="mt-0.5 text-xs text-slate-500">
                          <span className="inline-block first-letter:uppercase">{fechaTransmision(t.inicio)}</span>
                          {' · '}<a href={urlYoutube(t.videoYoutube)} target="_blank" rel="noopener noreferrer" className="text-marca-700 hover:underline">Ver en YouTube ↗</a>
                          {' · '}Última edición {fechaHora(t.actualizadoEn)}
                        </p>
                      </div>
                      {puedeEditar && (
                        <div className="flex flex-wrap items-center gap-1">
                          {estado === 'EN_VIVO' && <Boton variante="peligro" cargando={accion.isPending} onClick={() => accion.mutate({ t, que: 'terminar' })}>Terminar</Boton>}
                          {puedeReanudar && <Boton variante="fantasma" onClick={() => accion.mutate({ t, que: 'reanudar' })}>Reanudar</Boton>}
                          <Boton variante="fantasma" onClick={() => visibilidad.mutate(t)}>{t.visible ? 'Ocultar' : 'Mostrar'}</Boton>
                          <Boton variante="fantasma" onClick={() => setEliminando(t)}>Eliminar</Boton>
                          <Boton variante="secundario" onClick={() => setEditando(t)}>Editar</Boton>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
            )}
          </Tarjeta>

          <Tarjeta titulo="Así se ve en la página pública">
            {publicas.actual || publicas.anteriores.length ? (
              <div className="-mx-5 -my-5 overflow-hidden rounded-b-xl">
                <CintaEnVivo datos={publicas} />
                <SeccionEnVivo datos={publicas} vista />
              </div>
            ) : <Aviso tipo="info">Ahora mismo no hay nada que mostrar: la cinta y la sección «En vivo» no aparecen en la web.</Aviso>}
          </Tarjeta>

          <Tarjeta titulo="Cómo transmitir">
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
              <li>Programa el en vivo en <b>YouTube Studio</b> (Crear → Emitir en vivo → Programar) o en <b>StreamYard</b> con destino YouTube.</li>
              <li>Copia el enlace de la transmisión (por ejemplo <code className="rounded bg-slate-100 px-1">youtube.com/live/…</code>) y pégalo aquí con la fecha y hora.</li>
              <li>La web anuncia la transmisión con la cinta y la cuenta regresiva, y a la hora indicada muestra el video en vivo.</li>
              <li>Al terminar pulsa <b>Terminar</b> (si lo olvidas, termina sola 8 horas después). La grabación queda en «Transmisiones anteriores».</li>
            </ol>
            <p className="mt-3 text-xs text-slate-500">Para que el video se vea dentro de la web, en YouTube Studio la transmisión debe tener activado «Permitir insertar».</p>
          </Tarjeta>
        </div>
      )}

      <Dialogo abierto={editando !== null} titulo={editando === 'nueva' ? 'Programar transmisión' : editando ? `Editar «${editando.titulo}»` : ''} alCerrar={() => setEditando(null)}>
        {editando && (
          <FormularioTransmision key={editando === 'nueva' ? 'nueva' : editando.id} t={editando === 'nueva' ? null : editando} alCerrar={() => setEditando(null)}
            alGuardar={() => { setMensaje({ tipo: 'exito', texto: 'Transmisión guardada: ya se ve en la página pública.' }); refrescar() }} />
        )}
      </Dialogo>

      <Dialogo abierto={eliminando !== null} titulo="Eliminar transmisión" alCerrar={() => setEliminando(null)}>
        {eliminando && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">
              Se quitará «{eliminando.titulo}» de la página pública y de esta lista. El video <b>no</b> se borra de YouTube.
              Si solo quieres que no se vea, usa «Ocultar».
            </p>
            <div className="flex justify-end gap-2">
              <Boton variante="secundario" onClick={() => setEliminando(null)}>Cancelar</Boton>
              <Boton variante="peligro" cargando={eliminar.isPending} onClick={() => eliminar.mutate(eliminando)}>Eliminar</Boton>
            </div>
          </div>
        )}
      </Dialogo>
    </>
  )
}

function FormularioTransmision({ t, alCerrar, alGuardar }: { t: TransmisionPanel | null; alCerrar: () => void; alGuardar: () => void }) {
  const [titulo, setTitulo] = useState(t?.titulo ?? '')
  const [descripcion, setDescripcion] = useState(t?.descripcion ?? '')
  const [enlace, setEnlace] = useState(t ? `https://youtube.com/live/${t.videoYoutube}` : '')
  const [inicio, setInicio] = useState(t ? aCampoLima(t.inicio) : '')
  const [visible, setVisible] = useState(t?.visible ?? true)
  const [error, setError] = useState<string | null>(null)
  const id = idYoutube(enlace)

  const guardar = useMutation({
    mutationFn: () => {
      if (!id) throw new Error('No se reconoce el enlace de YouTube. Copia la dirección de la transmisión (por ejemplo https://youtube.com/live/…).')
      if (!inicio) throw new Error('Indica la fecha y hora de inicio.')
      const body = { titulo: titulo.trim(), descripcion: descripcion.trim() || null, videoYoutube: id, inicio: `${inicio}:00-05:00`, visible }
      return t ? api(`/api/transmisiones/${t.id}`, { method: 'PUT', body }) : api('/api/transmisiones', { method: 'POST', body })
    },
    onSuccess: () => { alGuardar(); alCerrar() },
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
      <Campo etiqueta="Título" name="titulo" required maxLength={100} value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Asamblea general ordinaria" />
      <div>
        <label htmlFor="descripcion" className="mb-1 block text-sm font-medium text-slate-700">Descripción (opcional)</label>
        <textarea id="descripcion" rows={3} maxLength={300} value={descripcion} onChange={(e) => setDescripcion(e.target.value)}
          className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
        <p className="mt-1 text-xs text-slate-500">{descripcion.length} / 300. Por ejemplo, los temas o quiénes participan.</p>
      </div>
      <Campo etiqueta="Enlace de YouTube" name="enlace" required value={enlace} onChange={(e) => setEnlace(e.target.value)} placeholder="https://youtube.com/live/…"
        error={enlace.trim() && !id ? 'No se reconoce el enlace de YouTube.' : undefined}
        ayuda="El de la transmisión programada en YouTube Studio o StreamYard (Compartir → Copiar)." />
      <Campo etiqueta="Fecha y hora de inicio (hora de Lima)" name="inicio" type="datetime-local" required value={inicio} onChange={(e) => setInicio(e.target.value)} />
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} className="rounded border-slate-300" /> Mostrar en la página pública</label>
      {id && <img src={miniatura(id)} alt="Miniatura del video en YouTube" className="aspect-video w-48 rounded-md bg-slate-200 object-cover" />}
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton type="submit" cargando={guardar.isPending} disabled={!titulo.trim() || !id || !inicio}>{t ? 'Guardar cambios' : 'Programar'}</Boton>
      </div>
    </form>
  )
}
