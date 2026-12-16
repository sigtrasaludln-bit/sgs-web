/*
 * Ventana de vista previa del comprobante de un movimiento (boleta, factura o recibo): imagen o PDF,
 * con los datos del movimiento, «Abrir en grande» y «Descargar».
 */
import { useState } from 'react'
import { descargar, mensajeDeError } from '../lib/api'
import { useComprobante } from '../lib/comprobante'
import { enSoles, fecha, MESES_LARGOS } from '../lib/formato'
import type { Movimiento } from '../lib/tipos'
import { Aviso, Boton, Dialogo, Insignia } from './ui'

export default function VistaComprobante({ movimiento, alCerrar }: { movimiento: Movimiento | null; alCerrar: () => void }) {
  return (
    <Dialogo abierto={movimiento !== null} titulo={movimiento ? `Comprobante del movimiento #${movimiento.id}` : ''} alCerrar={alCerrar} ancho="amplio">
      {movimiento && <Contenido key={movimiento.id} m={movimiento} />}
    </Dialogo>
  )
}

function Contenido({ m }: { m: Movimiento }) {
  const archivo = useComprobante(m)
  const [bajando, setBajando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function bajar() {
    setBajando(true)
    setError(null)
    try {
      await descargar(`/api/tesoreria/movimientos/${m.id}/comprobante`, `comprobante_${m.id}`)
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setBajando(false)
    }
  }

  return (
    <div className="grid gap-5 md:grid-cols-[15rem_minmax(0,1fr)]">
      <div>
        <div className="flex items-center gap-2"><Insignia valor={m.tipo} /><Insignia valor={m.estado} /></div>
        <p className="mt-3 font-semibold text-slate-900">{m.categoria}</p>
        <p className={`tabular mt-1 text-2xl font-bold ${m.tipo === 'EGRESO' ? 'text-rose-700' : 'text-emerald-700'}`}>{m.tipo === 'EGRESO' ? '−' : '+'} {enSoles(m.monto)}</p>
        <dl className="mt-4 space-y-2 text-sm">
          <div><dt className="text-xs text-slate-500">Fecha</dt><dd>{fecha(m.fecha)}</dd></div>
          <div><dt className="text-xs text-slate-500">Descripción</dt><dd className="break-words">{m.descripcion}</dd></div>
          {m.numeroComprobante && <div><dt className="text-xs text-slate-500">N.° de comprobante</dt><dd>{m.numeroComprobante}</dd></div>}
          {m.periodoMes && m.periodoAnio && <div><dt className="text-xs text-slate-500">Planilla</dt><dd>{MESES_LARGOS[m.periodoMes - 1]} {m.periodoAnio}</dd></div>}
        </dl>
        <div className="mt-5 flex flex-wrap gap-2">
          <Boton variante="secundario" cargando={bajando} onClick={bajar}>⬇ Descargar</Boton>
          {archivo && !('error' in archivo) && (
            <a href={archivo.url} target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center rounded-lg px-3 py-2 text-sm font-medium text-marca-700 hover:bg-marca-50">Abrir en grande ↗</a>
          )}
        </div>
        {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}
      </div>

      <div className="grid min-h-80 place-items-center rounded-xl bg-slate-100 p-3">
        {!archivo ? <p className="text-sm text-slate-500">Cargando comprobante…</p>
          : 'error' in archivo ? <p className="text-sm text-red-700">No se pudo abrir el comprobante. Prueba con «Descargar».</p>
            : archivo.pdf
              ? <iframe title={`Comprobante del movimiento #${m.id}`} src={archivo.url} className="h-[70vh] w-full rounded-lg bg-white shadow" />
              : <img src={archivo.url} alt={`Comprobante del movimiento #${m.id}`} className="max-h-[70vh] rounded-lg bg-white object-contain shadow" />}
      </div>
    </div>
  )
}
