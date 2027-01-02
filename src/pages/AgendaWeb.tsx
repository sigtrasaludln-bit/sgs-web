import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Aviso, Boton, Campo, Dialogo, Encabezado, Selector, Tarjeta, Vacio } from '../components/ui'
import { useMensaje } from '../components/Toasts'
import { api, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fechaHora } from '../lib/formato'
import AgendaFlujo from '../sitio/agenda/AgendaFlujo'
import {
  DIAS, MESES, TIPOS, VISIBILIDAD, agendaPanel, fechaDe, hoyLima, horaLegible, mesActual, nombreMes,
  type EventoAgenda, type EventoPanel, type TipoEvento, type Visibilidad,
} from '../sitio/agenda/datos'

const CLASE_VIS: Record<Visibilidad, string> = {
  PUB: 'bg-sky-50 text-sky-800 ring-sky-600/20',
  AFI: 'bg-green-50 text-green-800 ring-green-600/20',
  DIR: 'bg-amber-50 text-amber-800 ring-amber-600/20',
}

/** Agenda del sindicato: cada evento dice quién lo ve (público, afiliados o solo la directiva). */
export default function AgendaWeb() {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const setMensaje = useMensaje()
  const puedeEditar = tiene('COMUNICADOS:EDITAR')
  const [mes, setMes] = useState(mesActual)
  const [editando, setEditando] = useState<EventoPanel | 'nuevo' | null>(null)
  const [eliminando, setEliminando] = useState<EventoPanel | null>(null)
  const lista = useQuery({ queryKey: ['agenda-panel', mes], queryFn: () => agendaPanel(mes), placeholderData: keepPreviousData })
  const refrescar = () => {
    qc.invalidateQueries({ queryKey: ['agenda-panel'] })
    qc.invalidateQueries({ queryKey: ['agenda'] })
    qc.invalidateQueries({ queryKey: ['agenda-proximos'] })
  }
  const eliminar = useMutation({
    mutationFn: (e: EventoPanel) => api(`/api/agenda/${e.id}`, { method: 'DELETE' }),
    onSuccess: (_r, e) => { setMensaje({ tipo: 'exito', texto: `«${e.titulo}» se eliminó de la agenda.` }); setEliminando(null); refrescar() },
    onError: (e) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) }),
  })

  const datos = lista.data ?? []
  const delMes = lista.data && datos.every((e) => e.fecha.startsWith(mes)) ? datos : []
  const editar = (e: EventoAgenda) => { const p = datos.find((x) => x.id === e.id); if (p && puedeEditar) setEditando(p) }

  return (
    <>
      <Encabezado titulo="Web: Agenda"
        descripcion="Programa las actividades del sindicato y elige quién ve cada una: el público, los afiliados con sesión en «Mi cuenta» o solo la Junta Directiva."
        acciones={puedeEditar && <Boton onClick={() => setEditando('nuevo')}>+ Nuevo evento</Boton>} />

      {lista.error && <Aviso>{mensajeDeError(lista.error)}</Aviso>}
      <div className="space-y-6">
        <Tarjeta titulo="Vista de la directiva (todos los eventos)">
          <div className="-mx-5 -my-5">
            <AgendaFlujo mes={mes} hoy={hoyLima()} eventos={delMes} rol="DIR" cargando={lista.isFetching} alCambiarMes={setMes}
              alEditar={puedeEditar ? editar : undefined} />
          </div>
        </Tarjeta>

        <Tarjeta titulo={`Eventos de ${nombreMes(mes).toLowerCase()} ${mes.slice(0, 4)}`}>
          {delMes.length === 0 ? <Vacio>No hay eventos en este mes.{puedeEditar && ' Pulsa «Nuevo evento» para agregar uno.'}</Vacio> : (
            <ul className="-my-5 divide-y divide-slate-100">
              {delMes.map((e) => {
                const t = TIPOS[e.tipo], f = fechaDe(e.fecha)
                return (
                  <li key={e.id} className="flex flex-wrap items-center gap-3 py-4">
                    <span className="w-12 flex-none overflow-hidden rounded-lg text-center ring-1 ring-slate-200">
                      <span className="block py-0.5 text-[12px] font-bold text-white" style={{ background: t.color }}>{MESES[f.getMonth()].slice(0, 3).toUpperCase()}</span>
                      <span className="block text-lg font-bold leading-tight text-slate-900">{f.getDate()}</span>
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <b className="font-medium text-slate-900">{e.titulo}</b>
                        <span className={`rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${CLASE_VIS[e.visibilidad]}`}>{VISIBILIDAD[e.visibilidad].nombre}</span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-500">
                        <span style={{ color: t.color }} className="font-semibold">{t.nombre}</span> · <span className="capitalize">{DIAS[f.getDay()]}</span> · {horaLegible(e.hora)}
                        {e.lugar && ` · ${e.lugar}`} · Última edición {fechaHora(e.actualizadoEn)}
                      </p>
                    </div>
                    {puedeEditar && (
                      <div className="flex items-center gap-1">
                        <Boton variante="fantasma" onClick={() => setEliminando(e)}>Eliminar</Boton>
                        <Boton variante="secundario" onClick={() => setEditando(e)}>Editar</Boton>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </Tarjeta>

        <Tarjeta titulo="Quién ve cada evento">
          <ul className="space-y-2 text-sm text-slate-700">
            {(Object.keys(VISIBILIDAD) as Visibilidad[]).map((v) => (
              <li key={v} className="flex gap-2"><span className={`h-fit rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${CLASE_VIS[v]}`}>{VISIBILIDAD[v].nombre}</span>{VISIBILIDAD[v].detalle}.</li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-slate-500">
            El servidor filtra según la sesión: la página pública nunca recibe los eventos para afiliados ni los de la directiva
            (solo un aviso de cuántos hay para afiliados). Los de la directiva no se mencionan fuera del panel.
          </p>
        </Tarjeta>
      </div>

      <Dialogo abierto={editando !== null} titulo={editando === 'nuevo' ? 'Nuevo evento' : editando ? `Editar «${editando.titulo}»` : ''} alCerrar={() => setEditando(null)}>
        {editando && (
          <FormularioEvento key={editando === 'nuevo' ? 'nuevo' : editando.id} e={editando === 'nuevo' ? null : editando} mes={mes} alCerrar={() => setEditando(null)}
            alGuardar={(f) => { setMensaje({ tipo: 'exito', texto: 'Evento guardado en la agenda.' }); setMes(f.slice(0, 7)); refrescar() }} />
        )}
      </Dialogo>

      <Dialogo abierto={eliminando !== null} titulo="Eliminar evento" alCerrar={() => setEliminando(null)}>
        {eliminando && (
          <div className="space-y-4">
            <p className="text-sm text-slate-700">Se quitará «{eliminando.titulo}» de la agenda y de la página pública. Esta acción no se puede deshacer.</p>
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

function FormularioEvento({ e, mes, alCerrar, alGuardar }: { e: EventoPanel | null; mes: string; alCerrar: () => void; alGuardar: (fecha: string) => void }) {
  const hoy = hoyLima()
  const [fecha, setFecha] = useState(e?.fecha ?? (hoy.startsWith(mes) ? hoy : `${mes}-01`))
  const [hora, setHora] = useState(e?.hora ?? '')
  const [tipo, setTipo] = useState<TipoEvento>(e?.tipo ?? 'REU')
  const [visibilidad, setVisibilidad] = useState<Visibilidad>(e?.visibilidad ?? 'PUB')
  const [titulo, setTitulo] = useState(e?.titulo ?? '')
  const [lugar, setLugar] = useState(e?.lugar ?? '')
  const [descripcion, setDescripcion] = useState(e?.descripcion ?? '')
  const [error, setError] = useState<string | null>(null)

  const guardar = useMutation({
    mutationFn: () => {
      const body = { fecha, hora: hora || null, tipo, visibilidad, titulo: titulo.trim(), lugar: lugar.trim() || null, descripcion: descripcion.trim() || null }
      return e ? api(`/api/agenda/${e.id}`, { method: 'PUT', body }) : api('/api/agenda', { method: 'POST', body })
    },
    onSuccess: () => { alGuardar(fecha); alCerrar() },
    onError: (err) => setError(mensajeDeError(err)),
  })

  function enviar(ev: FormEvent) {
    ev.preventDefault()
    setError(null)
    guardar.mutate()
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {error && <Aviso>{error}</Aviso>}
      <div className="grid grid-cols-2 gap-3">
        <Campo etiqueta="Fecha" name="fecha" type="date" required value={fecha} onChange={(x) => setFecha(x.target.value)} />
        <Campo etiqueta="Hora (opcional)" name="hora" type="time" value={hora} onChange={(x) => setHora(x.target.value)} ayuda="Vacío: «Por confirmar»." />
      </div>
      <Selector etiqueta="Tipo de evento" name="tipo" value={tipo} onChange={(x) => setTipo(x.target.value as TipoEvento)}>
        {(Object.keys(TIPOS) as TipoEvento[]).map((k) => <option key={k} value={k}>{TIPOS[k].nombre}</option>)}
      </Selector>
      {tipo === 'CUM' && (
        <Aviso tipo="info">Cumpleaños: saluda en grupo a los cumpleañeros del mes. No pongas nombres ni fechas de nacimiento (Ley 29733).</Aviso>
      )}
      <Campo etiqueta="Título" name="titulo" required maxLength={100} value={titulo} onChange={(x) => setTitulo(x.target.value)}
        placeholder={tipo === 'CUM' ? `Cumpleañeros de ${MESES[Number(fecha.slice(5, 7)) - 1] ?? 'mes'}` : 'Asamblea general ordinaria'} />
      <Campo etiqueta="Lugar (opcional)" name="lugar" maxLength={120} value={lugar} onChange={(x) => setLugar(x.target.value)} placeholder="Local sindical, Los Olivos" />
      <div>
        <label htmlFor="descripcion" className="mb-1 block text-sm font-medium text-slate-700">Descripción (opcional)</label>
        <textarea id="descripcion" rows={3} maxLength={400} value={descripcion} onChange={(x) => setDescripcion(x.target.value)}
          className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
        <p className="mt-1 text-xs text-slate-500">{descripcion.length} / 400. Por ejemplo, los temas o qué llevar.</p>
      </div>
      <fieldset>
        <legend className="mb-1 block text-sm font-medium text-slate-700">¿Quién lo ve?</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {(Object.keys(VISIBILIDAD) as Visibilidad[]).map((v) => (
            <label key={v} className={`cursor-pointer rounded-lg p-3 text-sm ring-1 ring-inset transition ${visibilidad === v ? `${CLASE_VIS[v]} ring-2` : 'ring-slate-200 hover:bg-slate-50'}`}>
              <input type="radio" name="visibilidad" value={v} checked={visibilidad === v} onChange={() => setVisibilidad(v)} className="sr-only" />
              <b className="block">{VISIBILIDAD[v].nombre}</b>
              <span className="text-xs opacity-80">{VISIBILIDAD[v].detalle}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton type="submit" cargando={guardar.isPending} disabled={!titulo.trim() || !fecha}>{e ? 'Guardar cambios' : 'Agregar a la agenda'}</Boton>
      </div>
    </form>
  )
}
