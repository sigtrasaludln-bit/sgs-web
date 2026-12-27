import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useRef, useState, type FormEvent } from 'react'
import { FiltroLista } from '../components/FiltroLista'
import { Aviso, Boton, Campo, Cargando, Dialogo, Encabezado, Selector, Tarjeta, Vacio } from '../components/ui'
import { useMensaje } from '../components/Toasts'
import { api, descargar, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { useCargos } from '../lib/cargos'
import { fecha, hoyLima } from '../lib/formato'

type Documento = {
  id: number
  tipo: string
  numero: string | null
  titulo: string
  fechaDocumento: string
  descripcion: string | null
  visibilidad: 'PUBLICO' | 'DIRECTIVA' | 'RESERVADO'
  anulado: boolean
  motivoAnulacion: string | null
  tieneArchivo: boolean
  /** El número lo asignó el sistema: ya no cambia (ni el tipo ni el año) */
  numeroAutomatico: boolean
  emisorCargo: string | null
  expedienteId: number | null
  /** «EXP. 2026-0042» */
  expediente: string | null
}

type Expediente = { id: number; codigo: string; asunto: string; documentos: number; ultimaFecha: string | null }

const TIPOS: Record<string, string> = { ACTA: 'Acta', RESOLUCION: 'Resolución sindical', CONVENIO: 'Convenio', OFICIO: 'Oficio', OFICIO_CIRCULAR: 'Oficio circular', INFORME: 'Informe', OTRO: 'Otro' }
/** Van a nombre del sindicato: su número no lleva las siglas de un cargo */
const SIN_EMISOR = ['RESOLUCION', 'CONVENIO']
const PLURAL: Record<string, string> = { ACTA: 'actas', RESOLUCION: 'resoluciones sindicales', CONVENIO: 'convenios', OFICIO: 'oficios', OFICIO_CIRCULAR: 'oficios circulares', INFORME: 'informes', OTRO: 'otros documentos' }
const VISIBILIDAD: Record<Documento['visibilidad'], { texto: string; ayuda: string; clase: string }> = {
  PUBLICO: { texto: 'Público', ayuda: 'También en la página pública del sindicato', clase: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  DIRECTIVA: { texto: 'Directiva', ayuda: 'Quienes tienen acceso a Documentos (SG, SSG, Actas y Archivo, Control y Disciplina)', clase: 'bg-sky-50 text-sky-700 ring-sky-600/20' },
  RESERVADO: { texto: 'Reservado', ayuda: 'Solo quienes editan documentos (SG, SSG, Actas y Archivo)', clase: 'bg-amber-50 text-amber-800 ring-amber-600/20' },
}

export default function Documentos() {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const puedeEditar = tiene('DOCUMENTOS:EDITAR')
  const [texto, setTexto] = useState('')
  const [tipos, setTipos] = useState<string[]>([])
  const [verAnulados, setVerAnulados] = useState(false)
  const [editando, setEditando] = useState<Documento | 'nuevo' | null>(null)
  const [anulando, setAnulando] = useState<Documento | null>(null)
  const setMensaje = useMensaje()
  const archivoRef = useRef<HTMLInputElement>(null)
  const [paraArchivo, setParaArchivo] = useState<Documento | null>(null)

  const lista = useQuery({ queryKey: ['documentos'], queryFn: () => api<Documento[]>('/api/documentos') })
  const refrescar = () => qc.invalidateQueries({ queryKey: ['documentos'] })

  const opcionesTipo = useMemo(() => {
    const conteo = new Map<string, number>()
    for (const d of lista.data ?? []) conteo.set(d.tipo, (conteo.get(d.tipo) ?? 0) + 1)
    return [...conteo.entries()].map(([t, cantidad]) => ({ valor: t, texto: TIPOS[t] ?? t, cantidad }))
  }, [lista.data])

  const filtrados = useMemo(() => {
    const t = texto.trim().toUpperCase()
    return (lista.data ?? []).filter((d) => (verAnulados || !d.anulado) && (tipos.length === 0 || tipos.includes(d.tipo))
      && (!t || d.titulo.toUpperCase().includes(t) || (d.numero ?? '').toUpperCase().includes(t) || (d.descripcion ?? '').toUpperCase().includes(t)
        || (d.expediente ?? '').toUpperCase().includes(t)))
  }, [lista.data, texto, tipos, verAnulados])

  const subir = useMutation({
    mutationFn: ({ d, archivo }: { d: Documento; archivo: File }) => {
      const datos = new FormData()
      datos.append('archivo', archivo)
      return api(`/api/documentos/${d.id}/archivo`, { method: 'POST', body: datos })
    },
    onSuccess: (_r, { d }) => { setMensaje({ tipo: 'exito', texto: `Archivo adjuntado a «${d.titulo}».` }); refrescar() },
    onError: (e) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) }),
  })

  async function bajar(d: Documento) {
    try {
      await descargar(`/api/documentos/${d.id}/archivo`, `documento_${d.id}`)
    } catch (e) {
      setMensaje({ tipo: 'error', texto: mensajeDeError(e) })
    }
  }

  return (
    <>
      <Encabezado
        titulo="Documentos"
        descripcion="Actas, resoluciones sindicales, oficios y convenios, con número correlativo automático y expediente. Cada uno dice quién puede verlo. No se borran: se anulan con motivo."
        acciones={puedeEditar && <Boton onClick={() => setEditando('nuevo')}>+ Nuevo documento</Boton>}
      />
      <Tarjeta
        titulo={lista.data ? `${filtrados.length} documento(s)` : 'Documentos'}
        accion={
          <div className="flex flex-wrap items-center gap-2">
            <input type="search" placeholder="Buscar título, número o expediente" value={texto} onChange={(e) => setTexto(e.target.value)} aria-label="Buscar"
              className="w-52 rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
            <FiltroLista etiqueta="Tipo" todos="Todos los tipos" opciones={opcionesTipo} seleccion={tipos} alCambiar={setTipos} />
            {puedeEditar && (
              <label className="flex items-center gap-2 text-sm text-slate-600">
                <input type="checkbox" checked={verAnulados} onChange={(e) => setVerAnulados(e.target.checked)} className="rounded border-slate-300" /> Ver anulados
              </label>
            )}
          </div>
        }
      >
        {lista.isLoading && <Cargando />}
        {lista.error && <Aviso>{mensajeDeError(lista.error)}</Aviso>}
        {lista.data && filtrados.length === 0 && <Vacio>No hay documentos con estos filtros.</Vacio>}
        {filtrados.length > 0 && (
          <div className="-mx-5 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-2">Fecha</th><th className="px-2 py-2">Documento</th><th className="px-2 py-2">Visible para</th>
                  <th className="px-2 py-2">Archivo</th><th className="px-5 py-2"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtrados.map((d) => (
                  <tr key={d.id} className={d.anulado ? 'text-slate-400' : ''}>
                    <td className="tabular whitespace-nowrap px-5 py-3 align-top">{fecha(d.fechaDocumento)}</td>
                    <td className="px-2 py-3 align-top">
                      <span className="text-xs font-medium uppercase tracking-wide text-slate-500">{TIPOS[d.tipo] ?? d.tipo}{d.numero ? ` N.° ${d.numero}` : ''}</span>
                      {d.expediente && (
                        <button type="button" onClick={() => setTexto(d.expediente!)} title="Ver todos los documentos de este expediente"
                          className="ml-2 inline-flex items-center gap-1 rounded-md bg-slate-100 px-1.5 py-0.5 align-middle text-[11px] font-semibold text-slate-600 hover:bg-marca-50 hover:text-marca-700">
                          📁 {d.expediente}
                        </button>
                      )}
                      <p className={`font-medium ${d.anulado ? 'line-through' : 'text-slate-900'}`}>{d.titulo}</p>
                      {d.descripcion && <p className="mt-0.5 max-w-xl text-slate-600">{d.descripcion}</p>}
                      {d.anulado && <p className="mt-1 text-xs text-red-700">Anulado: {d.motivoAnulacion}</p>}
                    </td>
                    <td className="px-2 py-3 align-top">
                      <span title={VISIBILIDAD[d.visibilidad].ayuda} className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${VISIBILIDAD[d.visibilidad].clase}`}>
                        {VISIBILIDAD[d.visibilidad].texto}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-2 py-3 align-top">
                      {d.tieneArchivo ? <button onClick={() => bajar(d)} className="font-medium text-marca-700 hover:underline">Descargar</button> : <span className="text-xs text-slate-400">Sin archivo</span>}
                      {puedeEditar && !d.anulado && (
                        <button onClick={() => { setParaArchivo(d); archivoRef.current?.click() }} disabled={subir.isPending} className="ml-3 font-medium text-marca-700 hover:underline disabled:opacity-50">
                          {d.tieneArchivo ? 'Cambiar' : 'Adjuntar'}
                        </button>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right align-top">
                      {puedeEditar && !d.anulado && (
                        <div className="flex justify-end gap-1">
                          <Boton variante="fantasma" onClick={() => setEditando(d)}>Editar</Boton>
                          <Boton variante="fantasma" className="text-red-700 hover:bg-red-50" onClick={() => setAnulando(d)}>Anular</Boton>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>

      <input ref={archivoRef} type="file" accept="application/pdf,image/jpeg,image/png" className="hidden"
        onChange={(e) => { const a = e.target.files?.[0]; if (a && paraArchivo) subir.mutate({ d: paraArchivo, archivo: a }); e.target.value = '' }} />

      <Dialogo abierto={editando !== null} titulo={editando && editando !== 'nuevo' ? 'Editar documento' : 'Nuevo documento'} alCerrar={() => setEditando(null)}>
        <FormularioDocumento key={editando && editando !== 'nuevo' ? editando.id : 'nuevo'} existente={editando && editando !== 'nuevo' ? editando : null}
          alCerrar={() => setEditando(null)}
          alGuardar={(nuevo, conArchivo, errorArchivo) => {
            if (errorArchivo) setMensaje({ tipo: 'error', texto: `El documento se guardó, pero el archivo no se adjuntó: ${errorArchivo} Usa «Adjuntar» en la lista.` })
            else setMensaje({ tipo: 'exito', texto: nuevo ? (conArchivo ? 'Documento registrado con su archivo.' : 'Documento registrado. Puedes adjuntar el archivo desde la lista.') : (conArchivo ? 'Documento y archivo actualizados.' : 'Documento actualizado.') })
            refrescar()
            qc.invalidateQueries({ queryKey: ['expedientes'] })
            qc.invalidateQueries({ queryKey: ['documento-siguiente'] })
          }} />
      </Dialogo>

      <Dialogo abierto={anulando !== null} titulo="Anular documento" alCerrar={() => setAnulando(null)}>
        {anulando && <AnularDocumento d={anulando} alCerrar={() => setAnulando(null)} alAnular={() => { setMensaje({ tipo: 'exito', texto: 'Documento anulado.' }); refrescar() }} />}
      </Dialogo>
    </>
  )
}

function FormularioDocumento({ existente, alCerrar, alGuardar }: { existente: Documento | null; alCerrar: () => void; alGuardar: (nuevo: boolean, conArchivo: boolean, errorArchivo?: string) => void }) {
  const { sesion } = useAuth()
  const cargos = useCargos()
  const [tipo, setTipo] = useState(existente?.tipo ?? 'OFICIO')
  const [numero, setNumero] = useState(existente?.numero ?? '')
  // Nuevo: número automático salvo que se registre un documento antiguo. Existente a mano: lo conserva salvo que se pida.
  const [automatico, setAutomatico] = useState(!existente)
  const [emisor, setEmisor] = useState(existente?.emisorCargo ?? sesion?.cargo ?? 'SG')
  // '' = sin expediente; 'nuevo'; o el id de uno existente
  const [expediente, setExpediente] = useState<string>(existente ? (existente.expedienteId ? String(existente.expedienteId) : '') : 'nuevo')
  const [titulo, setTitulo] = useState(existente?.titulo ?? '')
  const [fechaDoc, setFechaDoc] = useState(existente?.fechaDocumento ?? hoyLima())
  const [descripcion, setDescripcion] = useState(existente?.descripcion ?? '')
  const [visibilidad, setVisibilidad] = useState<Documento['visibilidad']>(existente?.visibilidad ?? 'DIRECTIVA')
  const [archivo, setArchivo] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fijo = !!existente?.numeroAutomatico
  const conEmisor = !SIN_EMISOR.includes(tipo)
  const asignar = !fijo && automatico
  const siguiente = useQuery({
    queryKey: ['documento-siguiente', tipo, fechaDoc.slice(0, 4), conEmisor ? emisor : ''],
    queryFn: () => api<{ numero: string; expediente: string }>(`/api/documentos/siguiente?tipo=${tipo}&fecha=${fechaDoc}${conEmisor ? `&emisor=${emisor}` : ''}`),
    enabled: !!fechaDoc,
  })
  const expedientes = useQuery({ queryKey: ['expedientes'], queryFn: () => api<Expediente[]>('/api/documentos/expedientes') })
  const guardar = useMutation({
    mutationFn: async () => {
      const datos = {
        tipo, numero: asignar || fijo ? null : numero.trim() || null, numeroAutomatico: asignar,
        emisorCargo: asignar && conEmisor ? emisor : null,
        expedienteId: expediente && expediente !== 'nuevo' ? Number(expediente) : null, nuevoExpediente: expediente === 'nuevo',
        titulo: titulo.trim(), fechaDocumento: fechaDoc, descripcion: descripcion.trim() || null, visibilidad,
      }
      const doc = existente
        ? await api<Documento>(`/api/documentos/${existente.id}`, { method: 'PUT', body: datos })
        : await api<Documento>('/api/documentos', { method: 'POST', body: datos })
      let errorArchivo: string | null = null
      if (archivo) {
        const fd = new FormData()
        fd.append('archivo', archivo)
        try {
          await api(`/api/documentos/${doc.id}/archivo`, { method: 'POST', body: fd })
        } catch (e) {
          errorArchivo = mensajeDeError(e)
        }
      }
      return { doc, errorArchivo }
    },
    onSuccess: ({ errorArchivo }) => {
      // El documento ya quedó guardado aunque el archivo fallara: se cierra para no duplicarlo.
      alGuardar(!existente, !!archivo && !errorArchivo, errorArchivo ?? undefined)
      alCerrar()
    },
    onError: (e) => setError(mensajeDeError(e)),
  })
  function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    if (visibilidad === 'PUBLICO' && existente?.visibilidad !== 'PUBLICO' && !confirm('El documento quedará visible para cualquiera en la página pública. Verifica que no tenga datos personales (DNI, direcciones, firmas). ¿Continuar?')) return
    guardar.mutate()
  }
  return (
    <form onSubmit={enviar} className="space-y-4">
      {error && <Aviso>{error}</Aviso>}
      <div className="grid grid-cols-2 gap-3">
        <Selector etiqueta="Tipo" name="tipo" value={tipo} onChange={(e) => setTipo(e.target.value)} disabled={fijo}>
          {Object.entries(TIPOS).map(([v, t]) => <option key={v} value={v}>{t}</option>)}
        </Selector>
        {asignar && conEmisor ? (
          <Selector etiqueta="Emite" name="emisor" value={emisor} onChange={(e) => setEmisor(e.target.value)}>
            {cargos.map((c) => <option key={c.codigo} value={c.codigo}>{c.nombre}</option>)}
          </Selector>
        ) : <div />}
      </div>

      {/* Número: automático (se reserva al guardar), fijo si ya se asignó, o escrito a mano para documentos antiguos */}
      <div>
        <span className="mb-1 block text-sm font-medium text-slate-700">Número</span>
        {fijo || asignar ? (
          <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-inset ring-slate-300">
            <span className="flex-1 font-mono text-sm text-slate-800">
              {TIPOS[tipo]} N.° {fijo ? existente!.numero : siguiente.data?.numero ?? '…'}
            </span>
            <span className={`whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${fijo ? 'bg-slate-200 text-slate-600' : 'bg-emerald-100 text-emerald-800'}`}>
              {fijo ? '🔒 asignado' : '⚡ automático'}
            </span>
          </div>
        ) : (
          <input name="numero" aria-label="Número" maxLength={40} placeholder="Ej.: 012-2026-SIGTRASALUD LN" value={numero} onChange={(e) => setNumero(e.target.value)}
            className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
        )}
        <p className="mt-1 text-xs text-slate-500">
          {fijo ? 'El número ya fue asignado y no cambia: tampoco el tipo ni el año. Si hay un error, anula el documento y registra uno nuevo.'
            : asignar ? `Siguiente libre de ${tipo === 'ACTA' ? 'las' : 'los'} ${PLURAL[tipo] ?? 'documentos'} de ${fechaDoc.slice(0, 4)}. Se reserva al guardar, así nunca se repite.`
              : 'Escríbelo tal como figura en el documento.'}
        </p>
        {!fijo && (
          <label className="mt-1 flex items-center gap-2 text-xs text-slate-600">
            <input type="checkbox" checked={!automatico} onChange={(e) => setAutomatico(!e.target.checked)} className="rounded border-slate-300" />
            {existente ? 'Conservar el número escrito a mano' : 'Es un documento antiguo: escribir su número a mano'}
          </label>
        )}
      </div>
      <Campo etiqueta="Título" name="titulo" maxLength={200} value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      <Campo etiqueta="Fecha del documento" name="fechaDoc" type="date" max={hoyLima()} value={fechaDoc} onChange={(e) => setFechaDoc(e.target.value)} />
      <div>
        <label htmlFor="descripcion" className="mb-1 block text-sm font-medium text-slate-700">Descripción (opcional)</label>
        <textarea id="descripcion" rows={3} maxLength={1000} value={descripcion} onChange={(e) => setDescripcion(e.target.value)}
          className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
      </div>
      <div>
        <label htmlFor="archivo-doc" className="mb-1 block text-sm font-medium text-slate-700">
          {existente?.tieneArchivo ? 'Reemplazar archivo (opcional)' : 'Archivo (opcional)'}
        </label>
        <input id="archivo-doc" type="file" accept="application/pdf,image/jpeg,image/png"
          onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
          className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-slate-200" />
        <p className="mt-1 text-xs text-slate-500">
          PDF, JPG o PNG de hasta 10 MB{archivo ? ` · ${archivo.name} (${(archivo.size / 1048576).toFixed(1)} MB)` : ''}.
          {archivo && archivo.size > 10 * 1048576 && <span className="text-red-600"> Pasa de 10 MB: comprímelo o escanéalo en menor calidad.</span>}
        </p>
      </div>
      {/* Expediente: agrupa los documentos de un mismo caso */}
      <div className="rounded-lg border border-dashed border-marca-600/40 bg-marca-50/50 p-3">
        <label htmlFor="expediente" className="mb-1 block text-sm font-medium text-slate-700">📁 Expediente</label>
        <select id="expediente" value={expediente} onChange={(e) => setExpediente(e.target.value)}
          className="block w-full rounded-lg border-0 bg-white px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600">
          <option value="">Sin expediente</option>
          <option value="nuevo">Nuevo: {siguiente.data?.expediente ?? 'EXP. …'} (con el título de este documento)</option>
          {(expedientes.data ?? []).map((x) => (
            <option key={x.id} value={x.id}>{x.codigo} · {x.asunto.length > 60 ? `${x.asunto.slice(0, 60)}…` : x.asunto} ({x.documentos})</option>
          ))}
        </select>
        <p className="mt-1 text-xs text-slate-500">Agrupa todos los papeles de un mismo caso: el oficio que enviamos, la respuesta de la DIRIS, el acta, la resolución.</p>
      </div>
      <fieldset>
        <legend className="mb-1 text-sm font-medium text-slate-700">¿Quién puede verlo?</legend>
        <div className="space-y-2">
          {(Object.keys(VISIBILIDAD) as Documento['visibilidad'][]).map((v) => (
            <label key={v} className={`flex cursor-pointer items-start gap-2 rounded-lg p-2 ring-1 ${visibilidad === v ? 'bg-marca-50 ring-marca-600/40' : 'ring-slate-200'}`}>
              <input type="radio" checked={visibilidad === v} onChange={() => setVisibilidad(v)} className="mt-1" />
              <span className="text-sm"><strong>{VISIBILIDAD[v].texto}</strong><span className="block text-xs text-slate-500">{VISIBILIDAD[v].ayuda}</span></span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton type="submit" cargando={guardar.isPending} disabled={!titulo.trim() || !fechaDoc || (!!archivo && archivo.size > 10 * 1048576)}>
          {asignar ? 'Guardar y asignar número' : 'Guardar'}
        </Boton>
      </div>
    </form>
  )
}

function AnularDocumento({ d, alCerrar, alAnular }: { d: Documento; alCerrar: () => void; alAnular: () => void }) {
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const anular = useMutation({
    mutationFn: () => api(`/api/documentos/${d.id}/anular`, { method: 'PATCH', body: { motivo: motivo.trim() } }),
    onSuccess: () => { alAnular(); alCerrar() },
    onError: (e) => setError(mensajeDeError(e)),
  })
  return (
    <form onSubmit={(e) => { e.preventDefault(); setError(null); anular.mutate() }} className="space-y-4">
      <p className="text-sm text-slate-600">«{d.titulo}» no se borra: queda tachado, deja de verse en la página pública y para quien solo consulta, y ya no se modifica.</p>
      {error && <Aviso>{error}</Aviso>}
      <input aria-label="Motivo" placeholder="Motivo (p. ej. reemplazado por la versión corregida)" maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)} autoFocus
        className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton type="submit" variante="peligro" cargando={anular.isPending} disabled={motivo.trim().length < 5}>Anular</Boton>
      </div>
    </form>
  )
}
