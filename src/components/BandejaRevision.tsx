/*
 * Bandeja de la Secretaría General: los movimientos por revisar uno por uno, con el comprobante a la vista.
 * Al aprobar pasa solo al siguiente. Atajos (con la bandeja enfocada): A aprobar · O observar · ↓ ↑ moverse.
 */
import { useState, type KeyboardEvent } from 'react'
import { useComprobante } from '../lib/comprobante'
import { enSoles, fecha, fechaHora, MESES_LARGOS } from '../lib/formato'
import { registro } from '../lib/quien'
import type { Movimiento } from '../lib/tipos'
import { Boton, Insignia } from './ui'

export default function BandejaRevision({ pendientes, cerrado, aprobandoId, alAprobar, alObservar, alAnular, notaPropio = 'Lo registraste tú: debe revisarlo otro cargo.' }: {
  pendientes: Movimiento[]
  cerrado: (m: Movimiento) => boolean
  aprobandoId: number | null
  alAprobar: (m: Movimiento) => void
  alObservar: (m: Movimiento) => void
  alAnular: (m: Movimiento) => void
  /** Texto para lo que registró quien revisa («Lo revisa: …»). */
  notaPropio?: string
}) {
  const [elegido, setElegido] = useState<number | null>(null)
  // Si el elegido ya se revisó (salió de la lista), pasa al primero que quede
  const i = Math.max(0, pendientes.findIndex((m) => m.id === elegido))
  const m = pendientes[i]
  const comprobante = useComprobante(m)

  if (!m) {
    return (
      <div className="grid place-items-center px-5 py-16 text-center">
        <span className="grid size-16 place-items-center rounded-full bg-emerald-50 text-3xl text-emerald-600">✓</span>
        <p className="mt-3 text-base font-semibold text-slate-900">¡Todo revisado!</p>
        <p className="mt-1 text-sm text-slate-500">No quedan movimientos por revisar.</p>
      </div>
    )
  }

  const bloqueado = cerrado(m)
  const sinComprobante = m.tipo === 'EGRESO' && !m.tieneComprobante
  const puedeAprobarlo = !bloqueado && !m.propio && !sinComprobante
  const mover = (d: number) => setElegido(pendientes[Math.min(pendientes.length - 1, Math.max(0, i + d))].id)
  function teclas(e: KeyboardEvent) {
    if ((e.target as HTMLElement).closest('input, textarea, select')) return
    if (e.key === 'ArrowDown') { e.preventDefault(); mover(1) } else if (e.key === 'ArrowUp') { e.preventDefault(); mover(-1) } else if (e.key.toLowerCase() === 'a' && puedeAprobarlo && aprobandoId === null) alAprobar(m)
    else if (e.key.toLowerCase() === 'o' && !bloqueado && !m.propio) alObservar(m)
  }

  return (
    <div className="-mx-5 -my-5 grid min-h-[30rem] outline-none lg:grid-cols-[17rem_minmax(0,1fr)]" tabIndex={0} onKeyDown={teclas} aria-label="Bandeja de revisión">
      <ul className="space-y-0.5 border-slate-100 p-2 lg:border-r">
        {pendientes.map((p) => {
          const act = p.id === m.id
          return (
            <li key={p.id}>
              <button type="button" onClick={() => setElegido(p.id)} aria-current={act}
                className={`w-full rounded-lg border-l-[3px] px-3 py-2.5 text-left ${act ? 'border-marca-600 bg-marca-50' : 'border-transparent hover:bg-slate-50'}`}>
                <span className="flex justify-between gap-2 text-sm font-medium text-slate-800">
                  <span className="truncate">{p.depositoAdicional && <span title="Depósito adicional" aria-label="Depósito adicional">⚠️ </span>}{p.categoria}</span>
                  <span className={`tabular whitespace-nowrap ${p.tipo === 'EGRESO' ? 'text-rose-700' : 'text-emerald-700'}`}>{p.tipo === 'EGRESO' ? '−' : '+'} {enSoles(p.monto)}</span>
                </span>
                <span className="mt-0.5 flex justify-between gap-2 text-xs text-slate-500">
                  <span>#{p.id} · {fecha(p.fecha)}</span>
                  {p.tieneComprobante ? <span>📎 Comprobante</span> : p.tipo === 'EGRESO' ? <span className="text-red-600">Sin comprobante</span> : <span>Sin comprobante</span>}
                </span>
                <span className="mt-0.5 block truncate text-xs text-slate-500" title={p.propio ? undefined : registro(p)}>
                  {p.propio ? 'Lo registraste tú' : `Registró: ${p.registradoPorNombre ?? 'cuenta no encontrada'}`}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <div key={m.id} className="grid xl:grid-cols-2">
        <div className="p-5 lg:p-6">
          <div className="flex items-center gap-2"><Insignia valor={m.tipo} /><span className="text-xs text-slate-500">#{m.id} · {i + 1} de {pendientes.length}</span></div>
          <p className="mt-3 text-base font-semibold text-slate-900">{m.categoria}</p>
          <p className={`tabular mt-1 text-3xl font-bold ${m.tipo === 'EGRESO' ? 'text-rose-700' : 'text-emerald-700'}`}>{m.tipo === 'EGRESO' ? '−' : '+'} {enSoles(m.monto)}</p>
          <dl className="mt-4 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
            <dt className="text-slate-500">Fecha</dt><dd>{fecha(m.fecha)}</dd>
            <dt className="text-slate-500">Descripción</dt><dd className="break-words">{m.descripcion}</dd>
            <dt className="text-slate-500">Comprobante</dt><dd>{m.numeroComprobante ?? (m.tieneComprobante ? 'Adjunto' : <span className={m.tipo === 'EGRESO' ? 'text-red-600' : 'text-slate-400'}>No adjuntado</span>)}</dd>
            {m.periodoMes && m.periodoAnio && <><dt className="text-slate-500">Planilla</dt><dd>{MESES_LARGOS[m.periodoMes - 1]} {m.periodoAnio}{m.regimen && ` · ${m.regimen === 'DL 1057' ? 'CAS' : 'Nombrados'}`}</dd></>}
            {m.depositoAdicional && <><dt className="text-slate-500">Adicional</dt><dd className="text-amber-800"><span className="mr-1 rounded-md bg-amber-100 px-1.5 py-0.5 text-xs font-semibold">Depósito adicional</span>{m.motivoAdicional}</dd></>}
            <dt className="text-slate-500">Registrado por</dt><dd><span className="font-medium text-slate-900">{registro(m)}</span><span className="block text-xs text-slate-500">{fechaHora(m.registradoEn)}</span></dd>
          </dl>
          <div className="mt-6 flex flex-wrap gap-2">
            <Boton disabled={!puedeAprobarlo} cargando={aprobandoId === m.id} onClick={() => alAprobar(m)}>✓ Aprobar</Boton>
            <Boton variante="secundario" disabled={bloqueado || m.propio} onClick={() => alObservar(m)}>Observar</Boton>
            <Boton variante="fantasma" disabled={bloqueado} className="text-red-700 hover:bg-red-50" onClick={() => alAnular(m)}>Anular</Boton>
          </div>
          {(bloqueado || m.propio || sinComprobante) && (
            <p className="mt-2 text-xs text-slate-500">
              {bloqueado ? '🔒 El mes está cerrado: ya no se modifica.' : m.propio ? notaPropio : `Falta el comprobante: obsérvalo para que ${m.registradoPorNombre ?? 'quien lo registró'} lo adjunte.`}
            </p>
          )}
          <p className="mt-4 hidden text-[11px] text-slate-400 lg:block">
            Atajos: <kbd className="rounded border border-b-2 border-slate-300 px-1">A</kbd> aprobar · <kbd className="rounded border border-b-2 border-slate-300 px-1">O</kbd> observar · <kbd className="rounded border border-b-2 border-slate-300 px-1">↓</kbd> <kbd className="rounded border border-b-2 border-slate-300 px-1">↑</kbd> siguiente / anterior
          </p>
        </div>

        <div className="grid min-h-72 place-items-center border-slate-200 bg-slate-100 p-4 xl:border-l">
          {!m.tieneComprobante ? (
            <div className="max-w-64 text-center">
              <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-white text-2xl">📄</span>
              <p className={`mt-3 font-medium ${m.tipo === 'EGRESO' ? 'text-red-700' : 'text-slate-600'}`}>{m.tipo === 'EGRESO' ? 'Falta el comprobante' : 'Sin comprobante (opcional en ingresos)'}</p>
            </div>
          ) : !comprobante ? (
            <p className="text-sm text-slate-500">Cargando comprobante…</p>
          ) : 'error' in comprobante ? (
            <p className="text-sm text-red-700">No se pudo abrir el comprobante.</p>
          ) : (
            <div className="flex w-full flex-col items-center gap-2">
              {comprobante.pdf
                ? <iframe title={`Comprobante del movimiento #${m.id}`} src={comprobante.url} className="h-96 w-full rounded-lg bg-white shadow" />
                : <img src={comprobante.url} alt={`Comprobante del movimiento #${m.id}`} className="max-h-96 rounded-lg bg-white object-contain shadow" />}
              <a href={comprobante.url} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-marca-700 hover:underline">Abrir en grande ↗</a>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
