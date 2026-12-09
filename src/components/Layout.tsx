import { useEffect, useState } from 'react'
import { NavLink, Outlet, ScrollRestoration } from 'react-router'
import { useAuth } from '../lib/auth'
import Sello from '../sitio/sello/Sello'
import { CARGOS } from '../lib/formato'

type Enlace = { a: string; texto: string; permiso?: string }

const ENLACES: Enlace[] = [
  { a: '/panel', texto: 'Inicio' },
  { a: '/panel/afiliados', texto: 'Afiliados', permiso: 'AFILIADOS_FICHA:VER' },
  { a: '/panel/aportes', texto: 'Aportes', permiso: 'APORTES:VER' },
  { a: '/panel/presente', texto: 'Presente Navideño', permiso: 'APORTES:VER' },
  { a: '/panel/tesoreria', texto: 'Tesorería', permiso: 'TESORERIA:VER' },
  { a: '/panel/documentos', texto: 'Documentos', permiso: 'DOCUMENTOS:VER' },
  { a: '/panel/comunicados', texto: 'Comunicados', permiso: 'COMUNICADOS:VER' },
  { a: '/panel/catalogos', texto: 'Catálogos', permiso: 'CATALOGOS:EDITAR' },
  { a: '/panel/usuarios', texto: 'Usuarios', permiso: 'USUARIOS:VER' },
]

export default function Layout() {
  const { sesion, salir, tiene } = useAuth()
  const visibles = ENLACES.filter((e) => !e.permiso || tiene(e.permiso))

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b-[3px] border-oro-500 bg-marca-900 text-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <Sello variante="mini" tema="oscuro" className="w-9" />
            <div className="leading-tight">
              <p className="text-sm font-semibold">SIGTRASALUD</p>
              <p className="text-xs text-marca-100">Lima Norte</p>
            </div>
          </div>
          <nav aria-label="Principal" className="order-3 -mx-1 flex w-full gap-1 overflow-x-auto md:order-none md:w-auto">
            {visibles.map((e) => (
              <NavLink
                key={e.a}
                to={e.a}
                end={e.a === '/panel'}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-md px-3 py-1.5 text-sm font-medium transition ${isActive ? 'bg-white/15 text-white shadow-[inset_0_-2px_0_var(--color-oro-300)]' : 'text-marca-100 hover:bg-white/10 hover:text-white'}`
                }
              >
                {e.texto}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {sesion && <FotoSesion cargo={sesion.cargo} nombre={sesion.nombre} />}
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-medium">{sesion?.nombre}</p>
              <p className="text-xs text-marca-100">{CARGOS[sesion?.cargo ?? ''] ?? sesion?.cargo}</p>
            </div>
            <button
              onClick={() => salir()}
              className="rounded-md px-3 py-1.5 text-sm font-medium text-marca-100 ring-1 ring-white/25 hover:bg-white/10 hover:text-white"
            >
              Salir
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8">
        <ScrollRestoration />
        <Outlet />
      </main>
    </div>
  )
}

/** Foto de quien inició sesión (la de su cargo); si no tiene, sus iniciales. Se recarga al cambiar la foto. */
function FotoSesion({ cargo, nombre }: { cargo: string; nombre: string }) {
  const [version, setVersion] = useState(0)
  const [fallo, setFallo] = useState<number | null>(null)
  useEffect(() => {
    const alCambiar = () => setVersion((v) => v + 1)
    addEventListener('foto-actualizada', alCambiar)
    return () => removeEventListener('foto-actualizada', alCambiar)
  }, [])
  const iniciales = nombre.split(/\s+/).slice(0, 2).map((p) => p[0]).join('')
  if (fallo === version) {
    return <span className="grid size-9 flex-none place-items-center rounded-full bg-white/15 text-xs font-semibold ring-2 ring-oro-500" aria-hidden>{iniciales}</span>
  }
  return (
    <img src={`/api/publico/fotos/${cargo}?v=${version}`} alt="" onError={() => setFallo(version)}
      className="size-9 flex-none rounded-full object-cover ring-2 ring-oro-500" />
  )
}
