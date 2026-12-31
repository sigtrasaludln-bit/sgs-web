import { useEffect, useState } from 'react'
import { NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { useAuth } from '../lib/auth'
import Sello from '../sitio/sello/Sello'
import { CARGOS } from '../lib/formato'
import { estadoEn, useTransmisiones } from '../sitio/envivo/datos'
import { Icono, Lanzador } from './Herramientas'
import { HERRAMIENTAS, usePreferencias } from './herramientasDatos'

// Estilo de los botones de la barra: botón con reflejo (Uiverse.io, mrhyddenn, licencia MIT), ver .brl-menu en index.css
const claseMenu = ({ isActive }: { isActive: boolean }) => `brl-boton brl-menu ${isActive ? 'activo' : ''}`

export default function Layout() {
  const { sesion, salir, tiene } = useAuth()
  const lista = HERRAMIENTAS.filter((h) => !h.permiso || [h.permiso].flat().some(tiene))
  const { fijadas, usos, alternarFijada, usar } = usePreferencias(sesion?.cargo)
  const enBarra = fijadas.map((a) => lista.find((h) => h.a === a)).filter((h) => h !== undefined)
  const [abierto, setAbierto] = useState(false)
  const { pathname } = useLocation()
  const actual = lista.find((h) => pathname === h.a || pathname.startsWith(`${h.a}/`))?.a ?? ''

  // Cuenta cada vez que se entra a una herramienta (para «Más usadas»)
  useEffect(() => { if (actual) usar(actual) }, [actual, usar])

  // Ctrl K (o Cmd K) abre y cierra; «/» abre si no se está escribiendo en un campo
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      const escribiendo = e.target instanceof HTMLElement && (e.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setAbierto((v) => !v) }
      else if (e.key === '/' && !escribiendo) { e.preventDefault(); setAbierto(true) }
    }
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [])

  const { data: vivo } = useTransmisiones()
  const enVivo = !!vivo?.actual && estadoEn(vivo.actual, Date.parse(vivo.ahora)) === 'EN_VIVO'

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
          <nav aria-label="Principal" className="order-3 -mx-1 -my-3 flex w-full gap-1 overflow-x-auto px-1 py-3 md:order-none md:w-auto">
            <NavLink to="/panel" end className={claseMenu}>Inicio</NavLink>
            <button type="button" onClick={() => setAbierto(true)} aria-haspopup="dialog" aria-expanded={abierto}
              title="Herramientas (Ctrl K)" className={`brl-boton brl-menu inline-flex items-center gap-2 ${abierto ? 'activo' : ''}`}>
              <svg viewBox="0 0 24 24" fill="currentColor" className="size-4" aria-hidden>
                <rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" />
                <rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" />
              </svg>
              Herramientas
              {enVivo && <span className="lz-punto" title="Hay una transmisión en vivo" />}
            </button>
            {enBarra.map((h) => (
              <NavLink key={h.a} to={h.a} className={claseMenu}>
                <span className="inline-flex items-center gap-2"><Icono h={h} className="size-4 opacity-80" />{h.texto}</span>
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            {sesion && <FotoSesion cargo={sesion.cargo} nombre={sesion.nombre} />}
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-medium">{sesion?.nombre}</p>
              <p className="text-xs text-marca-100">{sesion?.cargoNombre ?? CARGOS[sesion?.cargo ?? ''] ?? sesion?.cargo}</p>
            </div>
            <button
              onClick={() => salir()}
              className="brl-boton brl-chico" // botón con reflejo (Uiverse.io, mrhyddenn, licencia MIT)
            >
              Salir
            </button>
          </div>
        </div>
      </header>
      {abierto && (
        <Lanzador cerrar={() => setAbierto(false)} lista={lista} actual={actual} fijadas={fijadas} usos={usos}
          alternarFijada={alternarFijada} enVivo={enVivo} />
      )}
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
