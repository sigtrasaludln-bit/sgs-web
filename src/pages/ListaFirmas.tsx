import { useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { Aviso, Cargando } from '../components/ui'
import { api, mensajeDeError } from '../lib/api'
import { anioActual, documento, fecha, hoyLima } from '../lib/formato'
import type { Presente } from '../lib/tipos'

/** Hoja imprimible para la entrega del presente: quienes acreditan, agrupados por establecimiento, con columna de firma. */
export default function ListaFirmas() {
  const [params] = useSearchParams()
  const anio = Number(params.get('anio')) || anioActual()
  const eess = (params.get('eess') ?? '').split('|').filter(Boolean)
  const lista = useQuery({ queryKey: ['presente-lista', anio], queryFn: () => api<Presente[]>(`/api/presente/${anio}`) })

  const grupos = new Map<string, Presente[]>()
  for (const p of lista.data ?? []) {
    if (p.estado !== 'ACREDITA' || (eess.length && !eess.includes(p.establecimiento))) continue
    grupos.set(p.establecimiento, [...(grupos.get(p.establecimiento) ?? []), p])
  }
  const ordenados = [...grupos.entries()].sort(([a], [b]) => a.localeCompare(b, 'es'))

  return (
    <div className="mx-auto max-w-4xl bg-white p-8 text-slate-900 print:max-w-none print:p-0">
      <style>{'@media print { @page { size: A4; margin: 14mm } html { background: white } .salto { break-before: page } }'}</style>
      <div className="mb-6 flex items-center justify-between print:hidden">
        <div>
          <Link to="/panel/presente" className="text-sm font-medium text-marca-700 hover:underline">← Volver al Presente Navideño</Link>
          <p className="mt-1 text-sm text-slate-600">Vista para imprimir. Contiene datos personales: entrégala solo a quien hace la entrega.</p>
        </div>
        <button onClick={() => window.print()} className="rounded-lg bg-marca-700 px-4 py-2 text-sm font-medium text-white hover:bg-marca-800">Imprimir</button>
      </div>
      {lista.isLoading && <Cargando />}
      {lista.error && <Aviso>{mensajeDeError(lista.error)}</Aviso>}
      {lista.data && ordenados.length === 0 && <Aviso tipo="info">No hay afiliados que acrediten con ese filtro.</Aviso>}
      {ordenados.map(([nombre, filas], i) => (
        <section key={nombre} className={i > 0 ? 'salto mt-10 print:mt-0' : ''}>
          <header className="mb-3 border-b-2 border-slate-800 pb-2">
            <p className="text-xs uppercase tracking-wide">SIGTRASALUD Lima Norte</p>
            <h1 className="text-lg font-bold">Entrega del Presente Navideño {anio}</h1>
            <p className="text-sm">Establecimiento: <strong>{nombre}</strong> · {filas.length} afiliado(s) · Impreso el {fecha(hoyLima())}</p>
          </header>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr className="text-left">
                {['N°', 'Documento', 'Apellidos y nombres', 'Fecha', 'Firma'].map((h) => (
                  <th key={h} className="border border-slate-400 bg-slate-100 px-2 py-1.5">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filas.map((p, n) => (
                <tr key={p.afiliadoId} className="break-inside-avoid">
                  <td className="w-8 border border-slate-400 px-2 py-3 text-center">{n + 1}</td>
                  <td className="w-32 border border-slate-400 px-2 py-3 tabular">{documento(p.dni)}</td>
                  <td className="border border-slate-400 px-2 py-3">{p.nombreCompleto}</td>
                  <td className="w-24 border border-slate-400 px-2 py-3">{p.entrega ? fecha(p.entrega.fecha.slice(0, 10)) : ''}</td>
                  <td className="w-48 border border-slate-400 px-2 py-3 text-xs text-slate-500">{p.entrega?.recibidoPor ? `Recogió: ${p.entrega.recibidoPor}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-8 text-xs">Entregado por: ______________________________ &nbsp;&nbsp; Firma: ____________________</p>
        </section>
      ))}
    </div>
  )
}
