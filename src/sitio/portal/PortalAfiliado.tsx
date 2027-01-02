/** Portal del afiliado (con sesión): sus datos y su Presente Navideño del año. Sin sesión, lleva al ingreso. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { Aviso, Cargando } from '../../components/ui'
import { ApiError, mensajeDeError } from '../../lib/api'
import { avisoDeCampania } from '../presente'
import BotonBrillo from '../BotonBrillo'
import { Resultado } from '../ConsultaAfiliado'
import { fechaLarga } from '../publico'
import { misDatos, salir, salirDeTodos, type Yo } from './api'

const CONDICION: Record<string, string> = { 'DL 276': 'Nombrado · D.L. 276', 'DL 1057': 'CAS · D.L. 1057' }
const DOCUMENTO: Record<string, string> = { DNI: 'DNI', CE: 'Carnet de Extranjería' }

function Dato({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 noche:text-[#A9BCD6]">{etiqueta}</dt>
      <dd className="mt-0.5 truncate font-semibold text-marca-900 noche:text-white">{children ?? '—'}</dd>
    </div>
  )
}

export default function PortalAfiliado() {
  const navegar = useNavigate()
  const qc = useQueryClient()
  const [confirmar, setConfirmar] = useState(false)
  const datos = useQuery({ queryKey: ['portal-yo'], queryFn: misDatos, retry: false, staleTime: 60_000 })
  const terminar = () => { qc.removeQueries({ queryKey: ['portal-yo'] }); navegar('/mi-cuenta/ingresar', { replace: true }) }
  const salida = useMutation({ mutationFn: salir, onSettled: terminar })
  const salidaTodos = useMutation({ mutationFn: salirDeTodos, onSettled: terminar })

  if (datos.error instanceof ApiError && datos.error.status === 401) return <Navigate to="/mi-cuenta/ingresar" replace />

  const y: Yo | undefined = datos.data
  return (
    <main className="bg-marca-50 noche:bg-marca-900">
      <div className="mx-auto max-w-5xl px-4 py-14 md:py-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Mi cuenta</p>
            <h1 className="titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]">
              {y ? `Hola, ${y.nombre}` : 'Tu cuenta de afiliado'}
            </h1>
          </div>
          {y && <BotonBrillo tono="claro" chico cargando={salida.isPending} onClick={() => salida.mutate()}>Salir</BotonBrillo>}
        </div>

        {datos.isLoading && <div className="mt-10"><Cargando /></div>}
        {datos.error && !(datos.error instanceof ApiError && datos.error.status === 401) && <div className="mt-8"><Aviso>{avisoDeCampania(mensajeDeError(datos.error))}</Aviso></div>}

        {y && (
          <div className="mt-8 grid gap-6 lg:grid-cols-[1fr_1.4fr] lg:items-start">
            <section className="rounded-2xl border-t-4 border-oro-500 bg-white p-6 shadow-sm ring-1 ring-slate-200 noche:bg-[#0A2560] noche:ring-white/10" aria-labelledby="mis-datos">
              <h2 id="mis-datos" className="text-lg font-bold text-marca-900 noche:text-white">Mis datos</h2>
              <p className="mt-1 text-sm text-slate-600 noche:text-[#A9BCD6]">{y.nombreCompleto}</p>
              <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
                <Dato etiqueta={DOCUMENTO[y.tipoDocumento] ?? 'Documento'}>{y.documento}</Dato>
                <Dato etiqueta="Afiliado desde">{fechaLarga(y.fechaAfiliacion)}</Dato>
                <div className="col-span-2"><Dato etiqueta="Establecimiento">{y.establecimiento}</Dato></div>
                <Dato etiqueta="Condición">{CONDICION[y.condicionLaboral] ?? y.condicionLaboral}</Dato>
                <Dato etiqueta="Ocupación">{y.ocupacion}</Dato>
                <Dato etiqueta="Correo">{y.correo}</Dato>
                <Dato etiqueta="Celular">{y.celular}</Dato>
              </dl>
              <p className="mt-5 text-xs text-slate-500 noche:text-[#A9BCD6]">
                ¿Algún dato está mal? Pide a tu delegado o a la Secretaría de Organización que lo corrija.
              </p>
              <div className="mt-5 border-t border-slate-100 pt-4 noche:border-white/10">
                {confirmar ? (
                  <div className="space-y-3 text-sm">
                    <p className="text-slate-700 noche:text-[#E6EEF8]">Se cerrará tu sesión en todos tus dispositivos, también en este. ¿Continuar?</p>
                    <div className="flex flex-wrap gap-2">
                      <BotonBrillo tono="solido" chico cargando={salidaTodos.isPending} onClick={() => salidaTodos.mutate()}>Sí, cerrar todas</BotonBrillo>
                      <BotonBrillo tono="claro" chico onClick={() => setConfirmar(false)}>Cancelar</BotonBrillo>
                    </div>
                  </div>
                ) : (
                  <button type="button" onClick={() => setConfirmar(true)} className="text-sm font-semibold text-marca-700 hover:underline noche:text-[#7DB8F2]">
                    Cerrar sesión en todos mis dispositivos
                  </button>
                )}
              </div>
            </section>

            <section className="rounded-2xl border-t-4 border-oro-500 bg-white p-6 shadow-sm ring-1 ring-slate-200 noche:bg-[#0A2560] noche:ring-white/10" aria-label="Presente Navideño">
              <Resultado r={{ nombre: y.nombre, establecimiento: y.establecimiento, ...y.presente }} enPortal />
            </section>

            <Link to="/agenda" className="group flex items-center gap-4 rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md lg:col-span-2 noche:bg-[#0A2560] noche:ring-white/10">
              <span className="grid size-12 flex-none place-items-center rounded-xl bg-violet-100 text-violet-700 noche:bg-violet-900/40 noche:text-violet-200" aria-hidden>
                <svg viewBox="0 0 24 24" className="size-6 fill-none stroke-current" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18M8 3v4M16 3v4" /><rect x="13" y="13.5" width="4" height="4" rx="1" fill="currentColor" stroke="none" /></svg>
              </span>
              <span className="min-w-0 flex-1">
                <b className="block text-base text-marca-900 noche:text-white">Agenda del sindicato</b>
                <span className="text-sm text-slate-600 noche:text-[#A9BCD6]">Asambleas, reuniones y actividades. Con tu sesión ves también los eventos para afiliados.</span>
              </span>
              <span className="flecha-mov text-marca-700 noche:text-[#7DB8F2]" aria-hidden>→</span>
            </Link>
          </div>
        )}
      </div>
    </main>
  )
}
