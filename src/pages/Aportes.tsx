import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import CargaPlanillaDiris from '../components/CargaPlanillaDiris'
import SabanaAportes, { type FilaSabana } from '../components/SabanaAportes'
import { useToast } from '../components/Toasts'
import { Aviso, Boton, Cargando, Encabezado, Insignia, Selector, Tarjeta, Vacio } from '../components/ui'
import { api, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { anioActual, documento, enSoles, fecha, MESES_LARGOS } from '../lib/formato'
import type { Afiliado, AporteMes, CodigoAporte, ImportacionAportes, Presente } from '../lib/tipos'

function useRetrasado<T>(valor: T, ms = 350): T {
  const [v, setV] = useState(valor)
  useEffect(() => {
    const id = setTimeout(() => setV(valor), ms)
    return () => clearTimeout(id)
  }, [valor, ms])
  return v
}

export default function Aportes() {
  const { tiene } = useAuth()
  // ?anio=2026&mes=7 (desde «Ver en la Sábana» del control mensual de Tesorería)
  const [params] = useSearchParams()
  const [anio, setAnio] = useState(() => Number(params.get('anio')) || anioActual())
  const [mesInicial] = useState(() => Math.min(12, Math.max(0, Number(params.get('mes')) || 0)))
  const [texto, setTexto] = useState('')
  const [elegido, setElegido] = useState<Afiliado | null>(null)
  // Siempre abre en la Sábana. desdeSabana: la ficha se abrió desde ella (muestra «Volver a la sábana»)
  const [vista, setVistaEstado] = useState<'buscar' | 'sabana'>('sabana')
  const [desdeSabana, setDesdeSabana] = useState(false)
  const posicionSabana = useRef(0)
  const [abriendo, setAbriendo] = useState(false)
  const setVista = (v: 'buscar' | 'sabana') => { setVistaEstado(v); if (v === 'sabana') setDesdeSabana(false) }
  function volverASabana() {
    setVista('sabana')
    requestAnimationFrame(() => scrollTo({ top: posicionSabana.current }))
  }
  // Desde la sábana: abre la ficha de aportes del afiliado (lo busca por su documento)
  async function abrirDesdeSabana(f: FilaSabana) {
    setAbriendo(true)
    try {
      const lista = await api<Afiliado[]>(`/api/afiliados?estado=TODOS&texto=${encodeURIComponent(f.dni)}`)
      const a = lista.find((x) => x.id === f.id)
      if (a) {
        posicionSabana.current = scrollY
        setTexto(f.dni); setElegido(a); setVistaEstado('buscar'); setDesdeSabana(true)
        scrollTo({ top: 0, behavior: 'smooth' })
      }
    } finally {
      setAbriendo(false)
    }
  }
  const busqueda = useRetrasado(texto.trim())

  const resultados = useQuery({
    queryKey: ['afiliados-busqueda', busqueda],
    queryFn: () => api<Afiliado[]>(`/api/afiliados?estado=TODOS&texto=${encodeURIComponent(busqueda)}`),
    enabled: busqueda.length >= 3,
  })

  const anios = [anioActual() + 1, anioActual(), anioActual() - 1, anioActual() - 2]

  return (
    <>
      <Encabezado
        titulo="Aportes mensuales"
        descripcion="La Sábana muestra a todos los afiliados del año; toca uno para abrir su ficha y corregirla. La importación desde la nómina está al final."
        acciones={
          <div className="flex items-center gap-2">
            <div role="group" aria-label="Vista" className="flex rounded-lg bg-slate-100 p-0.5">
              {([['buscar', 'Por afiliado'], ['sabana', 'Sábana']] as const).map(([v, t]) => (
                <button key={v} type="button" aria-pressed={vista === v} onClick={() => setVista(v)}
                  className={`rounded-md px-3 py-1.5 text-sm font-semibold ${vista === v ? 'bg-white text-marca-800 shadow-sm ring-1 ring-slate-200' : 'text-slate-500 hover:text-slate-800'}`}>{t}</button>
              ))}
            </div>
            <Selector aria-label="Año" value={anio} onChange={(e) => setAnio(Number(e.target.value))}>
              {anios.map((a) => <option key={a} value={a}>{a}</option>)}
            </Selector>
          </div>
        }
      />

      {/* La sábana queda montada (oculta) mientras se ve una ficha: al volver conserva filtros, mes y colores */}
      <div hidden={vista !== 'sabana'}>
        {abriendo && <Cargando texto="Abriendo la ficha…" />}
        <SabanaAportes anio={anio} mesInicial={mesInicial} alElegir={abrirDesdeSabana} />
      </div>
      {vista === 'buscar' && (
      <>
      {desdeSabana && (
        <button type="button" onClick={volverASabana}
          className="mb-3 inline-flex items-center gap-1.5 text-sm text-slate-500 transition hover:text-marca-700 focus-visible:text-marca-700">
          <span aria-hidden>←</span> Volver a la sábana
        </button>
      )}
      <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
        <Tarjeta titulo="Buscar afiliado">
          <input
            type="search"
            placeholder="Documento o apellidos (mínimo 3 caracteres)"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            className="mb-3 block w-full rounded-lg border-0 px-3 py-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600"
            aria-label="Buscar afiliado"
          />
          {busqueda.length < 3 && <Vacio>Escribe para buscar.</Vacio>}
          {resultados.isFetching && <Cargando texto="Buscando…" />}
          {resultados.error && <Aviso>{mensajeDeError(resultados.error)}</Aviso>}
          {resultados.data && busqueda.length >= 3 && !resultados.isFetching && (
            resultados.data.length === 0 ? <Vacio>Sin resultados.</Vacio> : (
              <ul className="max-h-[28rem] divide-y divide-slate-100 overflow-y-auto">
                {resultados.data.slice(0, 50).map((a) => (
                  <li key={a.id}>
                    <button
                      onClick={() => setElegido(a)}
                      className={`w-full rounded-md px-2 py-2 text-left text-sm hover:bg-slate-50 ${elegido?.id === a.id ? 'bg-marca-50 ring-1 ring-marca-600/30' : ''}`}
                    >
                      <span className="block font-medium text-slate-800">{a.nombreCompleto}</span>
                      <span className="block text-xs text-slate-500">{documento(a.dni, a.tipoDocumento)} · {a.establecimiento.nombre}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )
          )}
        </Tarjeta>

        {elegido ? <FichaAportes afiliado={elegido} anio={anio} puedeEditar={tiene('APORTES:EDITAR')} /> : (
          <Tarjeta><Vacio>Elige un afiliado de la lista para ver sus aportes de {anio}.</Vacio></Tarjeta>
        )}
      </div>
      </>
      )}

      {tiene('APORTES:EDITAR') && <div className="mt-8"><CargaPlanillaDiris /></div>}
      {tiene('APORTES:EDITAR') && <div className="mt-8"><ImportarAportes /></div>}
    </>
  )
}

function FichaAportes({ afiliado, anio, puedeEditar }: { afiliado: Afiliado; anio: number; puedeEditar: boolean }) {
  const qc = useQueryClient()
  const avisar = useToast()
  const [error, setError] = useState<string | null>(null)

  const codigos = useQuery({ queryKey: ['codigos-aporte'], queryFn: () => api<CodigoAporte[]>('/api/aportes/codigos'), staleTime: Infinity })
  const meses = useQuery({
    queryKey: ['aportes', afiliado.id, anio],
    queryFn: () => api<AporteMes[]>(`/api/aportes/afiliado/${afiliado.id}?anio=${anio}`),
  })
  const cerrados = useQuery({ queryKey: ['cerrados-aportes', anio], queryFn: () => api<number[]>(`/api/cierres/${anio}/cerrados`) })
  const presente = useQuery({
    queryKey: ['presente-afiliado', afiliado.id, anio],
    queryFn: () => api<Presente>(`/api/presente/${anio}/afiliado/${afiliado.id}`),
    retry: false,
  })

  const cambiar = useMutation({
    mutationFn: ({ mes, codigo }: { mes: number; codigo: string }) =>
      codigo
        ? api(`/api/aportes/afiliado/${afiliado.id}/${anio}/${mes}`, { method: 'PUT', body: { codigo } })
        : api(`/api/aportes/afiliado/${afiliado.id}/${anio}/${mes}`, { method: 'DELETE' }),
    onMutate: () => setError(null),
    onSuccess: (_r, { mes, codigo }) => avisar({ tipo: 'exito', titulo: `${MESES_LARGOS[mes - 1]} ${anio}: ${codigo ? `aporte ${codigo} guardado` : 'quedó sin registro'}` }),
    onError: (e) => setError(mensajeDeError(e)),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: ['aportes', afiliado.id, anio] })
      // La sábana y el consolidado DIRIS muestran este aporte: se recargan para no ver datos viejos
      qc.invalidateQueries({ queryKey: ['aportes', 'sabana', anio] })
      qc.invalidateQueries({ queryKey: ['consolidado', anio] })
      qc.invalidateQueries({ queryKey: ['presente-afiliado', afiliado.id, anio] })
      qc.invalidateQueries({ queryKey: ['presente-resumen'] })
      qc.invalidateQueries({ queryKey: ['presente-lista'] })
    },
  })

  return (
    <Tarjeta
      titulo={<>{afiliado.nombreCompleto} <span className="font-normal text-slate-500">· {documento(afiliado.dni, afiliado.tipoDocumento)}</span></>}
      accion={<Insignia valor={afiliado.estado} />}
    >
      <p className="mb-4 text-sm text-slate-500">
        {afiliado.establecimiento.nombre} · Afiliado desde {fecha(afiliado.fechaAfiliacion)}
      </p>
      {error && <div className="mb-4"><Aviso>{error}</Aviso></div>}
      {meses.isLoading && <Cargando />}
      {meses.data && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {meses.data.map((m) => (
            <label key={m.mes} className="block rounded-lg bg-slate-50 p-3 ring-1 ring-slate-200">
              <span className="mb-1 block text-xs font-medium text-slate-600">
                {MESES_LARGOS[m.mes - 1]}{cerrados.data?.includes(m.mes) && <span title="Mes cerrado: ya no se modifica"> 🔒</span>}
              </span>
              <select
                value={m.codigo ?? ''}
                disabled={!puedeEditar || cambiar.isPending || !!cerrados.data?.includes(m.mes)}
                onChange={(e) => cambiar.mutate({ mes: m.mes, codigo: e.target.value })}
                className={`block w-full rounded-md border-0 px-2 py-1.5 text-sm ring-1 ring-inset focus:ring-2 focus:ring-marca-600 disabled:opacity-70 ${m.codigo ? (m.codigo === '2.3' ? 'bg-amber-50 ring-amber-300' : 'bg-white ring-slate-300') : 'bg-white text-slate-400 ring-slate-200'}`}
              >
                <option value="">— Sin registro</option>
                {codigos.data?.filter((c) => c.activo || c.codigo === m.codigo).map((c) => <option key={c.codigo} value={c.codigo}>{c.codigo} · {c.descripcion}{c.activo ? '' : ' (desactivado)'}</option>)}
              </select>
            </label>
          ))}
        </div>
      )}

      {presente.data && (
        <div className="mt-5 flex flex-wrap items-center gap-3 rounded-lg bg-slate-50 px-4 py-3 text-sm ring-1 ring-slate-200">
          <span className="font-medium text-slate-700">Presente Navideño {anio}:</span>
          <Insignia valor={presente.data.estado} />
          {presente.data.estado === 'DEBE' && (
            <span className="text-slate-600">
              debe <strong className="tabular">{enSoles(presente.data.deuda)}</strong> (
              {presente.data.meses.filter((m) => m.deuda > 0).map((m) => MESES_LARGOS[m.mes - 1]).join(', ')})
            </span>
          )}
        </div>
      )}
      {presente.error && <p className="mt-4 text-xs text-slate-500">{mensajeDeError(presente.error)}</p>}
    </Tarjeta>
  )
}

function ImportarAportes() {
  const qc = useQueryClient()
  const archivoRef = useRef<HTMLInputElement>(null)
  const [archivo, setArchivo] = useState<File | null>(null)
  const [resultado, setResultado] = useState<ImportacionAportes | null>(null)
  const [error, setError] = useState<string | null>(null)

  const importar = useMutation({
    mutationFn: (simulacion: boolean) => {
      const datos = new FormData()
      datos.append('archivo', archivo as File)
      return api<ImportacionAportes>(`/api/aportes/importar?simulacion=${simulacion}`, { method: 'POST', body: datos })
    },
    onMutate: () => setError(null),
    onSuccess: (r) => {
      setResultado(r)
      if (!r.simulacion) {
        qc.invalidateQueries({ queryKey: ['aportes'] })
        qc.invalidateQueries({ queryKey: ['presente-resumen'] })
        qc.invalidateQueries({ queryKey: ['presente-lista'] })
        qc.invalidateQueries({ queryKey: ['presente-afiliado'] })
      }
    },
    onError: (e) => setError(mensajeDeError(e)),
  })

  return (
    <Tarjeta titulo="Importar aportes desde la nómina (Excel)">
      <p className="mb-4 text-sm text-slate-600">
        Se leen los 12 meses a la derecha de la columna <strong>NAVIDAD aaaa</strong>. Primero se <strong>simula</strong> (no guarda nada);
        revisa el resultado y luego confirma. Los valores dudosos (por ejemplo 3.3) quedan como incidencia para registrarlos a mano.
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={archivoRef}
          type="file"
          accept=".xlsx,.xls"
          onChange={(e) => { setArchivo(e.target.files?.[0] ?? null); setResultado(null) }}
          className="text-sm file:mr-3 file:rounded-md file:border-0 file:bg-slate-100 file:px-3 file:py-2 file:text-sm file:font-medium hover:file:bg-slate-200"
        />
        <Boton variante="secundario" disabled={!archivo} cargando={importar.isPending && importar.variables} onClick={() => importar.mutate(true)}>
          Simular
        </Boton>
        <Boton
          disabled={!archivo || !resultado?.simulacion}
          cargando={importar.isPending && importar.variables === false}
          onClick={() => importar.mutate(false)}
          title={!resultado?.simulacion ? 'Primero simula la importación' : undefined}
        >
          Confirmar importación
        </Boton>
      </div>

      {error && <div className="mt-4"><Aviso>{error}</Aviso></div>}

      {resultado && (
        <div className="mt-5 space-y-4">
          <Aviso tipo={resultado.simulacion ? 'info' : 'exito'}>
            {resultado.simulacion ? 'Simulación (no se guardó nada)' : 'Importación guardada'} · Año {resultado.anio}:{' '}
            {resultado.filasLeidas} filas, {resultado.afiliadosEncontrados} afiliados encontrados,{' '}
            <strong>{resultado.aportesNuevos} nuevos</strong>, {resultado.aportesActualizados} actualizados, {resultado.sinCambios} sin cambios,{' '}
            <strong>{resultado.incidencias.length} incidencias</strong>.
          </Aviso>
          {resultado.incidencias.length > 0 && (
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                  <tr><th className="py-2 pr-4">Fila</th><th className="py-2 pr-4">DNI</th><th className="py-2">Detalle</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {resultado.incidencias.map((i, n) => (
                    <tr key={n}><td className="tabular py-2 pr-4">{i.fila}</td><td className="tabular py-2 pr-4">{i.dni}</td><td className="py-2">{i.detalle}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </Tarjeta>
  )
}
