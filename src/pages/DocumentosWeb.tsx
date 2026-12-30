import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Aviso, Boton, Cargando, Dialogo, Encabezado, Tarjeta } from '../components/ui'
import { useMensaje } from '../components/Toasts'
import { api, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { hoyLima } from '../lib/formato'
import type { ArteDocumento } from '../sitio/artesDocumentos'
import SeccionDocumentos from '../sitio/SeccionDocumentos'
import { documentosPublicos, TIPOS_DOC, type TarjetaDocumento } from '../sitio/publico'

type Fila = TarjetaDocumento & { clave: number }

const ARTES: [ArteDocumento, string][] = [['cubos', 'Cubos'], ['red', 'Red'], ['malla', 'Malla'], ['nube', 'Nube de puntos'], ['esfera', 'Esfera'], ['ondas', 'Ondas']]
let siguiente = 1
const nueva = (): Fila => ({ clave: siguiente++, etiqueta: '', titulo: '', texto: '', boton: 'Ver documento', arte: 'malla', numero: null, copiar: null, documentoId: null, activo: true, mostrarBoton: true })
const datos = (filas: Fila[]) => filas.map(({ etiqueta, titulo, texto, boton, arte, numero, copiar, documentoId, activo, mostrarBoton }) => ({
  etiqueta: etiqueta.trim(), titulo: titulo.trim(), texto: texto.trim(), boton: boton.trim(), arte,
  numero: numero?.trim() || null, copiar: copiar?.trim() || null, documentoId, activo, mostrarBoton: mostrarBoton !== false,
}))

/** Web: Documentos institucionales. Las tarjetas de la sección «Transparencia» de la portada. */
export default function DocumentosWeb() {
  const consulta = useQuery({ queryKey: ['web-documentos-institucionales'], queryFn: () => api<TarjetaDocumento[]>('/api/web/documentos-institucionales') })
  return (
    <div className="space-y-6">
      <Encabezado titulo="Documentos institucionales"
        descripcion="Las tarjetas de la sección «Transparencia» de la portada: textos, ilustración y el PDF que abre cada botón. Los PDF se suben en el módulo Documentos, como públicos." />
      {consulta.isPending ? <Cargando /> : consulta.isError ? <Aviso>{mensajeDeError(consulta.error)}</Aviso>
        : <Editor key={JSON.stringify(consulta.data)} inicial={consulta.data} />}
    </div>
  )
}

function Editor({ inicial }: { inicial: TarjetaDocumento[] }) {
  const { tiene } = useAuth()
  const puedeEditar = tiene('COMUNICADOS:EDITAR')
  const qc = useQueryClient()
  const setMensaje = useMensaje()
  const docs = useQuery({ queryKey: ['publico-documentos'], queryFn: documentosPublicos })
  const [filas, setFilas] = useState<Fila[]>(() => inicial.map((t) => ({ ...t, clave: siguiente++ })))
  const [abierta, setAbierta] = useState<number | null>(null)
  const puedeAdjuntar = puedeEditar && tiene('DOCUMENTOS:EDITAR')
  const [adjuntando, setAdjuntando] = useState<Fila | null>(null)

  const hayCambios = JSON.stringify(datos(filas)) !== JSON.stringify(datos(inicial.map((t) => ({ ...t, clave: 0 }))))
  const incompleta = filas.find((f) => !f.etiqueta.trim() || !f.titulo.trim() || !f.texto.trim() || !f.boton.trim())
  const repetido = filas.find((f, i) => f.documentoId && filas.findIndex((g) => g.documentoId === f.documentoId) !== i)
  const error = incompleta ? `La tarjeta «${incompleta.etiqueta.trim() || 'sin etiqueta'}» necesita etiqueta, título, texto y botón.`
    : repetido ? 'Un mismo documento está vinculado a dos tarjetas.'
      : filas.some((f) => f.titulo.split('\n').length > 3) ? 'El título admite hasta 3 líneas.'
        : !filas.length ? 'Debe quedar al menos una tarjeta.' : null

  const guardar = useMutation({
    mutationFn: () => api<TarjetaDocumento[]>('/api/web/documentos-institucionales', { method: 'PUT', body: { tarjetas: datos(filas) } }),
    onSuccess: (r) => {
      qc.setQueryData(['web-documentos-institucionales'], r)
      qc.invalidateQueries({ queryKey: ['publico-documentos-institucionales'] })
      setMensaje({ tipo: 'exito', texto: 'Publicado: la portada ya muestra las tarjetas actualizadas.' })
    },
    onError: (e) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) }),
  })

  const cambiar = <K extends keyof Fila>(clave: number, campo: K, valor: Fila[K]) =>
    setFilas((x) => x.map((f) => (f.clave === clave ? { ...f, [campo]: valor } : f)))
  const mover = (i: number, d: -1 | 1) => setFilas((x) => { const c = [...x]; [c[i], c[i + d]] = [c[i + d], c[i]]; return c })
  const quitar = (clave: number) => setFilas((x) => x.filter((f) => f.clave !== clave))
  const agregar = () => { const f = nueva(); setFilas((x) => [...x, f]); setAbierta(f.clave) }

  const campo = 'w-full rounded-lg border-0 px-3 py-2 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600 disabled:bg-slate-50'
  const etiqueta = 'block text-xs font-semibold uppercase tracking-wide text-slate-500'

  return (
    <div className="space-y-6">
      <Tarjeta titulo="Tarjetas" accion={<span className="text-xs text-slate-500">Se muestran de a dos por fila, en este orden</span>}>
        <ol className="space-y-2">
          {filas.map((f, i) => {
            const abiertaEsta = abierta === f.clave
            const doc = docs.data?.find((x) => x.id === f.documentoId)
            return (
              <li key={f.clave} className={`rounded-xl ring-1 ${f.activo ? 'ring-slate-200' : 'bg-slate-50 ring-slate-200'}`}>
                <div className="flex items-center gap-2 p-2">
                  <span className="grid size-7 flex-none place-items-center rounded-lg bg-marca-50 text-xs font-bold text-marca-700">{i + 1}</span>
                  <button type="button" className="min-w-0 flex-1 text-left" onClick={() => setAbierta(abiertaEsta ? null : f.clave)} aria-expanded={abiertaEsta}>
                    <span className="block truncate text-xs font-semibold uppercase tracking-wide text-slate-500">{f.etiqueta || 'Nueva tarjeta'}{!f.activo && ' · oculta'}</span>
                    <span className="block truncate text-sm font-medium text-slate-900">{f.titulo.replace(/\*/g, '').replace(/\n/g, ' ') || 'Sin título'}</span>
                    <span className="block truncate text-xs text-slate-500">{f.mostrarBoton === false ? 'Botón oculto' : doc ? `📄 ${doc.titulo}` : f.numero ? `Busca el PDF por número: ${f.numero}` : 'Sin PDF: el botón dice «próximamente»'}</span>
                  </button>
                  {puedeEditar && (
                    <span className="flex flex-none">
                      <button type="button" className="rounded-md px-1.5 py-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={i === 0} onClick={() => mover(i, -1)} aria-label="Subir">↑</button>
                      <button type="button" className="rounded-md px-1.5 py-1 text-slate-500 hover:bg-slate-100 disabled:opacity-30" disabled={i === filas.length - 1} onClick={() => mover(i, 1)} aria-label="Bajar">↓</button>
                    </span>
                  )}
                  <button type="button" className="flex-none rounded-lg px-3 py-1.5 text-sm font-medium text-marca-700 ring-1 ring-inset ring-marca-600/30 hover:bg-marca-50" onClick={() => setAbierta(abiertaEsta ? null : f.clave)}>
                    {abiertaEsta ? 'Cerrar' : puedeEditar ? 'Editar' : 'Ver'}
                  </button>
                </div>
                {abiertaEsta && (
                  <div className="grid gap-3 border-t border-slate-100 p-3 sm:grid-cols-2">
                    <label className="space-y-1"><span className={etiqueta}>Etiqueta (arriba, en celeste)</span>
                      <input className={campo} value={f.etiqueta} maxLength={40} placeholder="Ej.: Ministerio de Trabajo" disabled={!puedeEditar} onChange={(e) => cambiar(f.clave, 'etiqueta', e.target.value)} />
                    </label>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <label htmlFor={`boton-${f.clave}`} className={etiqueta}>Texto del botón</label>
                        <label className="flex cursor-pointer items-center gap-1.5 text-xs font-medium text-slate-600">
                          <input type="checkbox" className="size-4 accent-marca-700" checked={f.mostrarBoton !== false} disabled={!puedeEditar}
                            onChange={(e) => cambiar(f.clave, 'mostrarBoton', e.target.checked)} />
                          Mostrar el botón
                        </label>
                      </div>
                      <input id={`boton-${f.clave}`} className={campo} value={f.boton} maxLength={40} placeholder="Ver documento"
                        disabled={!puedeEditar || f.mostrarBoton === false} onChange={(e) => cambiar(f.clave, 'boton', e.target.value)} />
                      {f.mostrarBoton === false && <span className="block text-xs text-slate-500">Oculto: la tarjeta no muestra el botón del documento (ni «próximamente»).</span>}
                    </div>
                    <label className="space-y-1 sm:col-span-2"><span className={etiqueta}>Título</span>
                      <textarea className={campo} rows={2} value={f.titulo} maxLength={120} placeholder="Ej.: ROSSP N.° 25528-2024/MTPE" disabled={!puedeEditar} onChange={(e) => cambiar(f.clave, 'titulo', e.target.value)} />
                      <span className="block text-xs text-slate-500">Lo que pongas entre <b>*asteriscos*</b> sale en dorado. Con Enter partes el título en otra línea (hasta 3).</span>
                    </label>
                    <label className="space-y-1 sm:col-span-2"><span className={etiqueta}>Texto</span>
                      <textarea className={campo} rows={2} value={f.texto} maxLength={300} disabled={!puedeEditar} onChange={(e) => cambiar(f.clave, 'texto', e.target.value)} />
                    </label>
                    <label className="space-y-1 sm:col-span-2"><span className={etiqueta}>PDF que abre el botón</span>
                      <select className={campo} value={f.documentoId ?? ''} disabled={!puedeEditar} onChange={(e) => cambiar(f.clave, 'documentoId', e.target.value ? Number(e.target.value) : null)}>
                        <option value="">Buscar por número (automático)</option>
                        {(docs.data ?? []).filter((x) => x.tieneArchivo).map((x) => (
                          <option key={x.id} value={x.id}>{TIPOS_DOC[x.tipo] ?? x.tipo}{x.numero ? ` N.° ${x.numero}` : ''} — {x.titulo}</option>
                        ))}
                      </select>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        {puedeAdjuntar && (
                          <button type="button" onClick={() => setAdjuntando(f)}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-marca-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-marca-800">
                            <span aria-hidden>📎</span> Adjuntar PDF
                          </button>
                        )}
                        <span>{puedeAdjuntar ? 'Sube el archivo aquí mismo, o elige uno ya subido en' : 'Aparecen los documentos'} <b>públicos con archivo</b> del módulo Documentos.</span>
                      </span>
                    </label>
                    <label className="space-y-1"><span className={etiqueta}>Número del documento</span>
                      <input className={campo} value={f.numero ?? ''} maxLength={40} placeholder="Ej.: 25528-2024/MTPE" disabled={!puedeEditar} onChange={(e) => cambiar(f.clave, 'numero', e.target.value)} />
                      <span className="block text-xs text-slate-500">Sirve para hallar el PDF si no eliges uno. Si es el N.° ROSSP, la tarjeta muestra el botón «Junta Directiva».</span>
                    </label>
                    <label className="space-y-1"><span className={etiqueta}>Botón «Copiar» (opcional)</span>
                      <input className={campo} value={f.copiar ?? ''} maxLength={40} placeholder="Ej.: 20614344629" disabled={!puedeEditar} onChange={(e) => cambiar(f.clave, 'copiar', e.target.value)} />
                      <span className="block text-xs text-slate-500">Si escribes algo, la tarjeta muestra un botón para copiarlo (por ejemplo, el RUC).</span>
                    </label>
                    <label className="space-y-1"><span className={etiqueta}>Ilustración</span>
                      <select className={campo} value={f.arte} disabled={!puedeEditar} onChange={(e) => cambiar(f.clave, 'arte', e.target.value as ArteDocumento)}>
                        {ARTES.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
                      </select>
                    </label>
                    <div className="flex items-end justify-between gap-2">
                      <label className="flex items-center gap-2 text-sm text-slate-700">
                        <input type="checkbox" className="size-4 accent-marca-700" checked={f.activo} disabled={!puedeEditar} onChange={(e) => cambiar(f.clave, 'activo', e.target.checked)} />
                        Mostrar en la portada
                      </label>
                      {puedeEditar && (
                        <button type="button" className="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-40" disabled={filas.length === 1}
                          onClick={() => quitar(f.clave)}>Quitar tarjeta</button>
                      )}
                    </div>
                  </div>
                )}
              </li>
            )
          })}
        </ol>
        {puedeEditar && (
          <>
            <button type="button" onClick={agregar} disabled={filas.length >= 30}
              className="mt-3 w-full rounded-xl border-2 border-dashed border-slate-300 py-2.5 text-sm font-semibold text-marca-700 hover:bg-marca-50 disabled:opacity-50">+ Agregar tarjeta</button>
            {error && hayCambios && <div className="mt-4"><Aviso>{error}</Aviso></div>}
            <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-4">
              <Boton onClick={() => guardar.mutate()} cargando={guardar.isPending} disabled={!hayCambios || !!error}>Guardar y publicar</Boton>
              <Boton variante="secundario" disabled={!hayCambios || guardar.isPending} onClick={() => setFilas(inicial.map((t) => ({ ...t, clave: siguiente++ })))}>Deshacer cambios</Boton>
              <span className={`text-sm font-medium ${hayCambios ? 'text-amber-700' : 'text-emerald-700'}`}>{hayCambios ? 'Cambios sin publicar' : 'Todo publicado'}</span>
            </div>
          </>
        )}
      </Tarjeta>

      <Dialogo abierto={!!adjuntando} titulo={adjuntando ? `Adjuntar PDF · ${adjuntando.etiqueta || 'nueva tarjeta'}` : ''} alCerrar={() => setAdjuntando(null)}>
        {adjuntando && (
          <AdjuntarPdf tarjeta={adjuntando} alCancelar={() => setAdjuntando(null)}
            alSubir={(id) => {
              cambiar(adjuntando.clave, 'documentoId', id)
              cambiar(adjuntando.clave, 'mostrarBoton', true)
              setAdjuntando(null)
              setMensaje({ tipo: 'exito', texto: 'PDF subido y vinculado a la tarjeta. Pulsa «Guardar y publicar» para que salga en la portada.' })
            }} />
        )}
      </Dialogo>

      <div>
        <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <span className="size-2 rounded-full bg-emerald-500" aria-hidden />Vista previa en la portada
        </p>
        <div className="overflow-hidden rounded-2xl ring-1 ring-slate-200">
          <SeccionDocumentos documentos={docs.data} tarjetas={filas} d={() => ({})} previa />
        </div>
      </div>
    </div>
  )
}

/**
 * Sube un PDF (o JPG/PNG) desde la misma tarjeta: lo registra en el módulo Documentos como PÚBLICO, con número
 * manual, y devuelve su id para vincularlo. Así no hace falta ir al módulo Documentos.
 */
function AdjuntarPdf({ tarjeta, alSubir, alCancelar }: { tarjeta: Fila; alSubir: (id: number) => void; alCancelar: () => void }) {
  const qc = useQueryClient()
  const sugerido = tarjeta.titulo.replace(/\*/g, '').replace(/\s*\n\s*/g, ' ').trim()
  const [archivo, setArchivo] = useState<File | null>(null)
  const [tipo, setTipo] = useState(/resoluci|^ra\b/i.test(sugerido) ? 'RESOLUCION' : /acta|constituci/i.test(tarjeta.etiqueta + sugerido) ? 'ACTA' : 'OTRO')
  const [numero, setNumero] = useState(tarjeta.numero ?? '')
  const [titulo, setTitulo] = useState(tarjeta.etiqueta && sugerido ? `${tarjeta.etiqueta}: ${sugerido}`.slice(0, 200) : sugerido)
  const [fecha, setFecha] = useState(hoyLima())
  const [error, setError] = useState<string | null>(null)

  const subir = useMutation({
    mutationFn: async () => {
      const doc = await api<{ id: number }>('/api/documentos', {
        method: 'POST',
        body: { tipo, numero: numero.trim() || null, numeroAutomatico: false, titulo: titulo.trim(), fechaDocumento: fecha, descripcion: null, visibilidad: 'PUBLICO' },
      })
      const fd = new FormData()
      fd.append('archivo', archivo!)
      try {
        await api(`/api/documentos/${doc.id}/archivo`, { method: 'POST', body: fd })
      } catch (e) {
        throw new Error(`Se creó el documento, pero no se pudo subir el archivo (${mensajeDeError(e)}). Adjúntalo en el módulo Documentos.`)
      }
      return doc.id
    },
    onSuccess: (id) => {
      qc.invalidateQueries({ queryKey: ['publico-documentos'] })
      alSubir(id)
    },
    onError: (e) => setError(e instanceof Error ? e.message : mensajeDeError(e)),
  })

  function enviar(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!archivo) { setError('Elige el archivo.'); return }
    if (!/\.(pdf|jpe?g|png)$/i.test(archivo.name)) { setError('El archivo debe ser PDF, JPG o PNG.'); return }
    if (archivo.size > 10 * 1024 * 1024) { setError('El archivo pesa más de 10 MB.'); return }
    if (!titulo.trim()) { setError('Escribe el título del documento.'); return }
    subir.mutate()
  }

  const campo = 'w-full rounded-lg border-0 px-3 py-2 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600'
  const etiqueta = 'block text-xs font-semibold uppercase tracking-wide text-slate-500'
  return (
    <form onSubmit={enviar} className="space-y-4">
      <label className="block space-y-1"><span className={etiqueta}>Archivo (PDF, JPG o PNG, hasta 10 MB)</span>
        <input type="file" accept="application/pdf,image/jpeg,image/png" onChange={(e) => setArchivo(e.target.files?.[0] ?? null)}
          className="block w-full text-sm text-slate-700 file:mr-3 file:rounded-lg file:border-0 file:bg-marca-700 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white hover:file:bg-marca-800" />
      </label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1"><span className={etiqueta}>Tipo</span>
          <select className={campo} value={tipo} onChange={(e) => setTipo(e.target.value)}>
            {['RESOLUCION', 'ACTA', 'CONVENIO', 'OFICIO', 'INFORME', 'OTRO'].map((t) => <option key={t} value={t}>{TIPOS_DOC[t]}</option>)}
          </select>
        </label>
        <label className="space-y-1"><span className={etiqueta}>Fecha del documento</span>
          <input type="date" className={campo} value={fecha} max={hoyLima()} onChange={(e) => setFecha(e.target.value)} />
        </label>
        <label className="space-y-1 sm:col-span-2"><span className={etiqueta}>Número (opcional)</span>
          <input className={campo} value={numero} maxLength={40} placeholder="Ej.: 25528-2024/MTPE" onChange={(e) => setNumero(e.target.value)} />
        </label>
        <label className="space-y-1 sm:col-span-2"><span className={etiqueta}>Título del documento</span>
          <input className={campo} value={titulo} maxLength={200} onChange={(e) => setTitulo(e.target.value)} />
        </label>
      </div>
      <p className="text-xs text-slate-500">Se guarda en el módulo <b>Documentos</b> como <b>Público</b> (cualquiera puede verlo desde la portada) y queda vinculado a esta tarjeta.</p>
      {error && <Aviso>{error}</Aviso>}
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCancelar} disabled={subir.isPending}>Cancelar</Boton>
        <Boton type="submit" cargando={subir.isPending}>Subir y vincular</Boton>
      </div>
    </form>
  )
}
