import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Reorder, useDragControls } from 'motion/react'
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { useMensaje } from '../components/Toasts'
import { Boton, Dialogo, Vacio } from '../components/ui'
import { api, mensajeDeError, urlDeImagen } from '../lib/api'
import { nombreDeCargo, useCargos } from '../lib/cargos'
import { fechaHora } from '../lib/formato'
import { leerVideo, NOMBRE_RED } from '../lib/video'
import type { Comunicado } from './Comunicados'

/** En la portada se ven 3 tarjetas a la vez en computadora; las demás aparecen con las flechas. */
const VISIBLES = 3
const PESTANAS = [
  ['PUBLICADO', 'En la web'],
  ['BORRADOR', 'Borradores'],
  ['ARCHIVADO', 'Archivados'],
] as const
type Estado = Comunicado['estado']
type Accion = 'publicar' | 'archivar' | 'eliminar' | 'fijar' | 'soltar'

const TRAZOS = {
  asa: 'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',
  subir: 'M12 19V5M5 12l7-7 7 7',
  bajar: 'M12 5v14M5 12l7 7 7-7',
  primero: 'M5 4h14M12 20V9M6 15l6-6 6 6',
  fijar: 'M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6ZM12 15v5',
  editar: 'M4 20h4L19 9l-4-4L4 16v4ZM13.5 6.5l4 4',
  borrar: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5',
}
function Icono({ d, grueso = 2 }: { d: string; grueso?: number }) {
  return <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={grueso} strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
}

/** Botón de ícono: 40 px, con su nombre para lectores de pantalla y al pasar el mouse. */
function BotonIcono({ nombre, d, activo = false, className = '', ...resto }: { nombre: string; d: string; activo?: boolean } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" title={nombre} aria-label={nombre} {...resto}
      className={`grid h-10 w-9 sm:w-10 flex-none place-items-center rounded-lg transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-marca-700 disabled:cursor-not-allowed disabled:opacity-30 ${activo ? 'bg-oro-500 text-marca-900 hover:bg-oro-300' : 'text-slate-600 enabled:hover:bg-marca-50 enabled:hover:text-marca-700'} ${className}`}>
      <Icono d={d} />
    </button>
  )
}

/** Imagen del comunicado, miniatura de YouTube o, si no tiene, su inicial. */
function Miniatura({ c }: { c: Comunicado }) {
  const video = leerVideo(c.videoUrl)
  const propia = useQuery({
    queryKey: ['comunicado-miniatura', c.id, c.actualizadoEn],
    queryFn: () => urlDeImagen(`/api/comunicados/${c.id}/imagen`),
    enabled: c.tieneImagen, staleTime: Infinity, retry: false,
  })
  const src = propia.data ?? (c.tieneImagen ? null : video?.miniatura)
  return (
    <span className="relative block aspect-video w-28 flex-none overflow-hidden rounded-lg bg-marca-700 sm:w-32">
      {src ? <img src={src} alt="" draggable={false} className="size-full object-cover" />
        : <span className="grid size-full place-items-center text-2xl font-bold text-white/80" aria-hidden>{c.titulo.charAt(0).toUpperCase()}</span>}
      {video && (
        <span className="absolute bottom-1 right-1 rounded bg-marca-900/85 px-1.5 py-0.5 text-[11px] font-semibold text-white">▶ {NOMBRE_RED[video.tipo]}</span>
      )}
    </span>
  )
}

type Gestos = {
  puedeEditar: boolean
  ocupado: boolean
  alVer: (c: Comunicado) => void
  alEditar: (c: Comunicado) => void
  alHacer: (c: Comunicado, que: Accion) => void
}

/** Título, resumen y datos de un comunicado. */
function Datos({ c, alVer, aviso }: { c: Comunicado; alVer: (c: Comunicado) => void; aviso?: ReactNode }) {
  const cargos = useCargos()
  return (
    <div className="min-w-0 flex-1 basis-52">
      <button type="button" onClick={() => alVer(c)} className="text-left text-[15px] font-semibold leading-snug text-slate-900 hover:text-marca-700 hover:underline">{c.titulo}</button>
      {c.resumen && <p className="mt-0.5 line-clamp-1 text-sm text-slate-600">{c.resumen}</p>}
      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
        {c.emisorCargo ? <span>{nombreDeCargo(cargos, c.emisorCargo)}</span> : <span className="font-medium text-amber-700">Sin «Emitido por»: no mostrará foto</span>}
        <span>{c.publicadoEn ? `Publicado ${fechaHora(c.publicadoEn)}` : `Creado ${fechaHora(c.creadoEn)}`}</span>
        {c.pdf && <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">PDF</span>}
        {aviso}
      </p>
    </div>
  )
}

/** Una publicación que se puede arrastrar desde el asa (también con el dedo) o mover con las flechas. */
function FilaPublicada({ c, lugar, total, puesto, alMover, alSoltar, ...g }: Gestos & {
  c: Comunicado; lugar: number; total: number
  /** Lugar en toda la web, contando desde 1 */
  puesto: number
  alMover: (c: Comunicado, a: number) => void
  alSoltar: () => void
}) {
  const arrastre = useDragControls()
  return (
    <Reorder.Item value={c.id} dragListener={false} dragControls={arrastre} onDragEnd={alSoltar}
      whileDrag={{ scale: 1.015, boxShadow: '0 18px 40px -12px rgb(6 30 84 / 0.45)', zIndex: 10 }}
      className="relative flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-white p-3 ring-1 ring-slate-200">
      {g.puedeEditar && (
        <span onPointerDown={(e) => { e.preventDefault(); arrastre.start(e) }} title="Arrastra para cambiar el lugar" aria-hidden
          className="-ml-1 grid h-12 w-7 flex-none cursor-grab touch-none place-items-center rounded text-slate-400 hover:bg-slate-100 hover:text-slate-700 active:cursor-grabbing">
          <Icono d={TRAZOS.asa} grueso={3} />
        </span>
      )}
      <span className={`grid size-8 flex-none place-items-center rounded-full text-sm font-bold ${puesto <= VISIBLES ? 'bg-marca-700 text-white' : 'bg-slate-100 text-slate-600'}`}>
        <span className="sr-only">Lugar </span>{puesto}
      </span>
      <Miniatura c={c} />
      <Datos c={c} alVer={g.alVer} aviso={puesto <= VISIBLES && <span className="font-semibold text-emerald-700">Se ve al entrar</span>} />
      {g.puedeEditar && (
        <div className="flex w-full flex-wrap items-center sm:ml-auto sm:w-auto">
          <BotonIcono nombre="Poner primero" d={TRAZOS.primero} disabled={lugar === 0 || g.ocupado} onClick={() => alMover(c, 0)} />
          <BotonIcono nombre="Subir" d={TRAZOS.subir} disabled={lugar === 0 || g.ocupado} onClick={() => alMover(c, lugar - 1)} />
          <BotonIcono nombre="Bajar" d={TRAZOS.bajar} disabled={lugar === total - 1 || g.ocupado} onClick={() => alMover(c, lugar + 1)} />
          <BotonIcono nombre={c.fijado ? 'Quitar de fijados' : 'Fijar arriba'} d={TRAZOS.fijar} activo={c.fijado} aria-pressed={c.fijado} disabled={g.ocupado} className="sm:mx-1"
            onClick={() => g.alHacer(c, c.fijado ? 'soltar' : 'fijar')} />
          <BotonIcono nombre="Editar" d={TRAZOS.editar} onClick={() => g.alEditar(c)} />
          <Boton variante="secundario" className="ml-auto sm:ml-1" disabled={g.ocupado} onClick={() => g.alHacer(c, 'archivar')}>Archivar</Boton>
        </div>
      )}
    </Reorder.Item>
  )
}

/** Borrador o archivado: no está en la web; se publica, se edita o se borra. */
function FilaGuardada({ c, ...g }: Gestos & { c: Comunicado }) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl bg-white p-3 ring-1 ring-slate-200">
      <Miniatura c={c} />
      <Datos c={c} alVer={g.alVer} />
      {g.puedeEditar && (
        <div className="ml-auto flex flex-wrap items-center gap-1">
          <BotonIcono nombre="Editar" d={TRAZOS.editar} onClick={() => g.alEditar(c)} />
          <BotonIcono nombre="Borrar para siempre" d={TRAZOS.borrar} className="text-red-700 enabled:hover:bg-red-50 enabled:hover:text-red-800" disabled={g.ocupado} onClick={() => g.alHacer(c, 'eliminar')} />
          <Boton disabled={g.ocupado} onClick={() => g.alHacer(c, 'publicar')}>{c.estado === 'ARCHIVADO' ? 'Volver a publicar' : 'Publicar'}</Boton>
        </div>
      )}
    </li>
  )
}

const PREGUNTAS: Partial<Record<Accion, (c: Comunicado) => { titulo: string; texto: string; boton: string }>> = {
  publicar: () => ({ titulo: 'Publicar en la web', texto: 'Lo verá cualquier persona que entre a la página. Quedará primero, después de los fijados.', boton: 'Publicar' }),
  eliminar: (c) => ({
    titulo: 'Borrar para siempre',
    texto: `Se borra también ${c.pdf ? 'su imagen y su PDF' : 'su imagen'} y no se puede recuperar. Si solo quieres que no se vea en la web, déjalo archivado.`,
    boton: 'Sí, borrar',
  }),
}
const LISTO: Record<Accion, string> = {
  publicar: 'publicado en la web.', archivar: 'retirado de la web. Está en «Archivados».', eliminar: 'borrado.',
  fijar: 'fijado: se ve antes que los demás.', soltar: 'ya no está fijado.',
}

export default function ListaComunicadosPanel({ comunicados, puedeEditar, alVer, alEditar }: {
  comunicados: Comunicado[]
  puedeEditar: boolean
  alVer: (c: Comunicado) => void
  alEditar: (c: Comunicado) => void
}) {
  const qc = useQueryClient()
  const avisar = useMensaje()
  const [pestana, setPestana] = useState<Estado>('PUBLICADO')
  const [pregunta, setPregunta] = useState<{ c: Comunicado; que: Accion } | null>(null)
  // Orden que la persona está armando; null: el que guardó el servidor
  const [armado, setArmado] = useState<number[] | null>(null)
  const ultimo = useRef<number[] | null>(null)
  useEffect(() => { ultimo.current = armado }, [armado])

  const refrescar = () => Promise.all([
    qc.invalidateQueries({ queryKey: ['comunicados'] }),
    qc.invalidateQueries({ queryKey: ['publico-comunicados'] }),
  ])

  const accion = useMutation({
    mutationFn: ({ c, que }: { c: Comunicado; que: Accion }) => {
      if (que === 'eliminar') return api(`/api/comunicados/${c.id}`, { method: 'DELETE' })
      if (que === 'fijar' || que === 'soltar') return api(`/api/comunicados/${c.id}/fijar?valor=${que === 'fijar'}`, { method: 'PATCH' })
      return api(`/api/comunicados/${c.id}/${que}`, { method: 'PATCH' })
    },
    onSuccess: async (_r, { c, que }) => { avisar({ tipo: 'exito', texto: `«${c.titulo}» ${LISTO[que]}` }); setPregunta(null); await refrescar() },
    onError: (e) => { setPregunta(null); avisar({ tipo: 'error', texto: mensajeDeError(e) }) },
  })
  const guardar = useMutation({
    mutationFn: (ids: number[]) => api('/api/comunicados/orden', { method: 'PUT', body: { ids } }),
    onSuccess: () => avisar({ tipo: 'exito', texto: 'Orden guardado. Así se ve ahora en la web.' }),
    onError: (e) => avisar({ tipo: 'error', texto: mensajeDeError(e) }),
    onSettled: async () => { await refrescar(); setArmado(null) },
  })
  const ocupado = accion.isPending || guardar.isPending

  const publicados = comunicados.filter((c) => c.estado === 'PUBLICADO')
    .sort((a, b) => Number(b.fijado) - Number(a.fijado) || a.orden - b.orden || (b.publicadoEn ?? '').localeCompare(a.publicadoEn ?? ''))
  const porId = new Map(publicados.map((c) => [c.id, c]))
  const enOrden = armado ? armado.flatMap((id) => porId.get(id) ?? []) : publicados
  const fijados = enOrden.filter((c) => c.fijado)
  const resto = enOrden.filter((c) => !c.fijado)
  const ids = (l: Comunicado[]) => l.map((c) => c.id)

  const guardarArmado = () => {
    const nuevo = ultimo.current
    if (nuevo && nuevo.join() !== ids(publicados).join()) guardar.mutate(nuevo)
    else setArmado(null)
  }
  const mover = (c: Comunicado, a: number) => {
    const grupo = ids(c.fijado ? fijados : resto).filter((id) => id !== c.id)
    grupo.splice(a, 0, c.id)
    const nuevo = c.fijado ? [...grupo, ...ids(resto)] : [...ids(fijados), ...grupo]
    setArmado(nuevo)
    guardar.mutate(nuevo)
  }
  const gestos: Gestos = {
    puedeEditar, ocupado, alVer, alEditar,
    alHacer: (c, que) => (PREGUNTAS[que] ? setPregunta({ c, que }) : accion.mutate({ c, que })),
  }
  const grupo = (lista: Comunicado[], desde: number, alOrdenar: (x: number[]) => void) => (
    <Reorder.Group axis="y" values={ids(lista)} onReorder={alOrdenar} className="space-y-2">
      {lista.map((c, i) => <FilaPublicada key={c.id} c={c} lugar={i} total={lista.length} puesto={desde + i + 1} alMover={mover} alSoltar={guardarArmado} {...gestos} />)}
    </Reorder.Group>
  )
  const guardados = comunicados.filter((c) => c.estado === pestana)
  const q = pregunta && PREGUNTAS[pregunta.que]?.(pregunta.c)

  return (
    <div>
      <div role="tablist" aria-label="Comunicados por estado" className="mb-4 flex gap-1 overflow-x-auto border-b border-slate-200">
        {PESTANAS.map(([e, nombre]) => (
          <button key={e} type="button" role="tab" aria-selected={pestana === e} onClick={() => setPestana(e)}
            className={`-mb-px min-h-11 flex-none border-b-[3px] px-2 text-sm sm:px-4 font-semibold transition ${pestana === e ? 'border-oro-500 text-marca-900' : 'border-transparent text-slate-500 hover:text-marca-700'}`}>
            {nombre} <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{comunicados.filter((c) => c.estado === e).length}</span>
          </button>
        ))}
      </div>

      {pestana !== 'PUBLICADO' ? (
        guardados.length === 0
          ? <Vacio>{pestana === 'BORRADOR' ? 'No hay borradores.' : 'No hay comunicados archivados.'}</Vacio>
          : <ul className="space-y-2">{guardados.map((c) => <FilaGuardada key={c.id} c={c} {...gestos} />)}</ul>
      ) : publicados.length === 0 ? <Vacio>Todavía no hay comunicados en la web.</Vacio> : (
        <div className="space-y-5">
          {puedeEditar && (
            <p className="text-sm text-slate-600">
              Este es el orden en que se ven en la web. Arrastra <b className="font-semibold text-slate-800">⠿</b> o usa las flechas para moverlos; se guarda solo.
            </p>
          )}
          {fijados.length > 0 && (
            <section aria-label="Fijados">
              <h3 className="mb-2 text-sm font-semibold text-marca-900">Fijados <span className="font-normal text-slate-500">· siempre van primero</span></h3>
              {grupo(fijados, 0, (x) => setArmado([...x, ...ids(resto)]))}
            </section>
          )}
          {resto.length > 0 && (
            <section aria-label="Los demás">
              {fijados.length > 0 && <h3 className="mb-2 text-sm font-semibold text-marca-900">Los demás</h3>}
              {grupo(resto, fijados.length, (x) => setArmado([...ids(fijados), ...x]))}
            </section>
          )}
        </div>
      )}

      <Dialogo abierto={!!q} titulo={q?.titulo ?? ''} alCerrar={() => setPregunta(null)}>
        {pregunta && q && (
          <div className="space-y-4">
            <p className="font-semibold text-slate-900">{pregunta.c.titulo}</p>
            <p className="text-sm text-slate-600">{q.texto}</p>
            <div className="flex justify-end gap-2">
              <Boton variante="secundario" onClick={() => setPregunta(null)}>Cancelar</Boton>
              <Boton variante={pregunta.que === 'eliminar' ? 'peligro' : 'primario'} cargando={accion.isPending} onClick={() => accion.mutate(pregunta)}>{q.boton}</Boton>
            </div>
          </div>
        )}
      </Dialogo>
    </div>
  )
}
