/*
 * Cargar la planilla de descuentos de la DIRIS (PDF). El PDF se lee aquí, en el navegador (no se sube):
 * 1) se comprueba que esté completo (lo leído = los totales de la DIRIS);
 * 2) el servidor cruza cada fila con el padrón (código DIRIS guardado → nombre igual → parecido);
 * 3) lo dudoso se confirma a mano y se registran los aportes del mes. La próxima vez se encuentra por el código DIRIS.
 */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useRef, useState } from 'react'
import { api, mensajeDeError } from '../lib/api'
import { anioActual, enSoles, fechaHora, MESES_LARGOS } from '../lib/formato'
import { leerPlanilla, type Planilla } from '../lib/planillaDiris'
import { useMensaje } from './Toasts'
import { Aviso, Boton, Cargando, Cifra, Tarjeta } from './ui'

type Resultado = 'CODIGO' | 'NOMBRE' | 'PROBABLE' | 'DUDOSO' | 'NO_EN_PADRON'
type Candidato = { afiliadoId: number; nombre: string; establecimiento: string | null; regimen: string; estado: string; codigoDiris: string | null; parecido: number }
type FilaCruce = { codigo: string; nombre: string; monto: number; codigoAporte: string | null; resultado: Resultado; candidatos: Candidato[]; avisos: string[]; aporteActual: string | null }
type SinDescuento = { afiliadoId: number; nombre: string; establecimiento: string | null; aporteActual: string | null }
type Cruce = { anio: number; mes: number; regimen: string; mesCerrado: boolean; filas: FilaCruce[]; sinDescuento: SinDescuento[] }
type Carga = { id: number; anio: number; mes: number; regimen: string; archivo: string | null; personas: number; total: number; registrados: number; noEnPadron: number; sinDescuento: number; cargadoPor: string | null; cargadoEn: string }
type Aplicado = { cargaId: number; registro: { nuevos: number; actualizados: number; sinCambios: number }; codigosGuardados: number }

const REGIMEN: Record<string, string> = { 'DL 1057': 'CAS', 'DL 276': 'Nombrados' }
const AVISO: Record<string, string> = {
  REGIMEN_DISTINTO: 'Régimen distinto al del padrón',
  DESAFILIADO: 'Figura como desafiliado: ¿por qué le siguen descontando?',
  CODIGO_DISTINTO: 'Ya tenía otro código DIRIS',
  REPETIDO: 'El mismo afiliado aparece en otra fila',
  SIN_CODIGO_APORTE: 'Monto sin código de aporte: créalo en Códigos o déjalo sin registrar',
}
/** Elección de una fila: id del afiliado, o 0 = «no es ninguno» (no se registra). */
type Eleccion = Record<string, number>

export default function CargaPlanillaDiris() {
  const qc = useQueryClient()
  const toast = useMensaje()
  const entrada = useRef<HTMLInputElement>(null)
  const [planillas, setPlanillas] = useState<Planilla[]>([])
  const [leyendo, setLeyendo] = useState(false)
  const [elegida, setElegida] = useState<Planilla | null>(null)
  const [cruce, setCruce] = useState<Cruce | null>(null)
  const [eleccion, setEleccion] = useState<Eleccion>({})
  const [error, setError] = useState<string | null>(null)
  const [anio, setAnio] = useState(anioActual)
  const cargas = useQuery({ queryKey: ['planilla-diris-cargas', anio], queryFn: () => api<Carga[]>(`/api/aportes/planilla-diris/cargas?anio=${anio}`) })

  async function leer(archivos: FileList | null) {
    if (!archivos?.length) return
    setLeyendo(true); setError(null)
    try {
      const leidas: Planilla[] = []
      for (const a of Array.from(archivos)) {
        try { leidas.push(await leerPlanilla(a)) } catch (e) {
          leidas.push({ archivo: a.name, sha256: '', anio: null, mes: null, concepto: null, regimen: null, filas: [], grupos: [], completa: false, problemas: [`No se pudo leer el PDF: ${mensajeDeError(e)}`] })
        }
      }
      // Sin repetir el mismo archivo; ordenadas por mes
      const conAnio = leidas.find((p) => p.anio)?.anio
      if (conAnio) setAnio(conAnio)
      setPlanillas((antes) => [...antes, ...leidas].filter((p, i, t) => !p.sha256 || t.findIndex((q) => q.sha256 === p.sha256) === i)
        .sort((a, b) => (a.anio ?? 0) - (b.anio ?? 0) || (a.mes ?? 0) - (b.mes ?? 0) || (a.regimen ?? '').localeCompare(b.regimen ?? '')))
    } finally {
      setLeyendo(false)
      if (entrada.current) entrada.current.value = ''
    }
  }

  const cruzar = useMutation({
    mutationFn: (p: Planilla) => api<Cruce>('/api/aportes/planilla-diris/cruce', {
      method: 'POST', body: { anio: p.anio, mes: p.mes, regimen: p.regimen, filas: p.filas.map((f) => ({ codigo: f.codigo, nombre: f.nombre, monto: f.monto })) },
    }),
    onMutate: (p) => { setElegida(p); setCruce(null); setError(null); if (p.anio) setAnio(p.anio) },
    onSuccess: (c) => {
      setCruce(c)
      // Se preseleccionan los seguros y los probables; los dudosos se eligen a mano
      const e: Eleccion = {}
      for (const f of c.filas) {
        const c0 = f.candidatos[0]
        const seguro = (f.resultado === 'CODIGO' || f.resultado === 'NOMBRE' || f.resultado === 'PROBABLE') && c0 && c0.estado === 'ACTIVO' && f.codigoAporte
        if (seguro) e[f.codigo] = c0.afiliadoId
      }
      setEleccion(e)
    },
    onError: (e) => setError(mensajeDeError(e)),
  })

  const elegidas = useMemo(() => cruce?.filas.filter((f) => eleccion[f.codigo] && f.codigoAporte) ?? [], [cruce, eleccion])
  const repetidos = useMemo(() => {
    const vistos = new Map<number, number>()
    elegidas.forEach((f) => vistos.set(eleccion[f.codigo], (vistos.get(eleccion[f.codigo]) ?? 0) + 1))
    return new Set([...vistos].filter(([, n]) => n > 1).map(([id]) => id))
  }, [elegidas, eleccion])

  const aplicar = useMutation({
    mutationFn: () => {
      if (!elegida || !cruce) throw new Error('Primero cruza la planilla.')
      const total = elegida.grupos.reduce((s, g) => s + g.total, 0)
      return api<Aplicado>('/api/aportes/planilla-diris/aplicar', {
        method: 'POST',
        body: {
          anio: cruce.anio, mes: cruce.mes, regimen: cruce.regimen, archivo: elegida.archivo, sha256: elegida.sha256,
          personas: elegida.filas.length, total,
          asignaciones: elegidas.map((f) => ({ afiliadoId: eleccion[f.codigo], codigoDiris: f.codigo, monto: f.monto })),
          noEnPadron: cruce.filas.filter((f) => !eleccion[f.codigo]).length, sinDescuento: cruce.sinDescuento.length,
        },
      })
    },
    onSuccess: (r) => {
      toast({ tipo: 'exito', texto: `Planilla de ${MESES_LARGOS[(cruce?.mes ?? 1) - 1]} cargada: ${r.registro.nuevos} aportes nuevos, ${r.registro.actualizados} cambiados, ${r.registro.sinCambios} ya estaban. ${r.codigosGuardados} códigos DIRIS guardados.` })
      qc.invalidateQueries({ queryKey: ['planilla-diris-cargas'] })
      qc.invalidateQueries({ queryKey: ['aportes'] })
      qc.invalidateQueries({ queryKey: ['sabana'] })
      qc.invalidateQueries({ queryKey: ['conciliacion'] })
      setCruce(null); setElegida(null)
    },
    onError: (e) => setError(mensajeDeError(e)),
  })

  const yaCargada = (p: Planilla) => cargas.data?.find((c) => c.anio === p.anio && c.mes === p.mes && c.regimen === p.regimen)

  const porRevisar = cruce?.filas.filter((f) => f.resultado === 'PROBABLE' || f.resultado === 'DUDOSO' || f.avisos.length > 0) ?? []
  const seguras = cruce?.filas.filter((f) => (f.resultado === 'CODIGO' || f.resultado === 'NOMBRE') && !f.avisos.length) ?? []
  const noEstan = cruce?.filas.filter((f) => f.resultado === 'NO_EN_PADRON') ?? []

  return (
    <Tarjeta titulo="Cargar planilla de descuentos de la DIRIS (PDF)">
      <p className="text-sm text-slate-600">
        Sube los PDF que envía la DIRIS («Relación de descuentos de la P.U.P.»): concepto <b>2153</b> para CAS y <b>2511</b> para nombrados.
        El PDF se lee en este equipo y no se sube al sistema: solo se cruzan sus filas con el padrón.
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input ref={entrada} type="file" accept="application/pdf" multiple className="sr-only" id="planilla-diris" onChange={(e) => leer(e.target.files)} />
        <Boton variante="secundario" cargando={leyendo} onClick={() => entrada.current?.click()}>📄 Elegir PDF de la DIRIS</Boton>
        {planillas.length > 0 && <Boton variante="fantasma" onClick={() => { setPlanillas([]); setCruce(null); setElegida(null) }}>Quitar todos</Boton>}
      </div>
      {error && <div className="mt-3"><Aviso>{error}</Aviso></div>}

      {planillas.length > 0 && (
        <ul className="mt-4 divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
          {planillas.map((p) => (
            <li key={p.sha256 || p.archivo} className={`flex flex-wrap items-center gap-3 px-3 py-2.5 ${elegida?.sha256 === p.sha256 ? 'bg-marca-50/60' : ''}`}>
              <span className={`grid size-8 flex-none place-items-center rounded-lg text-sm font-bold ${p.completa ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>{p.completa ? '✓' : '!'}</span>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900">
                  {p.mes && p.anio ? `${MESES_LARGOS[p.mes - 1]} ${p.anio}` : 'Mes no reconocido'} · {p.regimen ? REGIMEN[p.regimen] : '¿régimen?'}
                  {p.concepto && <span className="ml-1 text-xs font-normal text-slate-500">(concepto {p.concepto})</span>}
                </p>
                <p className="text-xs text-slate-500">
                  {p.filas.length} descuentos · {enSoles(p.grupos.reduce((s, g) => s + g.total, 0))}
                  {p.grupos.length > 1 && ` · ${p.grupos.map((g) => `${g.tipo}: ${g.personas}`).join(' · ')}`} · {p.archivo}
                </p>
                {p.problemas.map((x) => <p key={x} className="mt-0.5 text-xs text-red-700">{x}</p>)}
                {yaCargada(p) && <p className="mt-0.5 text-xs text-amber-800">Ya se cargó el {fechaHora(yaCargada(p)!.cargadoEn)}: volver a cargarla solo corrige lo que cambió.</p>}
              </div>
              <Boton variante={p.completa ? 'primario' : 'secundario'} disabled={!p.completa} cargando={cruzar.isPending && elegida?.sha256 === p.sha256}
                onClick={() => cruzar.mutate(p)}>{yaCargada(p) ? 'Volver a cruzar' : 'Cruzar con el padrón'}</Boton>
            </li>
          ))}
        </ul>
      )}

      {cruzar.isPending && <div className="mt-4"><Cargando texto="Cruzando con el padrón…" /></div>}

      {cruce && elegida && (
        <div className="mt-6 space-y-5">
          <h3 className="text-base font-semibold text-slate-900">{MESES_LARGOS[cruce.mes - 1]} {cruce.anio} · {REGIMEN[cruce.regimen]}</h3>
          {cruce.mesCerrado && <Aviso>Ese mes está cerrado: no se pueden registrar aportes. Reábrelo en Tesorería › Control mensual si hace falta.</Aviso>}
          <div className="grid gap-3 sm:grid-cols-4">
            <Cifra etiqueta="Coinciden" valor={seguras.length} tono="bien" detalle="Por código DIRIS o nombre igual" />
            <Cifra etiqueta="Por revisar" valor={porRevisar.length} tono={porRevisar.length ? 'alerta' : 'neutro'} detalle="Parecidos, dudosos o con aviso" />
            <Cifra etiqueta="No están en el padrón" valor={noEstan.length} tono={noEstan.length ? 'mal' : 'neutro'} detalle="Descontados sin ficha" />
            <Cifra etiqueta="Afiliados sin descuento" valor={cruce.sinDescuento.length} tono={cruce.sinDescuento.length ? 'alerta' : 'neutro'} detalle={`${REGIMEN[cruce.regimen]} activos que no figuran`} />
          </div>

          {porRevisar.length > 0 && (
            <section>
              <h4 className="mb-2 text-sm font-semibold text-slate-900">Por revisar ({porRevisar.length})</h4>
              <p className="mb-2 text-xs text-slate-500">Elige a quién corresponde cada fila. Los parecidos ya vienen marcados: cámbialos si no es la misma persona. «No es ninguno» deja la fila sin registrar.</p>
              <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
                {porRevisar.map((f) => (
                  <li key={f.codigo} className="px-3 py-3">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-mono text-xs text-slate-500">{f.codigo}</span>
                      <b className="font-medium text-slate-900">{f.nombre}</b>
                      <span className="text-slate-500">{enSoles(f.monto)}</span>
                      <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${f.resultado === 'PROBABLE' ? 'bg-sky-50 text-sky-800' : f.resultado === 'DUDOSO' ? 'bg-amber-50 text-amber-800' : f.resultado === 'NO_EN_PADRON' ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-800'}`}>
                        {{ CODIGO: 'Por código', NOMBRE: 'Nombre igual', PROBABLE: 'Muy parecido', DUDOSO: 'Dudoso', NO_EN_PADRON: 'No está en el padrón' }[f.resultado]}
                      </span>
                    </div>
                    {f.avisos.map((a) => <p key={a} className="mt-1 text-xs text-amber-800">⚠️ {AVISO[a] ?? a}</p>)}
                    {f.candidatos.length > 0 && (
                      <div className="mt-2 grid gap-1.5">
                        {f.candidatos.map((c) => (
                          <label key={c.afiliadoId} className={`flex cursor-pointer flex-wrap items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm ring-1 ${eleccion[f.codigo] === c.afiliadoId ? 'bg-marca-50 ring-2 ring-marca-600' : 'ring-slate-200 hover:bg-slate-50'}`}>
                            <input type="radio" name={`fila-${f.codigo}`} checked={eleccion[f.codigo] === c.afiliadoId} onChange={() => setEleccion({ ...eleccion, [f.codigo]: c.afiliadoId })} className="accent-marca-700" />
                            <span className="font-medium text-slate-900">{c.nombre}</span>
                            <span className="text-xs text-slate-500">{c.establecimiento ?? ''} · {REGIMEN[c.regimen] ?? c.regimen}{c.estado !== 'ACTIVO' ? ' · desafiliado' : ''}</span>
                            <span className="ml-auto text-xs text-slate-400">{c.parecido}% parecido</span>
                            {repetidos.has(c.afiliadoId) && eleccion[f.codigo] === c.afiliadoId && <span className="w-full text-xs text-red-700">Este afiliado ya está elegido en otra fila.</span>}
                          </label>
                        ))}
                        <label className={`flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm ring-1 ${!eleccion[f.codigo] ? 'bg-slate-100 ring-slate-400' : 'ring-slate-200 hover:bg-slate-50'}`}>
                          <input type="radio" name={`fila-${f.codigo}`} checked={!eleccion[f.codigo]} onChange={() => setEleccion({ ...eleccion, [f.codigo]: 0 })} className="accent-slate-600" />
                          No es ninguno (no registrar)
                        </label>
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {noEstan.length > 0 && (
            <details className="rounded-xl ring-1 ring-red-200">
              <summary className="cursor-pointer px-3 py-2.5 text-sm font-medium text-red-800">Descontados que no están en el padrón ({noEstan.length})</summary>
              <p className="px-3 text-xs text-slate-500">La DIRIS les descuenta, pero no hay ficha de afiliado con ese nombre. Revisa si falta registrarlos o si el nombre está escrito distinto.</p>
              <ul className="mt-2 divide-y divide-slate-100 border-t border-red-100 text-sm">
                {noEstan.map((f) => <li key={f.codigo} className="flex gap-3 px-3 py-1.5"><span className="font-mono text-xs text-slate-500">{f.codigo}</span>{f.nombre}<span className="ml-auto text-slate-500">{enSoles(f.monto)}</span></li>)}
              </ul>
            </details>
          )}

          {cruce.sinDescuento.length > 0 && (
            <details className="rounded-xl ring-1 ring-amber-200">
              <summary className="cursor-pointer px-3 py-2.5 text-sm font-medium text-amber-900">Afiliados {REGIMEN[cruce.regimen]} activos sin descuento este mes ({cruce.sinDescuento.length})</summary>
              <p className="px-3 text-xs text-slate-500">No figuran en la planilla de la DIRIS. No se les registra nada: revisa si renunciaron, cambiaron de régimen o faltó su autorización de descuento.</p>
              <ul className="mt-2 divide-y divide-slate-100 border-t border-amber-100 text-sm">
                {cruce.sinDescuento.map((s) => <li key={s.afiliadoId} className="flex gap-3 px-3 py-1.5">{s.nombre}<span className="text-xs text-slate-500">{s.establecimiento ?? ''}</span>{s.aporteActual && <span className="ml-auto text-xs text-slate-500">ya tiene «{s.aporteActual}»</span>}</li>)}
              </ul>
            </details>
          )}

          {seguras.length > 0 && (
            <details className="rounded-xl ring-1 ring-slate-200">
              <summary className="cursor-pointer px-3 py-2.5 text-sm font-medium text-slate-700">Coinciden ({seguras.length})</summary>
              <ul className="divide-y divide-slate-100 border-t border-slate-100 text-sm">
                {seguras.map((f) => (
                  <li key={f.codigo} className="flex flex-wrap gap-3 px-3 py-1.5">
                    <span className="font-mono text-xs text-slate-500">{f.codigo}</span>{f.candidatos[0]?.nombre}
                    <span className="text-xs text-slate-400">{f.resultado === 'CODIGO' ? 'por código' : 'nombre igual'}</span>
                    <span className="ml-auto text-slate-500">{f.codigoAporte}{f.aporteActual && f.aporteActual !== f.codigoAporte ? ` (antes «${f.aporteActual}»)` : ''}</span>
                  </li>
                ))}
              </ul>
            </details>
          )}

          <div className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-100 pt-4">
            <p className="mr-auto text-sm text-slate-600">Se registrarán <b>{elegidas.length}</b> aportes de {MESES_LARGOS[cruce.mes - 1].toLowerCase()} y se guardará el código DIRIS de cada afiliado.</p>
            <Boton variante="secundario" onClick={() => { setCruce(null); setElegida(null) }}>Cancelar</Boton>
            <Boton disabled={!elegidas.length || cruce.mesCerrado || repetidos.size > 0} cargando={aplicar.isPending} onClick={() => aplicar.mutate()}>Registrar {elegidas.length} aportes</Boton>
          </div>
        </div>
      )}

      {!!cargas.data?.length && (
        <div className="mt-6">
          <h4 className="mb-2 text-sm font-semibold text-slate-900">Planillas cargadas en {anio}</h4>
          <ul className="divide-y divide-slate-100 rounded-xl text-sm ring-1 ring-slate-200">
            {cargas.data.map((c) => (
              <li key={c.id} className="flex flex-wrap gap-x-3 gap-y-0.5 px-3 py-2">
                <b className="font-medium">{MESES_LARGOS[c.mes - 1]} · {REGIMEN[c.regimen]}</b>
                <span className="text-slate-500">{c.personas} descuentos · {enSoles(c.total)} · {c.registrados} registrados{c.noEnPadron ? ` · ${c.noEnPadron} sin registrar` : ''}{c.sinDescuento ? ` · ${c.sinDescuento} sin descuento` : ''}</span>
                <span className="ml-auto text-xs text-slate-400">{c.cargadoPor ?? ''} · {fechaHora(c.cargadoEn)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Tarjeta>
  )
}
