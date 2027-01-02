import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Aviso, Boton, Cargando, Dialogo, Encabezado, Insignia, Selector, Tarjeta, Vacio } from '../components/ui'
import { useMensaje } from '../components/Toasts'
import { api, descargar, mensajeDeError, verArchivo } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fecha, fechaHora, hoyLima } from '../lib/formato'
import type { Catalogo } from '../lib/tipos'
import { NuevoAfiliado, type DatosFicha } from './Afiliados'

/*
 * Fichas de afiliación recibidas por la web (solo las que la persona aceptó guardar).
 * Repositorio por año › mes › día. Flujo: LLENADA → (escaneo con firma y huella) FIRMADA → (alta) AFILIADA.
 * Acceso por cargo (módulo FICHAS; desde V37 toda la Junta Directiva tiene EDITAR y la SG APROBAR; se ajusta en Usuarios › Cargos):
 *   VER: consultar · EDITAR: subir escaneo y observar (registrar en el padrón pide además permisos de Afiliados) · APROBAR: además eliminar.
 */

type Estado = 'LLENADA' | 'FIRMADA' | 'OBSERVADA' | 'AFILIADA'
type FichaResumen = {
  id: number; llenadaEn: string; nombreCompleto: string; tipoDocumento: string; documentoOculto: string
  establecimiento: string | null; estado: Estado; tieneEscaneo: boolean
}
type FichaDetalle = {
  id: number; llenadaEn: string; consentimientoEn: string; estado: Estado; observacion: string | null
  tipoDocumento: 'DNI' | 'CE'; documento: string; apellidoPaterno: string; apellidoMaterno: string; nombres: string
  nacimiento: string | null; sexo: string | null; celular: string | null; correo: string | null; direccion: string | null; distrito: string | null
  establecimiento: string | null; ris: string | null; cargo: string | null; condicion: 'NOMBRADO' | 'CAS' | 'OTRO' | null; condicionOtro: string | null
  afiliadoId: number | null; escaneo: { nombreArchivo: string; tipoContenido: string; tamanio: number; subidoEn: string } | null
}

const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Setiembre', 'Octubre', 'Noviembre', 'Diciembre']
const ESTADOS: { valor: Estado; texto: string }[] = [
  { valor: 'LLENADA', texto: 'Llenadas' }, { valor: 'FIRMADA', texto: 'Firmadas' }, { valor: 'OBSERVADA', texto: 'Observadas' }, { valor: 'AFILIADA', texto: 'Afiliadas' },
]
const CONDICION: Record<string, string> = { NOMBRADO: 'Nombrado (D.L. 276)', CAS: 'CAS (D.L. 1057)' }

/** «2026-12-31» de una fecha ISO, en hora de Lima. */
const horaLima = (iso: string) => new Intl.DateTimeFormat('es-PE', { timeZone: 'America/Lima', hour: 'numeric', minute: '2-digit' }).format(new Date(iso))
const diaLima = (iso: string) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(iso))

export default function Fichas() {
  const anioActual = Number(hoyLima().slice(0, 4))
  const [anio, setAnio] = useState(anioActual)
  const [mes, setMes] = useState<number | null>(Number(hoyLima().slice(5, 7)))
  const [estado, setEstado] = useState<Estado | null>(null)
  const [abierta, setAbierta] = useState<number | null>(null)

  const fichas = useQuery({ queryKey: ['fichas', anio], queryFn: () => api<FichaResumen[]>(`/api/fichas?anio=${anio}`) })

  const delMes = useMemo(() => (fichas.data ?? []).filter((f) => mes === null || Number(diaLima(f.llenadaEn).slice(5, 7)) === mes), [fichas.data, mes])
  const cuenta = (e: Estado) => delMes.filter((f) => f.estado === e).length
  const visibles = delMes.filter((f) => !estado || f.estado === estado)
  // Agrupadas por día (las más recientes primero, como llegan de la API)
  const porDia = useMemo(() => {
    const grupos = new Map<string, FichaResumen[]>()
    visibles.forEach((f) => { const d = diaLima(f.llenadaEn); grupos.set(d, [...(grupos.get(d) ?? []), f]) })
    return [...grupos.entries()]
  }, [visibles])

  return (
    <>
      <Encabezado titulo="Fichas de afiliación"
        descripcion="Fichas llenadas en la web por quienes aceptaron guardar una copia. Sube el escaneo con firma y huella y regístralas en el padrón." />

      <Tarjeta>
        <div className="flex flex-wrap items-end gap-3 border-b border-slate-100 px-4 py-3">
          <div className="w-28"><Selector etiqueta="Año" value={anio} onChange={(e) => setAnio(Number(e.target.value))}>
            {Array.from({ length: anioActual - 2025 + 1 }, (_, i) => anioActual - i).map((a) => <option key={a} value={a}>{a}</option>)}
          </Selector></div>
          <div className="w-40"><Selector etiqueta="Mes" value={mes ?? ''} onChange={(e) => setMes(e.target.value ? Number(e.target.value) : null)}>
            <option value="">Todo el año</option>
            {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </Selector></div>
          <div className="flex flex-wrap gap-1.5 pb-1" role="group" aria-label="Filtrar por estado">
            {ESTADOS.map((e) => (
              <button key={e.valor} type="button" aria-pressed={estado === e.valor} onClick={() => setEstado(estado === e.valor ? null : e.valor)}
                className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 transition ${estado === e.valor ? 'bg-marca-700 text-white ring-marca-700' : 'bg-white text-slate-600 ring-slate-200 hover:ring-marca-300'}`}>
                {e.texto} <span className="tabular-nums opacity-80">{cuenta(e.valor)}</span>
              </button>
            ))}
          </div>
        </div>

        {fichas.isLoading ? <Cargando /> : fichas.isError ? <div className="p-4"><Aviso>{mensajeDeError(fichas.error)}</Aviso></div>
          : porDia.length === 0 ? <Vacio>No hay fichas {estado ? 'con ese estado ' : ''}en {mes ? `${MESES[mes - 1].toLowerCase()} de ` : ''}{anio}.</Vacio>
          : (
            <div className="divide-y divide-slate-100">
              {porDia.map(([dia, lista]) => (
                <section key={dia}>
                  <h3 className="bg-slate-50 px-4 py-1.5 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {fecha(dia)} · {lista.length} ficha{lista.length === 1 ? '' : 's'}
                  </h3>
                  <ul className="divide-y divide-slate-100">
                    {lista.map((f) => (
                      <li key={f.id}>
                        <button type="button" onClick={() => setAbierta(f.id)}
                          className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-0.5 px-4 py-2.5 text-left hover:bg-marca-50/60 sm:grid-cols-[1fr_14rem_6.5rem]">
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-slate-900">{f.nombreCompleto}</span>
                            <span className="block text-xs text-slate-500">{f.tipoDocumento} {f.documentoOculto} · {horaLima(f.llenadaEn)}{f.tieneEscaneo ? ' · 📎 escaneo' : ''}</span>
                          </span>
                          <span className="hidden truncate text-sm text-slate-600 sm:block">{f.establecimiento ?? '—'}</span>
                          <span className="justify-self-end"><Insignia valor={f.estado} /></span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
      </Tarjeta>

      <p className="mt-3 text-xs text-slate-500">
        🔒 Datos personales (Ley 29733): solo los ve la Junta Directiva con acceso a «Fichas de afiliación». En la lista el documento va oculto.
      </p>

      <Dialogo abierto={abierta !== null} titulo="Ficha de afiliación" alCerrar={() => setAbierta(null)} ancho="amplio">
        {abierta !== null && <DetalleFicha key={abierta} id={abierta} alCerrar={() => setAbierta(null)} />}
      </Dialogo>
    </>
  )
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{etiqueta}</dt>
      <dd className="text-sm text-slate-900">{children || '—'}</dd>
    </div>
  )
}

/** Quita tildes y signos para comparar «C.S. CARLOS PHILLIPS» con «CS Carlos Phillips». */
const normal = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '')
function buscarEnCatalogo(lista: Catalogo[], texto: string | null): string {
  if (!texto) return ''
  const t = normal(texto)
  if (t.length < 3) return ''
  const exacto = lista.find((c) => normal(c.nombre) === t)
  const parecido = exacto ?? lista.find((c) => { const n = normal(c.nombre); return n.length > 3 && (n.includes(t) || t.includes(n)) })
  return parecido ? String(parecido.id) : ''
}

function DetalleFicha({ id, alCerrar }: { id: number; alCerrar: () => void }) {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const avisar = useMensaje()
  const [vista, setVista] = useState<'ficha' | 'observar' | 'registrar' | 'eliminar'>('ficha')
  const [observacion, setObservacion] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [verEscaneo, setVerEscaneo] = useState(false)

  const f = useQuery({ queryKey: ['ficha', id], queryFn: () => api<FichaDetalle>(`/api/fichas/${id}`) })
  const eess = useQuery({ queryKey: ['establecimientos'], queryFn: () => api<Catalogo[]>('/api/establecimientos'), staleTime: 300_000, enabled: vista === 'registrar' })
  const ocupaciones = useQuery({ queryKey: ['ocupaciones'], queryFn: () => api<Catalogo[]>('/api/ocupaciones'), staleTime: 300_000, enabled: vista === 'registrar' })

  // El nivel A (SG) da VER y APROBAR, no EDITAR: la SG también sube escaneos, observa y registra
  const puedeEditar = tiene('FICHAS:EDITAR') || tiene('FICHAS:APROBAR')
  const puedeRegistrar = puedeEditar && tiene('AFILIADOS_FICHA:EDITAR') && tiene('AFILIADOS_LABORAL:EDITAR')
  const puedeEliminar = tiene('FICHAS:APROBAR')

  const actualizar = (d: FichaDetalle) => { qc.setQueryData(['ficha', id], d); qc.invalidateQueries({ queryKey: ['fichas'] }) }

  const subir = useMutation({
    mutationFn: (archivo: File) => { const datos = new FormData(); datos.append('archivo', archivo); return api<FichaDetalle>(`/api/fichas/${id}/escaneo`, { method: 'POST', body: datos }) },
    onSuccess: (d) => { actualizar(d); setError(null); avisar({ tipo: 'exito', texto: 'Escaneo adjuntado: la ficha quedó como firmada.' }) },
    onError: (e) => setError(mensajeDeError(e)),
  })
  const observar = useMutation({
    mutationFn: () => api<FichaDetalle>(`/api/fichas/${id}/observar`, { method: 'PATCH', body: { observacion: observacion.trim() } }),
    onSuccess: (d) => { actualizar(d); setVista('ficha'); setObservacion('') },
    onError: (e) => setError(mensajeDeError(e)),
  })
  const eliminar = useMutation({
    mutationFn: () => api(`/api/fichas/${id}`, { method: 'DELETE' }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['fichas'] }); avisar({ tipo: 'exito', texto: 'Ficha eliminada.' }); alCerrar() },
    onError: (e) => setError(mensajeDeError(e)),
  })

  if (f.isLoading) return <Cargando />
  if (f.isError || !f.data) return <Aviso>{mensajeDeError(f.error)}</Aviso>
  const d = f.data
  const cerrada = d.estado === 'AFILIADA'

  if (vista === 'registrar') {
    if (eess.isLoading || ocupaciones.isLoading) return <Cargando texto="Preparando el alta…" />
    const inicial: { ficha: Partial<DatosFicha>; laboral: { condicionLaboral: string; observacion: string } } = {
      ficha: {
        tipoDocumento: d.tipoDocumento, dni: d.documento.replace(/\D/g, ''), apellidoPaterno: d.apellidoPaterno, apellidoMaterno: d.apellidoMaterno,
        nombres: d.nombres, sexo: d.sexo ?? '', celular: d.celular ?? '', email: d.correo ?? '',
        establecimientoId: buscarEnCatalogo(eess.data ?? [], d.establecimiento), ocupacionId: buscarEnCatalogo(ocupaciones.data ?? [], d.cargo),
      },
      laboral: { condicionLaboral: d.condicion === 'NOMBRADO' ? 'DL 276' : d.condicion === 'CAS' ? 'DL 1057' : '', observacion: `Alta desde la ficha web N° ${d.id}.` },
    }
    return (
      <div className="space-y-4">
        <Aviso tipo="info">
          Revisa los datos con la ficha firmada. Establecimiento y ocupación se eligieron por parecido con lo que escribió
          («{d.establecimiento ?? '—'}», «{d.cargo ?? '—'}»): confírmalos.
        </Aviso>
        <NuevoAfiliado inicial={inicial} ruta={`/api/fichas/${id}/registrar`} alCerrar={() => setVista('ficha')}
          alCrear={() => { qc.invalidateQueries({ queryKey: ['fichas'] }); qc.invalidateQueries({ queryKey: ['ficha', id] }); setVista('ficha') }} />
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {d.escaneo && (
        <Dialogo abierto={verEscaneo} titulo="Escaneo de la ficha firmada" ancho="visor" alCerrar={() => setVerEscaneo(false)}>
          <VisorEscaneo ruta={`/api/fichas/${id}/escaneo`} nombre={d.escaneo.nombreArchivo} alCerrar={() => setVerEscaneo(false)} />
        </Dialogo>
      )}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-lg font-semibold text-slate-900">{d.apellidoPaterno} {d.apellidoMaterno}, {d.nombres}</p>
          <p className="text-sm text-slate-500">Llenada el {fechaHora(d.llenadaEn)} · consentimiento de guardado aceptado ese momento</p>
        </div>
        <Insignia valor={d.estado} />
      </div>

      {error && <Aviso>{error}</Aviso>}
      {d.estado === 'OBSERVADA' && d.observacion && <Aviso tipo="info"><b>Observación:</b> {d.observacion}</Aviso>}
      {cerrada && <Aviso tipo="exito">Registrada en el padrón de afiliados{d.afiliadoId ? ` (afiliado N° ${d.afiliadoId})` : ''}.</Aviso>}

      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-3">
        <Dato etiqueta={d.tipoDocumento === 'CE' ? 'Carné de extranjería' : 'DNI'}>{d.documento}</Dato>
        <Dato etiqueta="Nacimiento">{d.nacimiento ? fecha(d.nacimiento) : ''}</Dato>
        <Dato etiqueta="Sexo">{d.sexo === 'F' ? 'Femenino' : d.sexo === 'M' ? 'Masculino' : ''}</Dato>
        <Dato etiqueta="Celular">{d.celular}</Dato>
        <Dato etiqueta="Correo">{d.correo}</Dato>
        <Dato etiqueta="Domicilio">{[d.direccion, d.distrito].filter(Boolean).join(' · ')}</Dato>
        <Dato etiqueta="Establecimiento">{d.establecimiento}</Dato>
        <Dato etiqueta="RIS">{d.ris}</Dato>
        <Dato etiqueta="Cargo u ocupación">{d.cargo}</Dato>
        <Dato etiqueta="Condición laboral">{d.condicion === 'OTRO' ? `Otro: ${d.condicionOtro ?? ''}` : d.condicion ? CONDICION[d.condicion] : ''}</Dato>
      </dl>

      {/* Escaneo de la ficha impresa con firma y huella */}
      <div className={`rounded-xl p-4 ring-1 ${d.escaneo ? 'bg-emerald-50/50 ring-emerald-200' : 'border-2 border-dashed border-slate-300 ring-transparent'}`}>
        {d.escaneo ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <p className="font-medium text-slate-900">📎 {d.escaneo.nombreArchivo}</p>
              <p className="text-xs text-slate-500">Ficha firmada · subida el {fechaHora(d.escaneo.subidoEn)} · {Math.max(1, Math.round(d.escaneo.tamanio / 1024))} KB</p>
            </div>
            <div className="flex gap-2">
              <Boton variante="secundario" onClick={() => setVerEscaneo(true)}>Ver escaneo</Boton>
              {puedeEditar && !cerrada && <SubirArchivo texto="Reemplazar" cargando={subir.isPending} alElegir={(a) => subir.mutate(a)} />}
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm">
              <p className="font-medium text-slate-900">Falta el escaneo de la ficha firmada</p>
              <p className="text-xs text-slate-500">Cuando entregue la ficha impresa con firma y huella, escanéala y súbela (PDF, JPG o PNG, máx. 10 MB).</p>
            </div>
            {puedeEditar && <SubirArchivo texto="Subir escaneo" cargando={subir.isPending} alElegir={(a) => subir.mutate(a)} />}
          </div>
        )}
      </div>

      {vista === 'observar' && (
        <div className="space-y-2">
          <label htmlFor="obs-ficha" className="block text-sm font-medium text-slate-700">¿Qué hay que corregir?</label>
          <textarea id="obs-ficha" rows={3} maxLength={500} value={observacion} onChange={(e) => setObservacion(e.target.value)}
            className="block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600" />
          <div className="flex justify-end gap-2">
            <Boton variante="secundario" onClick={() => setVista('ficha')}>Cancelar</Boton>
            <Boton onClick={() => observar.mutate()} cargando={observar.isPending} disabled={!observacion.trim()}>Guardar observación</Boton>
          </div>
        </div>
      )}

      {vista === 'eliminar' && (
        <Aviso>
          ¿Eliminar esta ficha y su escaneo? No se puede deshacer. Úsalo, por ejemplo, si la persona pidió borrar sus datos.
          <span className="mt-2 flex gap-2">
            <Boton variante="secundario" onClick={() => setVista('ficha')}>Cancelar</Boton>
            <Boton variante="peligro" onClick={() => eliminar.mutate()} cargando={eliminar.isPending}>Sí, eliminar</Boton>
          </span>
        </Aviso>
      )}

      {vista === 'ficha' && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-4">
          <div>{puedeEliminar && <Boton variante="secundario" onClick={() => setVista('eliminar')}>Eliminar</Boton>}</div>
          <div className="flex flex-wrap gap-2">
            {puedeEditar && !cerrada && <Boton variante="secundario" onClick={() => setVista('observar')}>Observar</Boton>}
            {puedeRegistrar && !cerrada && (
              <span title={d.escaneo ? undefined : 'Primero sube el escaneo de la ficha firmada'}>
                <Boton onClick={() => { setError(null); setVista('registrar') }} disabled={!d.escaneo}>Registrar en el padrón</Boton>
              </span>
            )}
          </div>
        </div>
      )}
      {puedeRegistrar && !cerrada && !d.escaneo && vista === 'ficha' && (
        <p className="-mt-3 text-right text-xs text-slate-500">«Registrar en el padrón» se habilita al subir el escaneo firmado.</p>
      )}
    </div>
  )
}

/** Escaneo de la ficha firmada en una ventana, sin descargarlo: PDF con su visor o imagen ajustada. */
function VisorEscaneo({ ruta, nombre, alCerrar }: { ruta: string; nombre: string; alCerrar: () => void }) {
  const [archivo, setArchivo] = useState<{ url: string; tipo: string } | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => {
    let url: string | null = null
    let vigente = true
    verArchivo(ruta).then((a) => { url = a.url; if (vigente) setArchivo(a); else URL.revokeObjectURL(a.url) }).catch((e) => { if (vigente) setError(mensajeDeError(e)) })
    return () => { vigente = false; if (url) URL.revokeObjectURL(url) }
  }, [ruta])
  return (
    <div className="space-y-3">
      {error && <Aviso>{error}</Aviso>}
      {!archivo && !error && <Cargando texto="Abriendo el escaneo…" />}
      {archivo && (archivo.tipo.startsWith('image/')
        ? <div className="max-h-[75vh] overflow-auto rounded-lg bg-slate-100 p-2"><img src={archivo.url} alt={`Escaneo: ${nombre}`} className="mx-auto h-auto max-w-full rounded shadow" /></div>
        // Algunos celulares no muestran PDF dentro de la página: se abre en una pestaña con su visor
        : navigator.pdfViewerEnabled === false
          ? <Aviso tipo="info">Este equipo no muestra el PDF dentro de la ventana. <a href={archivo.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline">Ábrelo aquí</a> o descárgalo.</Aviso>
          : <iframe title={`Escaneo: ${nombre}`} src={archivo.url} className="h-[75vh] w-full rounded-lg bg-slate-100 ring-1 ring-slate-200" />)}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="min-w-0 truncate text-xs text-slate-500">📎 {nombre}</p>
        <div className="flex gap-2">
          <Boton variante="secundario" onClick={() => descargar(ruta, nombre).catch((e) => setError(mensajeDeError(e)))}>Descargar</Boton>
          <Boton onClick={alCerrar}>Cerrar</Boton>
        </div>
      </div>
    </div>
  )
}

function SubirArchivo({ texto, cargando, alElegir }: { texto: string; cargando: boolean; alElegir: (a: File) => void }) {
  return (
    <label className={`inline-flex cursor-pointer items-center gap-2 rounded-lg bg-marca-700 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-marca-800 ${cargando ? 'pointer-events-none opacity-60' : ''}`}>
      {cargando ? 'Subiendo…' : texto}
      <input type="file" accept="application/pdf,image/jpeg,image/png" className="sr-only"
        onChange={(e) => { const a = e.target.files?.[0]; if (a) alElegir(a); e.target.value = '' }} />
    </label>
  )
}
