/*
 * Inicio del panel: saludo, lo que está pendiente, accesos a las secciones del cargo (ordenadas por uso)
 * y el resumen del año de Tesorería y del Presente Navideño.
 */
import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Icono } from '../components/Herramientas'
import { HERRAMIENTAS, usePreferencias } from '../components/herramientasDatos'
import ResumenEntrega from '../components/ResumenEntrega'
import { Aviso } from '../components/ui'
import { api, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { anioActual, CARGOS, enSoles, MESES } from '../lib/formato'
import type { ResumenPresente, ResumenTesoreria } from '../lib/tipos'

/** «RODRIGUEZ CERVANTES EDUARDO» → «Eduardo» (los nombres van después de los dos apellidos). */
function nombrePila(completo: string) {
  const p = completo.trim().split(/\s+/).filter(Boolean)
  const n = (p.length >= 3 ? p.slice(2) : p).join(' ')
  return n.toLocaleLowerCase('es').replace(/(^|\s)(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase('es'))
}

function saludo(hora: number) {
  return hora < 12 ? 'Buenos días' : hora < 19 ? 'Buenas tardes' : 'Buenas noches'
}

const fechaHoy = () => new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Lima' })
const horaLima = () => Number(new Date().toLocaleString('en-US', { hour: 'numeric', hour12: false, timeZone: 'America/Lima' }))

export default function Inicio() {
  const { sesion, tiene } = useAuth()
  const anio = anioActual()
  const verAportes = tiene('APORTES:VER')
  const verTesoreria = tiene('TESORERIA:VER')
  const apruebaTesoreria = tiene('TESORERIA:APROBAR')
  const { usos } = usePreferencias(sesion?.cargo)

  const presente = useQuery({
    queryKey: ['presente-resumen', anio],
    queryFn: () => api<ResumenPresente>(`/api/presente/${anio}/resumen`),
    enabled: verAportes,
    retry: false,
  })
  const tesoreria = useQuery({
    queryKey: ['tesoreria-resumen', `${anio}-01-01`, null],
    queryFn: () => api<ResumenTesoreria>(`/api/tesoreria/resumen?desde=${anio}-01-01`),
    enabled: verTesoreria,
  })

  const accesos = HERRAMIENTAS
    .filter((h) => !h.permiso || (Array.isArray(h.permiso) ? h.permiso.some(tiene) : tiene(h.permiso)))
    .map((h, i) => ({ h, i }))
    .sort((a, b) => (usos[b.h.a] ?? 0) - (usos[a.h.a] ?? 0) || a.i - b.i)
    .slice(0, 6)
    .map((x) => x.h)

  const t = tesoreria.data
  const sinReglaPresente = !!presente.error && /regla/i.test(mensajeDeError(presente.error))
  const pendientes: { icono: ReactNode; texto: ReactNode; a: string; accion: string; tono: 'azul' | 'ambar' }[] = []
  if (apruebaTesoreria && t?.pendientesDeRevision) {
    pendientes.push({ icono: <IcoRevisar />, tono: 'azul', a: '/panel/tesoreria?estado=REGISTRADO', accion: 'Revisar ahora',
      texto: <><b>{t.pendientesDeRevision}</b> {t.pendientesDeRevision === 1 ? 'movimiento espera' : 'movimientos esperan'} tu revisión · {enSoles(t.montoPendiente)}</> })
  }
  if (t?.observados) {
    pendientes.push({ icono: <IcoAlerta />, tono: 'ambar', a: '/panel/tesoreria?estado=OBSERVADO', accion: 'Ver observados',
      texto: <><b>{t.observados}</b> {t.observados === 1 ? 'movimiento observado' : 'movimientos observados'} por corregir</> })
  }
  if (sinReglaPresente) {
    pendientes.push({ icono: <IcoRegalo />, tono: 'ambar', a: '/panel/presente', accion: 'Configurar',
      texto: <>Falta configurar la regla del <b>Presente Navideño {anio}</b></> })
  }

  return (
    <div className="space-y-6">
      {/* Saludo */}
      <section className="ini-hero relative overflow-hidden rounded-2xl px-6 py-7 text-white shadow-lg sm:px-8">
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-5">
          <div className="min-w-0">
            <p className="text-sm font-medium text-marca-100/90 first-letter:uppercase">{fechaHoy()}</p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">{saludo(horaLima())}, {nombrePila(sesion?.nombre ?? '')}</h1>
            <p className="mt-1.5 inline-flex items-center gap-2 text-sm text-marca-100">
              <span className="rounded-full bg-white/12 px-2.5 py-0.5 text-xs font-semibold text-oro-300 ring-1 ring-white/20">{sesion?.cargoNombre ?? CARGOS[sesion?.cargo ?? ''] ?? sesion?.cargo}</span>
              Resumen del {anio}
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Chip valor={pendientes.length} texto={pendientes.length === 1 ? 'pendiente' : 'pendientes'} resalta={pendientes.length > 0} />
            {verTesoreria && t && <Chip valor={enSoles(t.saldoCaja ?? t.saldo)} texto={t.saldoCaja != null ? 'saldo en caja' : `saldo ${anio}`} />}
            {verAportes && presente.data && <Chip valor={presente.data.afiliados} texto="afiliados" />}
          </div>
        </div>
      </section>

      {!verAportes && !verTesoreria && accesos.length === 0 && (
        <Aviso tipo="info">Tu cargo todavía no tiene pantallas disponibles en esta versión.</Aviso>
      )}

      {/* Pendientes */}
      {(verAportes || verTesoreria) && (
        <section>
          <TituloBloque>Para hoy</TituloBloque>
          {pendientes.length ? (
            <ul className="grid gap-3 md:grid-cols-2">
              {pendientes.map((p) => (
                <li key={p.a}>
                  <Link to={p.a} className={`ini-pend group flex items-center gap-4 rounded-xl bg-white p-4 shadow-sm ring-1 transition hover:-translate-y-0.5 hover:shadow-md ${p.tono === 'azul' ? 'ring-sky-200' : 'ring-amber-200'}`}>
                    <span className={`grid size-11 flex-none place-items-center rounded-xl ${p.tono === 'azul' ? 'bg-sky-50 text-sky-700' : 'bg-amber-50 text-amber-700'}`}>{p.icono}</span>
                    <span className="min-w-0 flex-1 text-sm text-slate-700">{p.texto}</span>
                    <span className={`flex-none text-sm font-semibold ${p.tono === 'azul' ? 'text-sky-700' : 'text-amber-700'}`}>{p.accion} <span className="inline-block transition group-hover:translate-x-0.5">→</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex items-center gap-3 rounded-xl bg-emerald-50/70 px-4 py-3.5 text-sm text-emerald-800 ring-1 ring-emerald-200">
              <span className="grid size-8 place-items-center rounded-full bg-emerald-100"><IcoCheck /></span>
              Todo al día: no tienes nada pendiente.
            </div>
          )}
        </section>
      )}

      {/* Accesos rápidos */}
      {accesos.length > 0 && (
        <section>
          <TituloBloque>Accesos rápidos</TituloBloque>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {accesos.map((h) => (
              <Link key={h.a} to={h.a} className="lz-item group flex flex-col items-start gap-3 rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-slate-300">
                <span className="lz-ico size-11! rounded-xl!" style={{ color: h.color, backgroundColor: h.fondo }}><Icono h={h} /></span>
                <span>
                  <span className="block text-sm font-semibold text-slate-900">{h.texto}</span>
                  <span className="block text-xs text-slate-500">{h.desc}</span>
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {verAportes && <ResumenEntrega anio={anio} />}

      <div className={`grid gap-6 ${verTesoreria && verAportes ? 'xl:grid-cols-5' : ''}`}>
        {/* Tesorería */}
        {verTesoreria && (
          <Bloque titulo={`Tesorería ${anio}`} a="/panel/tesoreria" ir="Ir a Tesorería" className={verAportes ? 'xl:col-span-3' : ''}>
            {tesoreria.isLoading && <Esqueleto />}
            {tesoreria.error && <Aviso>{mensajeDeError(tesoreria.error)}</Aviso>}
            {t && (
              <>
                <div className="grid gap-3 sm:grid-cols-3">
                  <Kpi etiqueta="Ingresos" valor={enSoles(t.ingresos)} color="emerald" icono={<IcoSube />} />
                  <Kpi etiqueta="Egresos" valor={enSoles(t.egresos)} color="rose" icono={<IcoBaja />} />
                  <Kpi etiqueta="Saldo del año" valor={enSoles(t.saldo)} color={t.saldo < 0 ? 'rose' : 'marca'} icono={<IcoBilletera />} />
                </div>
                <Balanza ingresos={t.ingresos} egresos={t.egresos} />
                <Categorias lista={t.porCategoria.filter((c) => c.tipo === 'EGRESO')} />
                {t.saldoCaja != null && (
                  <p className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600 ring-1 ring-slate-200">
                    <span>Saldo en caja acumulado</span>
                    <b className={`text-base tabular ${t.saldoCaja < 0 ? 'text-rose-700' : 'text-slate-900'}`}>{enSoles(t.saldoCaja)}</b>
                  </p>
                )}
              </>
            )}
          </Bloque>
        )}

        {/* Presente Navideño */}
        {verAportes && (
          <Bloque titulo={`Presente Navideño ${anio}`} a="/panel/presente" ir="Ver detalle" className={verTesoreria ? 'xl:col-span-2' : ''}>
            {presente.isLoading && <Esqueleto />}
            {presente.error && (sinReglaPresente ? (
              <div className="flex flex-col items-center px-4 py-6 text-center">
                <span className="grid size-14 place-items-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200"><IcoRegalo grande /></span>
                <p className="mt-3 font-semibold text-slate-900">Aún no hay regla para {anio}</p>
                <p className="mt-1 max-w-xs text-sm text-slate-500">Define los meses y el aporte que se necesitan para recibir el presente de este año.</p>
                <Link to="/panel/presente" className="mt-4 rounded-lg bg-marca-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-marca-800">Configurar la regla</Link>
              </div>
            ) : <Aviso>{mensajeDeError(presente.error)}</Aviso>)}
            {presente.data && <Presente p={presente.data} />}
          </Bloque>
        )}
      </div>
    </div>
  )
}

/* ---------- piezas ---------- */

function TituloBloque({ children }: { children: ReactNode }) {
  return <h2 className="mb-3 text-xs font-bold uppercase tracking-[.14em] text-slate-500">{children}</h2>
}

function Chip({ valor, texto, resalta }: { valor: ReactNode; texto: string; resalta?: boolean }) {
  return (
    <div className={`rounded-xl px-4 py-2.5 ring-1 backdrop-blur-sm ${resalta ? 'bg-oro-500/20 ring-oro-300/50' : 'bg-white/10 ring-white/15'}`}>
      <p className={`text-lg font-bold leading-tight tabular ${resalta ? 'text-oro-300' : 'text-white'}`}>{valor}</p>
      <p className="text-xs text-marca-100/90">{texto}</p>
    </div>
  )
}

function Bloque({ titulo, a, ir, className = '', children }: { titulo: string; a: string; ir: string; className?: string; children: ReactNode }) {
  return (
    <section className={`rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200 sm:p-6 ${className}`}>
      <header className="mb-5 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900">{titulo}</h2>
        <Link to={a} className="group text-sm font-medium text-marca-700 hover:text-marca-800">{ir} <span className="inline-block transition group-hover:translate-x-0.5">→</span></Link>
      </header>
      {children}
    </section>
  )
}

const COLOR_KPI = {
  emerald: 'bg-emerald-50 text-emerald-700',
  rose: 'bg-rose-50 text-rose-700',
  marca: 'bg-marca-50 text-marca-700',
} as const

function Kpi({ etiqueta, valor, color, icono }: { etiqueta: string; valor: ReactNode; color: keyof typeof COLOR_KPI; icono: ReactNode }) {
  return (
    <div className="flex items-center gap-3 rounded-xl bg-slate-50/70 p-3.5 ring-1 ring-slate-200/80">
      <span className={`grid size-10 flex-none place-items-center rounded-lg ${COLOR_KPI[color]}`}>{icono}</span>
      <div className="min-w-0">
        <p className="text-xs font-medium text-slate-500">{etiqueta}</p>
        <p className="truncate text-lg font-bold text-slate-900 tabular">{valor}</p>
      </div>
    </div>
  )
}

/** Barra de ingresos contra egresos del año. */
function Balanza({ ingresos, egresos }: { ingresos: number; egresos: number }) {
  const total = ingresos + egresos
  if (!total) {
    return <p className="mt-4 rounded-lg border border-dashed border-slate-300 px-4 py-3 text-center text-sm text-slate-500">Todavía no hay movimientos aprobados este año.</p>
  }
  const pi = (ingresos / total) * 100
  return (
    <div className="mt-5">
      <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100">
        <div className="bg-emerald-500 transition-all" style={{ width: `${pi}%` }} />
        <div className="bg-rose-400 transition-all" style={{ width: `${100 - pi}%` }} />
      </div>
      <p className="mt-1.5 flex justify-between text-xs text-slate-500">
        <span><i className="mr-1 inline-block size-2 rounded-full bg-emerald-500" />Ingresos {Math.round(pi)}%</span>
        <span><i className="mr-1 inline-block size-2 rounded-full bg-rose-400" />Egresos {Math.round(100 - pi)}%</span>
      </p>
    </div>
  )
}

/** En qué se gastó: las 4 categorías de egreso más grandes. */
function Categorias({ lista }: { lista: { categoria: string; total: number }[] }) {
  const top = [...lista].sort((a, b) => b.total - a.total).slice(0, 4)
  if (!top.length) return null
  const max = top[0].total || 1
  return (
    <div className="mt-5">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Principales gastos</p>
      <ul className="space-y-2">
        {top.map((c) => (
          <li key={c.categoria} className="text-sm">
            <div className="flex justify-between gap-3"><span className="truncate text-slate-700">{c.categoria}</span><span className="font-medium text-slate-900 tabular">{enSoles(c.total)}</span></div>
            <div className="mt-1 h-1.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-marca-600/70" style={{ width: `${(c.total / max) * 100}%` }} /></div>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Anillo con el avance del Presente: cuántos acreditan del total. */
function Presente({ p }: { p: ResumenPresente }) {
  const pct = p.afiliados ? Math.round((p.acreditan / p.afiliados) * 100) : 0
  const r = 44, c = 2 * Math.PI * r
  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row xl:flex-col 2xl:flex-row">
      <div className="relative size-36 flex-none">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r={r} fill="none" stroke="#eef2f7" strokeWidth="10" />
          <circle cx="50" cy="50" r={r} fill="none" stroke="url(#ini-anillo)" strokeWidth="10" strokeLinecap="round"
            strokeDasharray={`${(pct / 100) * c} ${c}`} className="transition-[stroke-dasharray] duration-700" />
          <defs><linearGradient id="ini-anillo" x1="0" x2="1"><stop offset="0" stopColor="#e6a817" /><stop offset="1" stopColor="#0e8c6b" /></linearGradient></defs>
        </svg>
        <div className="absolute inset-0 grid place-items-center text-center">
          <div><p className="text-3xl font-bold text-slate-900 tabular">{pct}%</p><p className="text-[11px] text-slate-500">acreditan</p></div>
        </div>
      </div>
      <dl className="grid w-full flex-1 grid-cols-2 gap-2.5 text-sm">
        <Dato etiqueta="Afiliados" valor={p.afiliados} detalle={`${MESES[p.mesInicio - 1]}–${MESES[p.mesFin - 1]}`} />
        <Dato etiqueta="Acreditan" valor={p.acreditan} tono="text-emerald-700" />
        <Dato etiqueta="Deben" valor={p.deben} tono={p.deben ? 'text-amber-700' : undefined} />
        <Dato etiqueta="Por regularizar" valor={enSoles(p.deudaTotal)} tono={p.deudaTotal ? 'text-amber-700' : undefined} />
      </dl>
    </div>
  )
}

function Dato({ etiqueta, valor, detalle, tono = 'text-slate-900' }: { etiqueta: string; valor: ReactNode; detalle?: string; tono?: string }) {
  return (
    <div className="rounded-lg bg-slate-50/70 px-3 py-2 ring-1 ring-slate-200/80">
      <dt className="text-xs text-slate-500">{etiqueta}{detalle && <span className="text-slate-400"> · {detalle}</span>}</dt>
      <dd className={`text-lg font-bold tabular ${tono}`}>{valor}</dd>
    </div>
  )
}

function Esqueleto() {
  return (
    <div className="animate-pulse space-y-3" aria-label="Cargando">
      <div className="grid gap-3 sm:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-16 rounded-xl bg-slate-100" />)}</div>
      <div className="h-2.5 rounded-full bg-slate-100" />
      <div className="h-24 rounded-xl bg-slate-100" />
    </div>
  )
}

/* ---------- íconos (24 × 24, trazo) ---------- */
const Svg = ({ children, className = 'size-5' }: { children: ReactNode; className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>{children}</svg>
)
const IcoRevisar = () => <Svg><path d="M9 11l2 2 4-4" /><rect x="3" y="4" width="18" height="16" rx="3" /></Svg>
const IcoAlerta = () => <Svg><path d="M12 9v4m0 3.5v.01" /><path d="M10.3 3.9 2.4 17.6A2 2 0 0 0 4.1 20.6h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" /></Svg>
const IcoRegalo = ({ grande }: { grande?: boolean }) => <Svg className={grande ? 'size-7' : 'size-5'}><rect x="3" y="9" width="18" height="4" rx="1" /><path d="M5 13v7h14v-7M12 9v11" /><path d="M12 9C10.4 6.2 7.3 4.6 6.2 6.4 5.2 8.2 8 9 12 9zm0 0c1.6-2.8 4.7-4.4 5.8-2.6 1 1.8-1.8 2.6-5.8 2.6z" /></Svg>
const IcoCheck = () => <Svg className="size-4"><path d="m5 12 5 5 9-10" /></Svg>
const IcoSube = () => <Svg><path d="M7 17 17 7M9 7h8v8" /></Svg>
const IcoBaja = () => <Svg><path d="M7 7l10 10M17 9v8H9" /></Svg>
const IcoBilletera = () => <Svg><path d="M3 7a2 2 0 0 1 2-2h12v4" /><rect x="3" y="7" width="18" height="13" rx="2" /><circle cx="16.5" cy="13.5" r="1.3" /></Svg>
