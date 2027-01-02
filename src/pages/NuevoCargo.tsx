/*
 * «+ Nuevo cargo…» y «Editar cargo y permisos» en Usuarios: la Secretaría General crea o cambia un cargo y elige,
 * módulo por módulo, qué puede hacer. Uno nuevo empieza en «Sin acceso»; se pueden copiar los permisos de otro cargo.
 * Al editar, el código no cambia y los permisos nuevos valen desde el próximo inicio de sesión de cada cuenta.
 */
import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Aviso, Boton, Cargando } from '../components/ui'
import { api, mensajeDeError } from '../lib/api'
import type { Cargo } from '../lib/tipos'

type Nivel = 'V' | 'E' | 'A'
type Matriz = {
  modulos: { codigo: string; nombre: string; niveles: Nivel[] }[]
  permisos: { cargo: string; modulo: string; nivel: Nivel }[]
}

const NOMBRE_NIVEL: Record<Nivel, string> = { V: 'Ver', E: 'Ver y editar', A: 'Ver y aprobar' }

/** Módulos con opciones propias (en vez de ver / editar / aprobar). GASTOS: «ver» no da nada, solo cuenta registrar. */
const OPCIONES_PROPIAS: Record<string, { niveles: Nivel[]; nombre: Partial<Record<Nivel, string>>; ayuda: string }> = {
  GASTOS: {
    niveles: ['E'],
    nombre: { E: 'Sí, registra sus gastos' },
    ayuda: 'Registra sus egresos de movilidad, alimentación y similares en Tesorería → «Mis gastos». Solo cuentan cuando la Secretaría General los aprueba con el comprobante.',
  },
  GASTOS_SG: {
    niveles: ['A'],
    nombre: { A: 'Sí, aprueba u observa los gastos de la SG' },
    ayuda: 'La Secretaría General no puede aprobar lo que registra: sus gastos operativos los revisa este cargo, en Tesorería. No da acceso al resto de Tesorería. Algún cargo (distinto de la SG) debe tenerlo siempre.',
  },
}

/** Permisos que dan acceso a datos delicados o al control del sistema: se avisan en palabras. */
const SENSIBLES: Record<string, (n: Nivel) => string | null> = {
  USUARIOS: (n) => (n === 'V' ? 'ver las cuentas de la directiva' : 'crear cuentas y cambiar cargos'),
  AFILIADOS_ELIMINAR: () => 'eliminar afiliados',
  EXPORTAR_PADRON: () => 'descargar el padrón de afiliados',
  TESORERIA: (n) => (n === 'V' ? null : n === 'A' ? 'aprobar movimientos de tesorería' : 'registrar movimientos de tesorería'),
  AUDITORIA: () => 'ver el historial de auditoría',
  FICHAS: (n) => (n === 'V' ? 'ver las fichas de afiliación (datos personales)' : n === 'A' ? 'gestionar y eliminar fichas de afiliación' : 'subir escaneos y registrar fichas en el padrón'),
  CODIGOS_APORTE: (n) => (n === 'V' ? null : 'cambiar los códigos y montos de aporte'),
  GASTOS_SG: () => 'aprobar u observar los gastos de la Secretaría General',
}

const PALABRAS_VACIAS = /\b(de|del|la|las|el|los|y|e|en|dd\.?\s*hh\.?)\b/gi
const siglaDe = (nombre: string) =>
  nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(PALABRAS_VACIAS, ' ').split(/[^A-Za-z]+/).filter(Boolean).map((p) => p[0].toUpperCase()).join('').slice(0, 10)

/** El cargo de la Secretaría General no puede perder «Ver y editar» en Usuarios: nadie podría administrar las cuentas. */
const BLOQUEADO = { cargo: 'SG', modulo: 'USUARIOS', nivel: 'E' as Nivel }

export default function NuevoCargo({ cargos, existente, cuentas = 0, alCrear, alCancelar }: {
  cargos: Cargo[]
  /** Con un cargo: lo edita (nombre y permisos). Sin él: crea uno nuevo. */
  existente?: Cargo
  /** Cuántas cuentas activas tienen este cargo (solo para avisar al editar) */
  cuentas?: number
  alCrear: (c: Cargo) => void
  alCancelar: () => void
}) {
  const matriz = useQuery({ queryKey: ['matriz-permisos'], queryFn: () => api<Matriz>('/api/usuarios/matriz') })
  const [nombre, setNombre] = useState(existente?.nombre ?? '')
  const [codigo, setCodigo] = useState(existente?.codigo ?? '')
  const [codigoTocado, setCodigoTocado] = useState(!!existente)
  // null = aún sin tocar: al editar se muestran los permisos actuales del cargo
  const [elegidos, setNiveles] = useState<Record<string, Nivel | ''> | null>(null)
  const [confirmado, setConfirmado] = useState(false)

  const permisosDe = (cargo: string) => {
    const n: Record<string, Nivel> = {}
    for (const p of matriz.data?.permisos ?? []) if (p.cargo === cargo) n[p.modulo] = p.nivel
    return n
  }
  const niveles: Record<string, Nivel | ''> = elegidos ?? (existente ? permisosDe(existente.codigo) : {})

  const crear = useMutation({
    mutationFn: () => {
      const permisos = Object.entries(niveles).filter(([, n]) => n).map(([modulo, nivel]) => ({ modulo, nivel }))
      return existente
        ? api<Cargo>(`/api/usuarios/cargos/${existente.codigo}`, { method: 'PUT', body: { nombre: nombre.trim(), permisos } })
        : api<Cargo>('/api/usuarios/cargos', { method: 'POST', body: { codigo, nombre: nombre.trim(), permisos } })
    },
    onSuccess: alCrear,
  })

  if (matriz.isPending) return <Cargando />
  if (matriz.isError) return <Aviso>{mensajeDeError(matriz.error)}</Aviso>

  const limpio = nombre.trim().replace(/\s+/g, ' ')
  const error = !limpio ? null
    : limpio.length < 8 ? 'Escribe el nombre completo del cargo.'
      : cargos.some((c) => c.codigo !== existente?.codigo && c.nombre.toLowerCase() === limpio.toLowerCase()) ? 'Ya existe un cargo con ese nombre.'
        : !/^[A-Z]{2,10}$/.test(codigo) ? 'El código debe tener de 2 a 10 letras, sin tildes ni espacios.'
          : !existente && cargos.some((c) => c.codigo === codigo) ? `El código ${codigo} ya lo usa otro cargo.`
            : null
  const marcados = Object.values(niveles).filter(Boolean).length
  const avisos = Object.entries(niveles).flatMap(([m, n]) => (n && SENSIBLES[m] ? [SENSIBLES[m](n)] : [])).filter((x): x is string => !!x)

  const copiarDe = (cargo: string) => {
    const n: Record<string, Nivel | ''> = permisosDe(cargo)
    if (existente?.codigo === BLOQUEADO.cargo) n[BLOQUEADO.modulo] = BLOQUEADO.nivel
    setNiveles(n)
  }
  // Qué cambia respecto de lo que el cargo tiene hoy
  const originales = existente ? permisosDe(existente.codigo) : {}
  const cambios = existente
    ? matriz.data.modulos.filter((m) => (originales[m.codigo] ?? '') !== (niveles[m.codigo] ?? '')).length + (limpio !== existente.nombre ? 1 : 0)
    : 0

  return (
    // Este panel va dentro del formulario de la cuenta: Enter no debe enviar ese formulario
    <div className="space-y-4" onKeyDown={(e) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault() }}>
      {crear.isError && <Aviso>{mensajeDeError(crear.error)}</Aviso>}
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Nombre del cargo</span>
          <input autoFocus={!existente} value={nombre} maxLength={80} placeholder="Ej.: Secretaría de Prensa y Propaganda"
            className="w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600"
            onChange={(e) => { setNombre(e.target.value); if (!codigoTocado) setCodigo(siglaDe(e.target.value)) }} />
        </label>
        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Código</span>
          <input value={codigo} maxLength={10} placeholder="SPP" disabled={!!existente}
            title={existente ? 'El código no cambia: lo usan las cuentas, los comunicados y la junta.' : undefined}
            className="w-full rounded-lg border-0 px-3 py-2 font-mono text-sm uppercase ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600 disabled:bg-slate-50 disabled:text-slate-500"
            onChange={(e) => { setCodigoTocado(true); setCodigo(e.target.value.toUpperCase().replace(/[^A-Z]/g, '')) }} />
        </label>
      </div>
      {error && <p className="text-sm font-medium text-red-700">{error}</p>}

      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
        <span className="text-slate-600">{existente ? 'Copiar los permisos de:' : 'Empezar con los permisos de:'}</span>
        <select className="rounded-md border-0 py-1 pl-2 pr-8 text-sm ring-1 ring-inset ring-slate-300" defaultValue=""
          onChange={(e) => (e.target.value ? copiarDe(e.target.value) : existente ? setNiveles(null) : setNiveles({}))}>
          <option value="">{existente ? '— Los que tiene ahora —' : '— Ninguno (sin acceso) —'}</option>
          {cargos.filter((c) => c.codigo !== existente?.codigo).map((c) => <option key={c.codigo} value={c.codigo}>{c.nombre}</option>)}
        </select>
      </div>

      <div className="max-h-[22rem] divide-y divide-slate-100 overflow-y-auto rounded-xl ring-1 ring-slate-200">
        {matriz.data.modulos.map((m) => {
          const actual = niveles[m.codigo] ?? ''
          const sensible = !!SENSIBLES[m.codigo]
          const fijo = existente?.codigo === BLOQUEADO.cargo && m.codigo === BLOQUEADO.modulo
          const cambiado = !!existente && (originales[m.codigo] ?? '') !== actual
          const propias = OPCIONES_PROPIAS[m.codigo]
          // La SG no revisa sus propios gastos
          const noParaSg = existente?.codigo === 'SG' && m.codigo === 'GASTOS_SG'
          return (
            <div key={m.codigo} className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 ${actual ? 'bg-marca-50/40' : ''}`}>
              <p className="min-w-0 flex-1 text-sm text-slate-800">
                {m.nombre}
                {sensible && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">Sensible</span>}
                {cambiado && <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">Cambia</span>}
                {fijo && <span className="mt-0.5 block text-xs text-slate-500">La Secretaría General siempre administra las cuentas.</span>}
                {propias && <span className="mt-0.5 block text-xs text-slate-500">{noParaSg ? 'La Secretaría General no puede revisar sus propios gastos: este permiso es para otro cargo.' : propias.ayuda}</span>}
              </p>
              <div className="flex overflow-hidden rounded-lg ring-1 ring-slate-300" role="radiogroup" aria-label={m.nombre}>
                {(['', ...(propias?.niveles ?? m.niveles)] as (Nivel | '')[]).map((n) => (
                  <button key={n || 'no'} type="button" role="radio" aria-checked={actual === n} disabled={(fijo && n !== BLOQUEADO.nivel) || (noParaSg && n !== '')}
                    onClick={() => setNiveles({ ...niveles, [m.codigo]: n })}
                    className={`px-2.5 py-1 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${actual === n ? (n ? 'bg-marca-700 text-white' : 'bg-slate-600 text-white') : 'bg-white text-slate-600 hover:bg-slate-50'}`}>
                    {n ? propias?.nombre[n] ?? NOMBRE_NIVEL[n] : 'Sin acceso'}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
      </div>

      {marcados === 0
        ? <p className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-600">Sin permisos: la persona podrá entrar al panel, pero solo verá el Inicio. Puedes darle permisos ahora o después.</p>
        : avisos.length > 0 && (
          <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900 ring-1 ring-amber-200">
            ⚠ Incluye permisos sensibles: podrá {avisos.join(', ')}. Revisa que sea correcto.
          </p>
        )}

      {existente && (
        <p className="rounded-lg bg-sky-50 px-3 py-2 text-sm text-sky-900 ring-1 ring-sky-200">
          {cuentas === 0 ? 'Ninguna cuenta activa tiene este cargo.' : `Afecta a ${cuentas} cuenta${cuentas === 1 ? '' : 's'} activa${cuentas === 1 ? '' : 's'} con este cargo.`}{' '}
          Los permisos nuevos valen desde su próximo inicio de sesión. El cambio queda en la auditoría.
        </p>
      )}

      <label className="flex items-start gap-2 text-sm font-medium text-slate-700">
        <input type="checkbox" className="mt-0.5 size-4 accent-marca-700" checked={confirmado} onChange={(e) => setConfirmado(e.target.checked)} />
        {existente
          ? 'Confirmo que este cambio fue aprobado por la Junta Directiva y que los permisos son los correctos.'
          : 'Confirmo que este cargo fue aprobado por la Junta Directiva y que sus permisos son los correctos.'}
      </label>

      <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
        <span className="mr-auto text-xs text-slate-500">
          {marcados} módulo{marcados === 1 ? '' : 's'} con acceso{existente && ` · ${cambios ? `${cambios} cambio${cambios === 1 ? '' : 's'}` : 'sin cambios'}`}
        </span>
        <Boton type="button" variante="secundario" onClick={alCancelar}>Cancelar</Boton>
        <Boton type="button" onClick={() => crear.mutate()} cargando={crear.isPending}
          disabled={!limpio || !!error || !confirmado || (!!existente && cambios === 0)}>
          {existente ? 'Guardar cambios' : 'Crear cargo'}
        </Boton>
      </div>
    </div>
  )
}
