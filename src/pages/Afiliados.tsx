import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { FiltroLista } from '../components/FiltroLista'
import { Aviso, Boton, Campo, Cargando, Dialogo, Encabezado, Insignia, Selector, Tarjeta, Vacio } from '../components/ui'
import { useMensaje } from '../components/Toasts'
import { api, descargar, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { documento, fecha, fechaHora, hoyLima } from '../lib/formato'
import type { Afiliado, Catalogo, FichaRequest, HistorialLaboral, ImportacionNomina, LaboralRequest } from '../lib/tipos'

const POR_PAGINA = 50
const CONDICIONES = [{ valor: 'DL 276', texto: 'DL 276 (nombrado)' }, { valor: 'DL 1057', texto: 'DL 1057 (CAS)' }]

function useCatalogos() {
  const eess = useQuery({ queryKey: ['establecimientos'], queryFn: () => api<Catalogo[]>('/api/establecimientos'), staleTime: 300_000 })
  const ocupaciones = useQuery({ queryKey: ['ocupaciones'], queryFn: () => api<Catalogo[]>('/api/ocupaciones'), staleTime: 300_000 })
  return { eess: eess.data ?? [], ocupaciones: ocupaciones.data ?? [], cargando: eess.isLoading || ocupaciones.isLoading }
}

/** Opciones de los filtros estilo Excel: solo lo que aparece en el padrón, con su cantidad. */
function opcionesDe(lista: Afiliado[] | undefined, clave: 'establecimiento' | 'ocupacion') {
  const conteo = new Map<number, { texto: string; cantidad: number }>()
  for (const a of lista ?? []) {
    const ref = a[clave]
    conteo.set(ref.id, { texto: ref.nombre, cantidad: (conteo.get(ref.id)?.cantidad ?? 0) + 1 })
  }
  return [...conteo.entries()].map(([id, v]) => ({ valor: String(id), ...v })).sort((x, y) => x.texto.localeCompare(y.texto, 'es'))
}

export default function Afiliados() {
  const { tiene } = useAuth()
  const verLaboral = tiene('AFILIADOS_LABORAL:VER')
  const puedeCrear = tiene('AFILIADOS_FICHA:EDITAR') && tiene('AFILIADOS_LABORAL:EDITAR')
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState('ACTIVO')
  const [eessSel, setEessSel] = useState<string[]>([])
  const [ocupSel, setOcupSel] = useState<string[]>([])
  const [condicion, setCondicion] = useState('')
  const [pagina, setPagina] = useState(0)
  const [abierto, setAbierto] = useState<number | 'nuevo' | null>(null)
  const [importar, setImportar] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const avisar = useMensaje()
  const [descargando, setDescargando] = useState(false)

  const lista = useQuery({
    queryKey: ['afiliados', estado, condicion],
    queryFn: () => api<Afiliado[]>(`/api/afiliados?${new URLSearchParams({ estado, ...(condicion && { condicion }) })}`),
  })

  const opcionesEess = useMemo(() => opcionesDe(lista.data, 'establecimiento'), [lista.data])
  const opcionesOcup = useMemo(() => opcionesDe(lista.data, 'ocupacion'), [lista.data])

  const filtrados = useMemo(() => {
    const t = texto.trim().toUpperCase()
    const eess = new Set(eessSel)
    const ocup = new Set(ocupSel)
    return (lista.data ?? []).filter((a) =>
      (!t || a.dni.includes(t) || a.nombreCompleto.includes(t))
      && (eess.size === 0 || eess.has(String(a.establecimiento.id)))
      && (ocup.size === 0 || ocup.has(String(a.ocupacion.id))))
  }, [lista.data, texto, eessSel, ocupSel])
  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const visibles = filtrados.slice(pagina * POR_PAGINA, (pagina + 1) * POR_PAGINA)

  async function bajarPadron() {
    setError(null)
    setDescargando(true)
    try {
      await descargar(`/api/exportar/padron?incluirDesafiliados=${estado !== 'ACTIVO'}`, 'padron_afiliados.xlsx')
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setDescargando(false)
    }
  }

  return (
    <>
      <Encabezado
        titulo="Afiliados"
        descripcion="Padrón del sindicato. Nadie se borra: quien deja el sindicato queda como desafiliado, con fecha y motivo."
        acciones={
          <>
            {tiene('EXPORTAR_PADRON:VER') && <Boton variante="secundario" cargando={descargando} onClick={bajarPadron}>Descargar padrón</Boton>}
            {puedeCrear && <Boton variante="secundario" onClick={() => setImportar(true)}>Importar nómina</Boton>}
            {puedeCrear && <Boton onClick={() => setAbierto('nuevo')}>+ Nuevo afiliado</Boton>}
          </>
        }
      />
      {error && <div className="mb-4"><Aviso>{error}</Aviso></div>}

      <Tarjeta
        titulo={lista.data ? `${filtrados.length} afiliado(s)` : 'Afiliados'}
        accion={
          <div className="flex flex-wrap items-end gap-2">
            <input type="search" placeholder="Documento o nombre" value={texto} onChange={(e) => { setTexto(e.target.value); setPagina(0) }} aria-label="Buscar"
              className="w-48 rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
            <FiltroLista etiqueta="EESS" todos="Todos los EESS" opciones={opcionesEess} seleccion={eessSel}
              alCambiar={(v) => { setEessSel(v); setPagina(0) }} />
            <FiltroLista etiqueta="Ocupación" todos="Todas las ocupaciones" opciones={opcionesOcup} seleccion={ocupSel}
              alCambiar={(v) => { setOcupSel(v); setPagina(0) }} />
            {verLaboral && (
              <Selector aria-label="Condición" value={condicion} onChange={(e) => { setCondicion(e.target.value); setPagina(0) }}>
                <option value="">Toda condición</option>
                {CONDICIONES.map((c) => <option key={c.valor} value={c.valor}>{c.texto}</option>)}
              </Selector>
            )}
            <Selector aria-label="Estado" value={estado} onChange={(e) => { setEstado(e.target.value); setPagina(0) }}>
              <option value="ACTIVO">Activos</option>
              <option value="DESAFILIADO">Desafiliados</option>
              <option value="TODOS">Todos</option>
            </Selector>
          </div>
        }
      >
        {lista.isLoading && <Cargando />}
        {lista.error && <Aviso>{mensajeDeError(lista.error)}</Aviso>}
        {lista.data && filtrados.length === 0 && <Vacio>No hay afiliados con estos filtros.</Vacio>}
        {visibles.length > 0 && (
          <div className="-mx-5 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-2">Afiliado</th>
                  <th className="px-2 py-2">Establecimiento</th>
                  <th className="px-2 py-2">Ocupación</th>
                  {verLaboral && <th className="px-2 py-2">Condición</th>}
                  <th className="px-2 py-2">Afiliación</th>
                  <th className="px-5 py-2">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibles.map((a) => (
                  <tr key={a.id} onClick={() => setAbierto(a.id)} className="cursor-pointer hover:bg-slate-50">
                    <td className="px-5 py-2.5">
                      <button className="text-left font-medium text-slate-800 hover:text-marca-700" onClick={() => setAbierto(a.id)}>{a.nombreCompleto}</button>
                      <span className="block text-xs text-slate-500">{documento(a.dni, a.tipoDocumento)}{a.cargoSindical ? ` · ${a.cargoSindical}` : ''}</span>
                    </td>
                    <td className="px-2 py-2.5">{a.establecimiento.nombre}</td>
                    <td className="px-2 py-2.5 text-slate-600">{a.ocupacion.nombre}</td>
                    {verLaboral && <td className="whitespace-nowrap px-2 py-2.5">{a.laboral?.condicionLaboral}</td>}
                    <td className="tabular whitespace-nowrap px-2 py-2.5">{fecha(a.fechaAfiliacion)}</td>
                    <td className="px-5 py-2.5"><Insignia valor={a.estado} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {paginas > 1 && (
          <div className="mt-4 flex items-center justify-between text-sm text-slate-600">
            <span>Página {pagina + 1} de {paginas}</span>
            <div className="flex gap-2">
              <Boton variante="secundario" disabled={pagina === 0} onClick={() => setPagina((p) => p - 1)}>Anterior</Boton>
              <Boton variante="secundario" disabled={pagina >= paginas - 1} onClick={() => setPagina((p) => p + 1)}>Siguiente</Boton>
            </div>
          </div>
        )}
      </Tarjeta>

      <Dialogo abierto={abierto !== null} titulo={abierto === 'nuevo' ? 'Nuevo afiliado' : 'Ficha del afiliado'} alCerrar={() => setAbierto(null)} ancho="amplio">
        {abierto === 'nuevo' && <NuevoAfiliado alCerrar={() => setAbierto(null)} alCrear={(a) => setAbierto(a.id)} />}
        {typeof abierto === 'number' && <DetalleAfiliado key={abierto} id={abierto} alEliminar={(texto) => { setAbierto(null); avisar({ tipo: 'exito', texto }) }} />}
      </Dialogo>

      <Dialogo abierto={importar} titulo="Importar afiliados desde la nómina (Excel)" alCerrar={() => setImportar(false)} ancho="amplio">
        <ImportarNomina />
      </Dialogo>
    </>
  )
}

// ---------------------------------------------------------------- formulario

export type DatosFicha = Omit<FichaRequest, 'establecimientoId' | 'ocupacionId'> & { establecimientoId: string; ocupacionId: string }

function fichaVacia(): DatosFicha {
  return { tipoDocumento: 'DNI', dni: '', apellidoPaterno: '', apellidoMaterno: '', nombres: '', sexo: '', celular: '', email: '', establecimientoId: '', ocupacionId: '', fechaAfiliacion: hoyLima(), cargoSindical: '' }
}

function fichaDe(a: Afiliado): DatosFicha {
  return {
    tipoDocumento: a.tipoDocumento ?? 'DNI', dni: a.dni, apellidoPaterno: a.apellidoPaterno, apellidoMaterno: a.apellidoMaterno, nombres: a.nombres, sexo: a.sexo,
    celular: a.celular ?? '', email: a.email ?? '', establecimientoId: String(a.establecimiento.id), ocupacionId: String(a.ocupacion.id),
    fechaAfiliacion: a.fechaAfiliacion, cargoSindical: a.cargoSindical ?? '',
  }
}

function aRequest(f: DatosFicha): FichaRequest {
  const limpio = (s: string | null) => (s ?? '').trim() || null
  return {
    tipoDocumento: f.tipoDocumento, dni: f.dni, apellidoPaterno: f.apellidoPaterno.trim(), apellidoMaterno: f.apellidoMaterno.trim(), nombres: f.nombres.trim(), sexo: f.sexo,
    celular: limpio(f.celular), email: limpio(f.email), establecimientoId: Number(f.establecimientoId), ocupacionId: Number(f.ocupacionId),
    fechaAfiliacion: f.fechaAfiliacion, cargoSindical: limpio(f.cargoSindical),
  }
}

function CamposFicha({ f, set, errores, dniFijo = false }: { f: DatosFicha; set: (c: Partial<DatosFicha>) => void; errores: Record<string, string>; dniFijo?: boolean }) {
  const { eess, ocupaciones } = useCatalogos()
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className="grid grid-cols-[9rem_1fr] gap-2">
        <Selector etiqueta="Documento" name="tipoDocumento" value={f.tipoDocumento} disabled={dniFijo}
          onChange={(e) => set({ tipoDocumento: e.target.value as DatosFicha['tipoDocumento'] })}>
          <option value="DNI">DNI</option>
          <option value="CE">Carnet de Extranjería</option>
        </Selector>
        <Campo etiqueta="Número" name="dni" inputMode="numeric" maxLength={f.tipoDocumento === 'DNI' ? 8 : 12} value={f.dni} disabled={dniFijo}
          error={errores['ficha.dni'] ?? errores.dni}
          ayuda={f.tipoDocumento === 'CE' ? 'De 9 a 12 dígitos, con los ceros iniciales.' : undefined}
          onChange={(e) => set({ dni: e.target.value.replace(/\D/g, '') })} />
      </div>
      <Selector etiqueta="Sexo" name="sexo" value={f.sexo} onChange={(e) => set({ sexo: e.target.value })}>
        <option value="">Elige…</option><option value="F">Femenino</option><option value="M">Masculino</option>
      </Selector>
      <Campo etiqueta="Apellido paterno" name="apellidoPaterno" maxLength={60} value={f.apellidoPaterno} onChange={(e) => set({ apellidoPaterno: e.target.value })} />
      <Campo etiqueta="Apellido materno" name="apellidoMaterno" maxLength={60} value={f.apellidoMaterno} onChange={(e) => set({ apellidoMaterno: e.target.value })} />
      <div className="sm:col-span-2"><Campo etiqueta="Nombres" name="nombres" maxLength={80} value={f.nombres} onChange={(e) => set({ nombres: e.target.value })} /></div>
      <Campo etiqueta="Celular (opcional)" name="celular" inputMode="numeric" maxLength={9} placeholder="9xxxxxxxx" value={f.celular ?? ''}
        error={errores['ficha.celular'] ?? errores.celular} onChange={(e) => set({ celular: e.target.value.replace(/\D/g, '') })} />
      <Campo etiqueta="Correo (opcional)" name="email" type="email" maxLength={150} value={f.email ?? ''} error={errores['ficha.email'] ?? errores.email} onChange={(e) => set({ email: e.target.value })} />
      <Selector etiqueta="Establecimiento" name="establecimientoId" value={f.establecimientoId} onChange={(e) => set({ establecimientoId: e.target.value })}>
        <option value="">Elige…</option>
        {eess.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
      </Selector>
      <Selector etiqueta="Ocupación" name="ocupacionId" value={f.ocupacionId} onChange={(e) => set({ ocupacionId: e.target.value })}>
        <option value="">Elige…</option>
        {ocupaciones.map((o) => <option key={o.id} value={o.id}>{o.nombre}</option>)}
      </Selector>
      <Campo etiqueta="Fecha de afiliación" name="fechaAfiliacion" type="date" max={hoyLima()} value={f.fechaAfiliacion} onChange={(e) => set({ fechaAfiliacion: e.target.value })} />
      <Campo etiqueta="Cargo sindical (opcional)" name="cargoSindical" maxLength={60} value={f.cargoSindical ?? ''} onChange={(e) => set({ cargoSindical: e.target.value })} />
    </div>
  )
}

function fichaCompleta(f: DatosFicha) {
  const docValido = f.tipoDocumento === 'DNI' ? /^\d{8}$/.test(f.dni) : /^\d{9,12}$/.test(f.dni)
  return docValido && f.apellidoPaterno.trim() && f.apellidoMaterno.trim() && f.nombres.trim() && f.sexo && f.establecimientoId && f.ocupacionId && f.fechaAfiliacion
}

function CamposLaboral({ l, set }: { l: LaboralRequest; set: (c: Partial<LaboralRequest>) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Selector etiqueta="Condición laboral" name="condicionLaboral" value={l.condicionLaboral} onChange={(e) => set({ condicionLaboral: e.target.value })}>
        <option value="">Elige…</option>
        {CONDICIONES.map((c) => <option key={c.valor} value={c.valor}>{c.texto}</option>)}
      </Selector>
      <div className="sm:col-span-2">
        <label htmlFor="observacion" className="mb-1 block text-sm font-medium text-slate-700">Observación (opcional)</label>
        <textarea id="observacion" rows={3} maxLength={2000} value={l.observacion ?? ''} onChange={(e) => set({ observacion: e.target.value })}
          className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
      </div>
    </div>
  )
}

/**
 * Alta en el padrón. Desde «Fichas de afiliación» llega con los datos de la ficha web (inicial)
 * y se envía a /api/fichas/{id}/registrar, que además deja la ficha como AFILIADA.
 */
export function NuevoAfiliado({ alCerrar, alCrear, inicial, ruta = '/api/afiliados' }: {
  alCerrar: () => void; alCrear: (a: Afiliado) => void
  inicial?: { ficha?: Partial<DatosFicha>; laboral?: Partial<LaboralRequest> }; ruta?: string
}) {
  const qc = useQueryClient()
  const avisar = useMensaje()
  const [f, setF] = useState<DatosFicha>(() => ({ ...fichaVacia(), ...inicial?.ficha }))
  const [l, setL] = useState<LaboralRequest>(() => ({ condicionLaboral: '', observacion: '', ...inicial?.laboral }))
  const [error, setError] = useState<{ texto: string; campos: Record<string, string> } | null>(null)

  const crear = useMutation({
    mutationFn: () => api<Afiliado>(ruta, { method: 'POST', body: { ficha: aRequest(f), laboral: { condicionLaboral: l.condicionLaboral, observacion: l.observacion?.trim() || null } } }),
    onSuccess: (a) => { qc.invalidateQueries({ queryKey: ['afiliados'] }); avisar({ tipo: 'exito', texto: `${a.nombreCompleto} registrado en el padrón.` }); alCrear(a) },
    onError: (e) => setError({ texto: mensajeDeError(e), campos: (e as { errores?: Record<string, string> }).errores ?? {} }),
  })

  function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    crear.mutate()
  }

  return (
    <form onSubmit={enviar} className="space-y-6">
      {error && <Aviso>{error.texto}</Aviso>}
      <Seccion titulo="Ficha"><CamposFicha f={f} set={(c) => setF((x) => ({ ...x, ...c }))} errores={error?.campos ?? {}} /></Seccion>
      <Seccion titulo="Datos laborales"><CamposLaboral l={l} set={(c) => setL((x) => ({ ...x, ...c }))} /></Seccion>
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton type="submit" cargando={crear.isPending} disabled={!fichaCompleta(f) || !l.condicionLaboral}>Registrar afiliado</Boton>
      </div>
    </form>
  )
}

function Seccion({ titulo, accion, children }: { titulo: string; accion?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
        <h3 className="text-sm font-semibold text-slate-800">{titulo}</h3>
        {accion}
      </div>
      {children}
    </section>
  )
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{etiqueta}</dt>
      <dd className="text-sm text-slate-800">{children || '—'}</dd>
    </div>
  )
}

// ---------------------------------------------------------------- detalle

function DetalleAfiliado({ id, alEliminar }: { id: number; alEliminar: (texto: string) => void }) {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const [modo, setModo] = useState<'ver' | 'ficha' | 'laboral' | 'desafiliar' | 'eliminar'>('ver')
  const setMensaje = useMensaje()
  const a = useQuery({ queryKey: ['afiliado', id], queryFn: () => api<Afiliado>(`/api/afiliados/${id}`) })
  const historial = useQuery({
    queryKey: ['historial-laboral', id],
    queryFn: () => api<HistorialLaboral[]>(`/api/afiliados/${id}/historial-laboral`),
    enabled: tiene('AFILIADOS_LABORAL:VER'),
  })

  function actualizado(texto: string) {
    setModo('ver')
    setMensaje({ tipo: 'exito', texto })
    qc.invalidateQueries({ queryKey: ['afiliado', id] })
    qc.invalidateQueries({ queryKey: ['afiliados'] })
    qc.invalidateQueries({ queryKey: ['historial-laboral', id] })
    qc.invalidateQueries({ queryKey: ['presente-lista'] })
    qc.invalidateQueries({ queryKey: ['presente-resumen'] })
  }

  const reafiliar = useMutation({
    mutationFn: () => api(`/api/afiliados/${id}/reafiliar`, { method: 'PATCH' }),
    onSuccess: () => actualizado('Afiliado reafiliado.'),
    onError: (e) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) }),
  })

  if (a.isLoading) return <Cargando />
  if (a.error || !a.data) return <Aviso>{mensajeDeError(a.error)}</Aviso>
  const x = a.data
  const editaFicha = tiene('AFILIADOS_FICHA:EDITAR')
  const editaLaboral = tiene('AFILIADOS_LABORAL:EDITAR')

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-lg font-semibold text-slate-900">{x.nombreCompleto}</p>
          <p className="text-sm text-slate-500">{documento(x.dni, x.tipoDocumento)} · {x.establecimiento.nombre}</p>
        </div>
        <Insignia valor={x.estado} />
      </div>

      {modo === 'ficha' && <EditarFicha a={x} alCancelar={() => setModo('ver')} alGuardar={() => actualizado('Ficha actualizada.')} />}
      {modo === 'laboral' && <EditarLaboral a={x} alCancelar={() => setModo('ver')} alGuardar={() => actualizado('Datos laborales actualizados.')} />}
      {modo === 'desafiliar' && <Desafiliar a={x} alCancelar={() => setModo('ver')} alGuardar={() => actualizado('Afiliado desafiliado.')} />}
      {modo === 'eliminar' && (
        <EliminarRegistro a={x} alCancelar={() => setModo('ver')} alEliminar={() => {
          qc.invalidateQueries({ queryKey: ['afiliados'] })
          qc.invalidateQueries({ queryKey: ['presente-lista'] })
          qc.invalidateQueries({ queryKey: ['presente-resumen'] })
          qc.removeQueries({ queryKey: ['afiliado', id] })
          alEliminar(`Se eliminó el registro de ${x.nombreCompleto} (${documento(x.dni, x.tipoDocumento)}). Quedó constancia en la auditoría.`)
        }} />
      )}

      {modo === 'ver' && (
        <>
          <Seccion titulo="Ficha" accion={editaFicha && <Boton variante="fantasma" onClick={() => setModo('ficha')}>Editar</Boton>}>
            <dl className="grid gap-4 sm:grid-cols-3">
              <Dato etiqueta="Sexo">{x.sexo === 'F' ? 'Femenino' : 'Masculino'}</Dato>
              <Dato etiqueta="Celular">{x.celular}</Dato>
              <Dato etiqueta="Correo">{x.email}</Dato>
              <Dato etiqueta="Ocupación">{x.ocupacion.nombre}</Dato>
              <Dato etiqueta="Fecha de afiliación">{fecha(x.fechaAfiliacion)}</Dato>
              <Dato etiqueta="Cargo sindical">{x.cargoSindical}</Dato>
            </dl>
          </Seccion>

          {x.laboral && (
            <Seccion titulo="Datos laborales" accion={editaLaboral && <Boton variante="fantasma" onClick={() => setModo('laboral')}>Editar</Boton>}>
              <dl className="grid gap-4 sm:grid-cols-3">
                <Dato etiqueta="Condición laboral">{x.laboral.condicionLaboral}</Dato>
                <div className="sm:col-span-2"><Dato etiqueta="Observación"><span className="whitespace-pre-line">{x.laboral.observacion}</span></Dato></div>
              </dl>
              {!!historial.data?.length && (
                <div className="mt-4">
                  <p className="mb-1 text-xs font-medium text-slate-500">Cambios de condición</p>
                  <ul className="space-y-1 text-sm text-slate-600">
                    {historial.data.map((h, i) => (
                      <li key={i}>{fechaHora(h.fecha)}: {h.condicionAnterior ?? '—'} → <strong>{h.condicionNueva}</strong></li>
                    ))}
                  </ul>
                </div>
              )}
            </Seccion>
          )}

          <Seccion titulo="Afiliación">
            {x.estado === 'DESAFILIADO' ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-600">Desafiliado el {fecha(x.fechaDesafiliacion)}{x.motivoDesafiliacion ? `: ${x.motivoDesafiliacion}` : '.'}</p>
                {editaFicha && <Boton variante="secundario" cargando={reafiliar.isPending} onClick={() => confirm('¿Reafiliar a esta persona?') && reafiliar.mutate()}>Reafiliar</Boton>}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-slate-600">Afiliado activo desde el {fecha(x.fechaAfiliacion)}.</p>
                {editaFicha && <Boton variante="secundario" className="text-red-700" onClick={() => setModo('desafiliar')}>Desafiliar</Boton>}
              </div>
            )}
          </Seccion>

          {tiene('AFILIADOS_ELIMINAR:EDITAR') && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-red-200 bg-red-50/50 px-4 py-3">
              <p className="text-xs text-red-800">
                ¿Se registró por error (persona equivocada o duplicada)? Puedes eliminar el registro por completo.
                Solo si no tiene aportes ni exoneraciones.
              </p>
              <Boton variante="secundario" className="text-red-700" onClick={() => setModo('eliminar')}>Eliminar registro erróneo</Boton>
            </div>
          )}
        </>
      )}
    </div>
  )
}

function EliminarRegistro({ a, alCancelar, alEliminar }: { a: Afiliado; alCancelar: () => void; alEliminar: () => void }) {
  const [motivo, setMotivo] = useState('')
  const [confirmacion, setConfirmacion] = useState('')
  const [error, setError] = useState<string | null>(null)
  const eliminar = useMutation({
    mutationFn: () => api(`/api/afiliados/${a.id}/eliminar`, { method: 'POST', body: { motivo: motivo.trim(), dniConfirmacion: confirmacion } }),
    onSuccess: alEliminar,
    onError: (e) => setError(mensajeDeError(e)),
  })
  return (
    <form onSubmit={(e) => { e.preventDefault(); setError(null); eliminar.mutate() }} className="space-y-4">
      <Aviso>
        <strong>Esto no se puede deshacer.</strong> El registro de {a.nombreCompleto} desaparecerá de todas las listas.
        Úsalo solo para registros hechos por error. Si la persona dejó el sindicato, usa <em>Desafiliar</em>.
      </Aviso>
      {error && <Aviso>{error}</Aviso>}
      <div>
        <label htmlFor="motivo-eliminar" className="mb-1 block text-sm font-medium text-slate-700">Motivo</label>
        <textarea id="motivo-eliminar" rows={2} maxLength={300} value={motivo} onChange={(e) => setMotivo(e.target.value)}
          placeholder="Ej.: registro duplicado; la persona ya figura con su carnet de extranjería"
          className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
      </div>
      <Campo etiqueta={`Para confirmar, escribe el documento: ${a.dni}`} name="confirmacion" inputMode="numeric" autoComplete="off"
        value={confirmacion} onChange={(e) => setConfirmacion(e.target.value.replace(/\D/g, ''))} />
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCancelar}>Cancelar</Boton>
        <Boton type="submit" variante="peligro" cargando={eliminar.isPending} disabled={motivo.trim().length < 10 || confirmacion !== a.dni}>
          Eliminar definitivamente
        </Boton>
      </div>
    </form>
  )
}

function EditarFicha({ a, alCancelar, alGuardar }: { a: Afiliado; alCancelar: () => void; alGuardar: () => void }) {
  const [f, setF] = useState<DatosFicha>(() => fichaDe(a))
  const [error, setError] = useState<{ texto: string; campos: Record<string, string> } | null>(null)
  const guardar = useMutation({
    mutationFn: () => api(`/api/afiliados/${a.id}/ficha`, { method: 'PUT', body: aRequest(f) }),
    onSuccess: alGuardar,
    onError: (e) => setError({ texto: mensajeDeError(e), campos: (e as { errores?: Record<string, string> }).errores ?? {} }),
  })
  return (
    <form onSubmit={(e) => { e.preventDefault(); setError(null); guardar.mutate() }} className="space-y-4">
      {error && <Aviso>{error.texto}</Aviso>}
      <CamposFicha f={f} set={(c) => setF((x) => ({ ...x, ...c }))} errores={error?.campos ?? {}} />
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCancelar}>Cancelar</Boton>
        <Boton type="submit" cargando={guardar.isPending} disabled={!fichaCompleta(f)}>Guardar ficha</Boton>
      </div>
    </form>
  )
}

function EditarLaboral({ a, alCancelar, alGuardar }: { a: Afiliado; alCancelar: () => void; alGuardar: () => void }) {
  const [l, setL] = useState<LaboralRequest>({ condicionLaboral: a.laboral?.condicionLaboral ?? '', observacion: a.laboral?.observacion ?? '' })
  const [error, setError] = useState<string | null>(null)
  const guardar = useMutation({
    mutationFn: () => api(`/api/afiliados/${a.id}/laboral`, { method: 'PUT', body: { condicionLaboral: l.condicionLaboral, observacion: l.observacion?.trim() || null } }),
    onSuccess: alGuardar,
    onError: (e) => setError(mensajeDeError(e)),
  })
  return (
    <form onSubmit={(e) => { e.preventDefault(); setError(null); guardar.mutate() }} className="space-y-4">
      {error && <Aviso>{error}</Aviso>}
      <CamposLaboral l={l} set={(c) => setL((x) => ({ ...x, ...c }))} />
      <p className="text-xs text-slate-500">Si cambias la condición laboral, el cambio queda en el historial.</p>
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCancelar}>Cancelar</Boton>
        <Boton type="submit" cargando={guardar.isPending} disabled={!l.condicionLaboral}>Guardar</Boton>
      </div>
    </form>
  )
}

function Desafiliar({ a, alCancelar, alGuardar }: { a: Afiliado; alCancelar: () => void; alGuardar: () => void }) {
  const [fechaBaja, setFechaBaja] = useState(hoyLima())
  const [motivo, setMotivo] = useState('')
  const [error, setError] = useState<string | null>(null)
  const guardar = useMutation({
    mutationFn: () => api(`/api/afiliados/${a.id}/desafiliar`, { method: 'PATCH', body: { fecha: fechaBaja, motivo: motivo.trim() || null } }),
    onSuccess: alGuardar,
    onError: (e) => setError(mensajeDeError(e)),
  })
  return (
    <form onSubmit={(e) => { e.preventDefault(); setError(null); guardar.mutate() }} className="space-y-4">
      <Aviso tipo="info">La persona no se borra: queda como desafiliada y deja de contar para el Presente Navideño. Se puede reafiliar después.</Aviso>
      {error && <Aviso>{error}</Aviso>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo etiqueta="Fecha de desafiliación" name="fechaBaja" type="date" max={hoyLima()} min={a.fechaAfiliacion} value={fechaBaja} onChange={(e) => setFechaBaja(e.target.value)} />
        <Campo etiqueta="Motivo" name="motivoBaja" maxLength={200} placeholder="Ej.: renuncia escrita, cese, fallecimiento" value={motivo} onChange={(e) => setMotivo(e.target.value)} />
      </div>
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCancelar}>Cancelar</Boton>
        <Boton type="submit" variante="peligro" cargando={guardar.isPending}>Desafiliar</Boton>
      </div>
    </form>
  )
}

// ---------------------------------------------------------------- importación

function ImportarNomina() {
  const qc = useQueryClient()
  const [archivo, setArchivo] = useState<File | null>(null)
  const [r, setR] = useState<ImportacionNomina | null>(null)
  const [error, setError] = useState<string | null>(null)

  const importar = useMutation({
    mutationFn: (simulacion: boolean) => {
      const datos = new FormData()
      datos.append('archivo', archivo as File)
      return api<ImportacionNomina>(`/api/afiliados/importar?simulacion=${simulacion}`, { method: 'POST', body: datos })
    },
    onMutate: () => setError(null),
    onSuccess: (res) => {
      setR(res)
      if (!res.simulacion) {
        qc.invalidateQueries({ queryKey: ['afiliados'] })
        qc.invalidateQueries({ queryKey: ['presente-lista'] })
        qc.invalidateQueries({ queryKey: ['presente-resumen'] })
      }
    },
    onError: (e) => setError(mensajeDeError(e)),
  })

  const noReconocidos = r ? [...Object.entries(r.establecimientosNoReconocidos).map(([k, v]) => `EESS «${k}» (${v})`), ...Object.entries(r.ocupacionesNoReconocidas).map(([k, v]) => `Ocupación «${k}» (${v})`)] : []

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Primero se <strong>simula</strong> (no guarda nada). Solo se importan las filas sin errores; los DNI ya registrados se saltan.
        Los aportes de los meses se importan aparte, desde <em>Aportes</em>.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <input type="file" accept=".xlsx,.xls" onChange={(e) => { setArchivo(e.target.files?.[0] ?? null); setR(null) }}
          className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-slate-200" />
        <Boton variante="secundario" disabled={!archivo} cargando={importar.isPending && importar.variables} onClick={() => importar.mutate(true)}>Simular</Boton>
        <Boton disabled={!archivo || !r?.simulacion || r.listasParaImportar === 0} cargando={importar.isPending && importar.variables === false} onClick={() => importar.mutate(false)}>
          Importar {r?.simulacion ? r.listasParaImportar : ''} afiliado(s)
        </Boton>
      </div>
      {error && <Aviso>{error}</Aviso>}
      {r && (
        <>
          <Aviso tipo={r.simulacion ? 'info' : 'exito'}>
            {r.simulacion ? 'Simulación (no se guardó nada)' : 'Importación guardada'}: {r.filasLeidas} filas leídas,{' '}
            <strong>{r.simulacion ? `${r.listasParaImportar} listas para importar` : `${r.importadas} importadas`}</strong>, {r.yaRegistradas} ya registradas,{' '}
            <strong>{r.conErrores} con errores</strong>{r.advertencias.length ? `, ${r.advertencias.length} advertencias` : ''}.
          </Aviso>
          {noReconocidos.length > 0 && (
            <Aviso tipo="info">
              No reconocidos en el catálogo: {noReconocidos.join(' · ')}. Agrega la equivalencia o el establecimiento en el catálogo y vuelve a simular.
            </Aviso>
          )}
          <TablaIncidencias titulo="Errores (no se importan)" filas={r.errores} />
          <TablaIncidencias titulo="Advertencias (se importan)" filas={r.advertencias} />
        </>
      )}
    </div>
  )
}

function TablaIncidencias({ titulo, filas }: { titulo: string; filas: { fila: number; dni: string; detalle: string }[] }) {
  if (!filas.length) return null
  return (
    <div>
      <p className="mb-1 text-sm font-medium text-slate-700">{titulo}</p>
      <div className="max-h-64 overflow-y-auto rounded-lg ring-1 ring-slate-200">
        <table className="min-w-full text-sm">
          <thead className="sticky top-0 bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr><th className="px-3 py-2">Fila</th><th className="px-3 py-2">DNI</th><th className="px-3 py-2">Detalle</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filas.map((i, n) => <tr key={n}><td className="tabular px-3 py-1.5">{i.fila}</td><td className="tabular px-3 py-1.5">{i.dni}</td><td className="px-3 py-1.5">{i.detalle}</td></tr>)}
          </tbody>
        </table>
      </div>
    </div>
  )
}
