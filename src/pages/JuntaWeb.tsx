import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Aviso, Boton, Cargando, Dialogo, Encabezado, Tarjeta } from '../components/ui'
import { useMensaje } from '../components/Toasts'
import { api, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useCargos } from '../lib/cargos'
import { fechaHora } from '../lib/formato'
import { ContenidoConstancia } from '../sitio/junta/ConstanciaJunta'
import { ANCLA_CONSTANCIA, type JuntaPublica } from '../sitio/junta/datos'
import FichasEquipo from '../components/FichasEquipo'

type Cambio = { id: number; fecha: string; usuario: string | null; descripcion: string }
type JuntaPanel = { junta: JuntaPublica | null; historial: Cambio[] }
/** libre: el cargo se escribe a mano («Otro cargo…») en vez de elegirlo de la lista. */
type Fila = { clave: number; cargo: string; nombre: string; libre?: boolean }
type Borrador = {
  rossp: string; expediente: string; resolucion: string; periodo: string
  vigenciaDesde: string; vigenciaHasta: string; filas: Fila[]
}

let siguiente = 1
const fila = (cargo = '', nombre = ''): Fila => ({ clave: siguiente++, cargo, nombre })
const OTRO = '__otro__'
const igual = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

function desde(j: JuntaPublica | null): Borrador {
  return {
    rossp: j?.rossp ?? '25528-2024/MTPE', expediente: j?.expediente ?? '', resolucion: j?.resolucion ?? '', periodo: j?.periodo ?? '',
    vigenciaDesde: j?.vigenciaDesde ?? '', vigenciaHasta: j?.vigenciaHasta ?? '',
    filas: j?.cargos.length ? j.cargos.map((c) => fila(c.cargo, c.nombre ?? '')) : [fila('Secretaría General')],
  }
}

/** Lo que compara y envía (sin las claves internas de las filas). */
const datos = (b: Borrador) => ({
  rossp: b.rossp.trim(), expediente: b.expediente.trim() || null, resolucion: b.resolucion.trim() || null, periodo: b.periodo.trim(),
  vigenciaDesde: b.vigenciaDesde || null, vigenciaHasta: b.vigenciaHasta || null,
  cargos: b.filas.map((f) => ({ cargo: f.cargo.trim().replace(/\s+/g, ' '), nombre: f.nombre.trim().replace(/\s+/g, ' ') || null })),
})

const hoyLima = () => new Date(Date.now() - 5 * 3600_000).toISOString().slice(0, 10)

/** Junta Directiva y constancia ROSSP que muestra la página pública (popup de «Documentos institucionales»). */
export default function JuntaWeb() {
  const consulta = useQuery({ queryKey: ['junta-web'], queryFn: () => api<JuntaPanel>('/api/junta') })
  return (
    <div className="space-y-6">
      <Encabezado titulo="Junta Directiva"
        descripcion="Constancia ROSSP y cargos directivos que se muestran en la página pública, en «Documentos institucionales». Cada publicación queda en el historial." />
      {consulta.isPending ? <Cargando />
        : consulta.isError ? <Aviso>{mensajeDeError(consulta.error)}</Aviso>
          : <Editor key={consulta.data.junta?.actualizadoEn ?? 'nueva'} datosPanel={consulta.data} />}
    </div>
  )
}

function Editor({ datosPanel }: { datosPanel: JuntaPanel }) {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const setMensaje = useMensaje()
  const puedeEditar = tiene('COMUNICADOS:EDITAR')
  const [b, setB] = useState(() => desde(datosPanel.junta))
  const [nuevoPeriodo, setNuevoPeriodo] = useState(false)
  const [ahora] = useState(() => Date.now())

  const original = JSON.stringify(datos(desde(datosPanel.junta)))
  const actual = datos(b)
  const hayCambios = JSON.stringify(actual) !== original
  // Cargos de la base de datos (solo nombres); los cargos escritos a mano también se aceptan
  const nombresBD = useCargos().map((c) => c.nombre)

  // Errores que impiden publicar
  const repetidos = actual.cargos.map((c) => c.cargo.toLowerCase()).filter((c, i, t) => c && t.indexOf(c) !== i)
  const error = !actual.rossp ? 'Falta el N° ROSSP.'
    : !actual.periodo ? 'Falta el periodo de la Junta (por ejemplo 2026 – 2028).'
      : actual.cargos.some((c) => !c.cargo) ? 'Hay una fila sin el nombre del cargo.'
        : repetidos.length ? `El cargo «${b.filas.find((f) => f.cargo.trim().toLowerCase() === repetidos[0])?.cargo.trim()}» está repetido.`
          : actual.vigenciaDesde && actual.vigenciaHasta && actual.vigenciaHasta <= actual.vigenciaDesde ? 'La vigencia debe terminar después de su inicio.'
            : null

  const guardar = useMutation({
    mutationFn: () => api<JuntaPanel>('/api/junta', { method: 'PUT', body: actual }),
    onSuccess: (r) => {
      qc.setQueryData(['junta-web'], r)
      qc.invalidateQueries({ queryKey: ['publico-junta'] })
      qc.invalidateQueries({ queryKey: ['junta-fichas'] })
      setMensaje({ tipo: 'exito', texto: 'Publicado: la página ya muestra la Junta actualizada.' })
    },
    onError: (e) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) }),
  })

  const cambiar = (campo: keyof Omit<Borrador, 'filas'>, valor: string) => setB((x) => ({ ...x, [campo]: valor }))
  const cambiarFila = (clave: number, campo: 'cargo' | 'nombre', valor: string) =>
    setB((x) => ({ ...x, filas: x.filas.map((f) => (f.clave === clave ? { ...f, [campo]: campo === 'nombre' ? valor.toLocaleUpperCase('es') : valor } : f)) }))
  const mover = (i: number, d: -1 | 1) => setB((x) => {
    const filas = [...x.filas]
    ;[filas[i], filas[i + d]] = [filas[i + d], filas[i]]
    return { ...x, filas }
  })
  const quitar = (clave: number) => setB((x) => ({ ...x, filas: x.filas.filter((f) => f.clave !== clave) }))
  const agregar = () => {
    const libre = nombresBD.find((c) => !b.filas.some((f) => igual(f.cargo, c))) ?? ''
    setB((x) => ({ ...x, filas: [...x.filas, fila(libre)] }))
  }
  const modoLibre = (clave: number, libre: boolean) =>
    setB((x) => ({ ...x, filas: x.filas.map((f) => (f.clave === clave ? { ...f, libre, cargo: '' } : f)) }))
  const empezarPeriodo = () => {
    setB((x) => ({ ...x, resolucion: '', periodo: '', vigenciaDesde: '', vigenciaHasta: '', filas: x.filas.map((f) => ({ ...f, nombre: '' })) }))
    setNuevoPeriodo(false)
  }

  const previa: JuntaPublica = {
    ...actual, periodo: actual.periodo || '…', vigente: !actual.vigenciaHasta || hoyLima() <= actual.vigenciaHasta,
    cargos: actual.cargos.map((c) => ({ cargo: c.cargo || 'Cargo sin nombre', nombre: c.nombre })), actualizadoEn: '',
  }
  const campo = 'w-full rounded-lg border-0 px-3 py-2 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600 disabled:bg-slate-50 disabled:text-slate-500'
  const etiqueta = 'block text-xs font-semibold uppercase tracking-wide text-slate-500'

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <div className="space-y-6">
        <Tarjeta titulo="Datos de la constancia">
          <div className="grid gap-4 sm:grid-cols-2">
            {([['rossp', 'N° ROSSP', '25528-2024/MTPE'], ['expediente', 'Expediente N°', '25528-2024'], ['resolucion', 'Resolución Directoral N°', '000163-2026'], ['periodo', 'Periodo de la Junta', '2026 – 2028']] as const).map(([k, t, ej]) => (
              <label key={k} className="space-y-1"><span className={etiqueta}>{t}</span>
                <input className={campo} value={b[k]} placeholder={ej} maxLength={k === 'resolucion' ? 60 : k === 'periodo' ? 30 : 40} disabled={!puedeEditar} onChange={(e) => cambiar(k, e.target.value)} />
              </label>
            ))}
            <label className="space-y-1"><span className={etiqueta}>Vigencia desde (opcional)</span>
              <input type="date" className={campo} value={b.vigenciaDesde} disabled={!puedeEditar} onChange={(e) => cambiar('vigenciaDesde', e.target.value)} />
            </label>
            <label className="space-y-1"><span className={etiqueta}>Vigencia hasta</span>
              <input type="date" className={campo} value={b.vigenciaHasta} disabled={!puedeEditar} onChange={(e) => cambiar('vigenciaHasta', e.target.value)} />
            </label>
          </div>
          <p className="mt-3 text-xs text-slate-500">Con la fecha «desde», el popup muestra una barra con cuánto del periodo ya pasó. Al vencer la fecha «hasta», muestra «Vigencia vencida» en rojo.</p>
        </Tarjeta>

        <Tarjeta titulo="Cargos directivos" accion={<span className="text-xs text-slate-500">El primero se muestra destacado</span>}>
          <ol className="space-y-2">
            {b.filas.map((f, i) => {
              const antes = datosPanel.junta?.cargos.find((c) => c.cargo.toLowerCase() === f.cargo.trim().toLowerCase())
              const cambiada = !antes || (antes.nombre ?? '') !== f.nombre.trim()
              return (
                <li key={f.clave} className={`grid grid-cols-[1.75rem_minmax(0,1fr)_auto] items-center gap-2 rounded-xl p-2 ring-1 sm:grid-cols-[1.75rem_minmax(0,1fr)_minmax(0,1fr)_auto] ${cambiada ? 'bg-amber-50 ring-amber-300' : 'bg-slate-50/60 ring-slate-200'}`}>
                  <span className="grid size-7 place-items-center rounded-lg bg-marca-50 text-xs font-bold text-marca-700">{i + 1}</span>
                  {(() => {
                    const enLista = nombresBD.find((n) => igual(n, f.cargo))
                    if (f.libre || (f.cargo.trim() && !enLista)) {
                      return (
                        <span className="flex min-w-0 gap-1">
                          <input className={campo} value={f.cargo} maxLength={80} placeholder="Escribe el nombre del cargo" aria-label={`Cargo ${i + 1}`}
                            autoFocus={f.libre && !f.cargo} disabled={!puedeEditar} onChange={(e) => cambiarFila(f.clave, 'cargo', e.target.value)} />
                          {puedeEditar && (
                            <button type="button" onClick={() => modoLibre(f.clave, false)} title="Elegir de la lista" aria-label="Elegir el cargo de la lista"
                              className="flex-none rounded-lg px-2 text-slate-500 ring-1 ring-inset ring-slate-300 hover:bg-white">☰</button>
                          )}
                        </span>
                      )
                    }
                    const usados = b.filas.filter((o) => o.clave !== f.clave).map((o) => o.cargo)
                    return (
                      <select className={campo} value={enLista ?? ''} aria-label={`Cargo ${i + 1}`} disabled={!puedeEditar}
                        onChange={(e) => (e.target.value === OTRO ? modoLibre(f.clave, true) : cambiarFila(f.clave, 'cargo', e.target.value))}>
                        <option value="" disabled>Elige un cargo…</option>
                        {nombresBD.filter((n) => n === enLista || !usados.some((u) => igual(u, n))).map((n) => <option key={n} value={n}>{n}</option>)}
                        <option value={OTRO}>Otro cargo (escribirlo)…</option>
                      </select>
                    )
                  })()}
                  <input className={`${campo} col-span-2 col-start-2 row-start-2 sm:col-span-1 sm:col-start-auto sm:row-start-auto`} value={f.nombre} maxLength={150} placeholder="Nombres y apellidos (vacío: por designar)"
                    aria-label={`Nombres y apellidos de ${f.cargo || `cargo ${i + 1}`}`} disabled={!puedeEditar} onChange={(e) => cambiarFila(f.clave, 'nombre', e.target.value)} />
                  {puedeEditar && (
                    <span className="col-start-3 row-start-1 flex sm:col-start-auto sm:row-start-auto">
                      <button type="button" className="rounded-md px-1.5 py-1 text-slate-500 hover:bg-white disabled:opacity-30" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir" title="Subir">↑</button>
                      <button type="button" className="rounded-md px-1.5 py-1 text-slate-500 hover:bg-white disabled:opacity-30" disabled={i === b.filas.length - 1} onClick={() => mover(i, 1)} aria-label="Bajar" title="Bajar">↓</button>
                      <button type="button" className="rounded-md px-1.5 py-1 text-slate-400 hover:bg-red-50 hover:text-red-600 disabled:opacity-30" disabled={b.filas.length === 1}
                        onClick={() => quitar(f.clave)} aria-label={`Quitar ${f.cargo || 'fila'}`} title="Quitar cargo">✕</button>
                    </span>
                  )}
                </li>
              )
            })}
          </ol>
          {puedeEditar && (
            <>
              <button type="button" onClick={agregar} disabled={b.filas.length >= 40}
                className="mt-3 w-full rounded-xl border-2 border-dashed border-slate-300 py-2.5 text-sm font-semibold text-marca-700 hover:bg-marca-50 disabled:opacity-50">
                + Agregar cargo
              </button>
              <p className="mt-2 text-xs text-slate-500">Los cargos salen de la lista de cargos del sistema; si falta uno, elige «Otro cargo (escribirlo)…». Los nombres se guardan en mayúsculas y se muestran como nombre propio.</p>
              {error && hayCambios && <div className="mt-4"><Aviso>{error}</Aviso></div>}
              <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
                <Boton onClick={() => guardar.mutate()} cargando={guardar.isPending} disabled={!hayCambios || !!error}>Guardar y publicar</Boton>
                <Boton variante="secundario" disabled={!hayCambios || guardar.isPending} onClick={() => setB(desde(datosPanel.junta))}>Deshacer cambios</Boton>
                <Boton variante="fantasma" onClick={() => setNuevoPeriodo(true)}>Nuevo periodo…</Boton>
                <span className={`text-sm font-medium ${hayCambios ? 'text-amber-700' : 'text-emerald-700'}`}>{hayCambios ? 'Cambios sin publicar' : 'Todo publicado'}</span>
              </div>
            </>
          )}
        </Tarjeta>

        <FichasEquipo puedeEditar={puedeEditar} hayCambios={hayCambios} />

        <Tarjeta titulo="Historial de cambios">
          {datosPanel.historial.length === 0 ? <p className="text-sm text-slate-500">Todavía no hay cambios.</p> : (
            <ol className="space-y-3">
              {datosPanel.historial.map((h) => (
                <li key={h.id} className="grid grid-cols-[.75rem_1fr] gap-x-3 text-sm">
                  <span className="mt-1.5 size-2.5 rounded-full bg-marca-600" aria-hidden />
                  <p className="font-medium text-slate-800">{h.descripcion}</p>
                  <p className="col-start-2 text-xs text-slate-500">{fechaHora(h.fecha)}{h.usuario ? ` · ${h.usuario}` : ''}</p>
                </li>
              ))}
            </ol>
          )}
        </Tarjeta>
      </div>

      <div className="space-y-2 lg:sticky lg:top-24">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <span className="size-2 rounded-full bg-emerald-500" aria-hidden />Vista previa del popup
        </p>
        <div className="cj-previa"><ContenidoConstancia junta={previa} ahora={ahora} /></div>
        <p className="text-xs text-slate-500">
          En la página se abre con el botón «Junta Directiva» de la tarjeta del ROSSP, o con el enlace <a className="font-medium text-marca-700 hover:underline" href={`/#${ANCLA_CONSTANCIA}`} target="_blank" rel="noopener noreferrer">…/#{ANCLA_CONSTANCIA}</a>.
        </p>
      </div>

      <Dialogo abierto={nuevoPeriodo} titulo="Empezar un nuevo periodo" alCerrar={() => setNuevoPeriodo(false)}>
        <p className="text-sm text-slate-600">
          La Junta actual ya está guardada en el historial. Se mantienen los cargos y se borran los nombres, el periodo, la resolución y las fechas,
          para que escribas los de la nueva Junta. Nada cambia en la página hasta que pulses «Guardar y publicar».
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <Boton variante="secundario" onClick={() => setNuevoPeriodo(false)}>Cancelar</Boton>
          <Boton onClick={empezarPeriodo}>Empezar nuevo periodo</Boton>
        </div>
      </Dialogo>
    </div>
  )
}
