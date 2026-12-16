/*
 * «+ Nuevo cargo…» en Usuarios: la Secretaría General crea un cargo y elige, módulo por módulo, qué puede hacer.
 * Todo empieza en «Sin acceso»; se pueden copiar los permisos de otro cargo y luego ajustarlos.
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

/** Permisos que dan acceso a datos delicados o al control del sistema: se avisan en palabras. */
const SENSIBLES: Record<string, (n: Nivel) => string | null> = {
  USUARIOS: (n) => (n === 'V' ? 'ver las cuentas de la directiva' : 'crear cuentas y cambiar cargos'),
  AFILIADOS_ELIMINAR: () => 'eliminar afiliados',
  EXPORTAR_PADRON: () => 'descargar el padrón de afiliados',
  TESORERIA: (n) => (n === 'V' ? null : n === 'A' ? 'aprobar movimientos de tesorería' : 'registrar movimientos de tesorería'),
  AUDITORIA: () => 'ver el historial de auditoría',
  CODIGOS_APORTE: (n) => (n === 'V' ? null : 'cambiar los códigos y montos de aporte'),
}

const PALABRAS_VACIAS = /\b(de|del|la|las|el|los|y|e|en|dd\.?\s*hh\.?)\b/gi
const siglaDe = (nombre: string) =>
  nombre.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(PALABRAS_VACIAS, ' ').split(/[^A-Za-z]+/).filter(Boolean).map((p) => p[0].toUpperCase()).join('').slice(0, 10)

export default function NuevoCargo({ cargos, alCrear, alCancelar }: { cargos: Cargo[]; alCrear: (c: Cargo) => void; alCancelar: () => void }) {
  const matriz = useQuery({ queryKey: ['matriz-permisos'], queryFn: () => api<Matriz>('/api/usuarios/matriz') })
  const [nombre, setNombre] = useState('')
  const [codigo, setCodigo] = useState('')
  const [codigoTocado, setCodigoTocado] = useState(false)
  const [niveles, setNiveles] = useState<Record<string, Nivel | ''>>({})
  const [confirmado, setConfirmado] = useState(false)

  const crear = useMutation({
    mutationFn: () => api<Cargo>('/api/usuarios/cargos', {
      method: 'POST',
      body: { codigo, nombre: nombre.trim(), permisos: Object.entries(niveles).filter(([, n]) => n).map(([modulo, nivel]) => ({ modulo, nivel })) },
    }),
    onSuccess: alCrear,
  })

  if (matriz.isPending) return <Cargando />
  if (matriz.isError) return <Aviso>{mensajeDeError(matriz.error)}</Aviso>

  const limpio = nombre.trim().replace(/\s+/g, ' ')
  const error = !limpio ? null
    : limpio.length < 8 ? 'Escribe el nombre completo del cargo.'
      : cargos.some((c) => c.nombre.toLowerCase() === limpio.toLowerCase()) ? 'Ya existe un cargo con ese nombre.'
        : !/^[A-Z]{2,10}$/.test(codigo) ? 'El código debe tener de 2 a 10 letras, sin tildes ni espacios.'
          : cargos.some((c) => c.codigo === codigo) ? `El código ${codigo} ya lo usa otro cargo.`
            : null
  const marcados = Object.values(niveles).filter(Boolean).length
  const avisos = Object.entries(niveles).flatMap(([m, n]) => (n && SENSIBLES[m] ? [SENSIBLES[m](n)] : [])).filter((x): x is string => !!x)

  const copiarDe = (cargo: string) => {
    const n: Record<string, Nivel> = {}
    for (const p of matriz.data.permisos) if (p.cargo === cargo) n[p.modulo] = p.nivel
    setNiveles(n)
  }

  return (
    // Este panel va dentro del formulario de la cuenta: Enter no debe enviar ese formulario
    <div className="space-y-4" onKeyDown={(e) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) e.preventDefault() }}>
      {crear.isError && <Aviso>{mensajeDeError(crear.error)}</Aviso>}
      <div className="grid gap-3 sm:grid-cols-[1fr_9rem]">
        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Nombre del cargo</span>
          <input autoFocus value={nombre} maxLength={80} placeholder="Ej.: Secretaría de Prensa y Propaganda"
            className="w-full rounded-lg border-0 px-3 py-2 text-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600"
            onChange={(e) => { setNombre(e.target.value); if (!codigoTocado) setCodigo(siglaDe(e.target.value)) }} />
        </label>
        <label className="space-y-1">
          <span className="text-sm font-medium text-slate-700">Código</span>
          <input value={codigo} maxLength={10} placeholder="SPP"
            className="w-full rounded-lg border-0 px-3 py-2 font-mono text-sm uppercase ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600"
            onChange={(e) => { setCodigoTocado(true); setCodigo(e.target.value.toUpperCase().replace(/[^A-Z]/g, '')) }} />
        </label>
      </div>
      {error && <p className="text-sm font-medium text-red-700">{error}</p>}

      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 text-sm">
        <span className="text-slate-600">Empezar con los permisos de:</span>
        <select className="rounded-md border-0 py-1 pl-2 pr-8 text-sm ring-1 ring-inset ring-slate-300" defaultValue=""
          onChange={(e) => (e.target.value ? copiarDe(e.target.value) : setNiveles({}))}>
          <option value="">— Ninguno (sin acceso) —</option>
          {cargos.map((c) => <option key={c.codigo} value={c.codigo}>{c.nombre}</option>)}
        </select>
      </div>

      <div className="max-h-[22rem] divide-y divide-slate-100 overflow-y-auto rounded-xl ring-1 ring-slate-200">
        {matriz.data.modulos.map((m) => {
          const actual = niveles[m.codigo] ?? ''
          const sensible = !!SENSIBLES[m.codigo]
          return (
            <div key={m.codigo} className={`flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-2.5 ${actual ? 'bg-marca-50/40' : ''}`}>
              <p className="min-w-0 flex-1 text-sm text-slate-800">
                {m.nombre}
                {sensible && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-semibold text-red-700">Sensible</span>}
              </p>
              <div className="flex overflow-hidden rounded-lg ring-1 ring-slate-300" role="radiogroup" aria-label={m.nombre}>
                {(['', ...m.niveles] as (Nivel | '')[]).map((n) => (
                  <button key={n || 'no'} type="button" role="radio" aria-checked={actual === n}
                    onClick={() => setNiveles((x) => ({ ...x, [m.codigo]: n }))}
                    className={`px-2.5 py-1 text-xs font-medium transition ${actual === n ? (n ? 'bg-marca-700 text-white' : 'bg-slate-600 text-white') : 'bg-white text-slate-600 hover:bg-slate-50'}`}>
                    {n ? NOMBRE_NIVEL[n] : 'Sin acceso'}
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

      <label className="flex items-start gap-2 text-sm font-medium text-slate-700">
        <input type="checkbox" className="mt-0.5 size-4 accent-marca-700" checked={confirmado} onChange={(e) => setConfirmado(e.target.checked)} />
        Confirmo que este cargo fue aprobado por la Junta Directiva y que sus permisos son los correctos.
      </label>

      <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
        <span className="mr-auto text-xs text-slate-500">{marcados} módulo{marcados === 1 ? '' : 's'} con acceso</span>
        <Boton type="button" variante="secundario" onClick={alCancelar}>Cancelar</Boton>
        <Boton type="button" onClick={() => crear.mutate()} cargando={crear.isPending} disabled={!limpio || !!error || !confirmado}>Crear cargo</Boton>
      </div>
    </div>
  )
}
