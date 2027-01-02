import { useEffect, type CSSProperties } from 'react'
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { claseBrillo } from './brilloClases'
import { SITIO } from './contenido'
import Sello from './sello/Sello'
import InterruptorModo from './InterruptorModo'
import MenuMovil from './MenuMovil'
import RedesPie from './RedesPie'
import MenuNosotros from './menu/MenuNosotros'
import CintaEnVivo from './envivo/CintaEnVivo'
import { useModo } from './modo'

const ANIO = new Date().getFullYear()

// Burbujas del pie: posiciones fijas (generadas una vez con una semilla) para que no cambien en cada render.
function generarBurbujas(n: number) {
  let s = 20261209
  const azar = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648)
  const r = (a: number, b: number) => a + azar() * (b - a)
  return Array.from({ length: n }, () => ({
    '--s': `${r(2, 6).toFixed(2)}rem`, '--d': `${r(5, 9).toFixed(2)}rem`, '--x': `${r(-5, 105).toFixed(1)}%`,
    '--t': `${r(2, 4).toFixed(2)}s`, '--r': `${(-r(2, 4)).toFixed(2)}s`,
  }) as CSSProperties)
}
const BURBUJAS = generarBurbujas(24)

export function Marca({ claro = false }: { claro?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-3">
      {SITIO.logo
        ? <img src={SITIO.logo} alt="" className="size-10 rounded-lg object-contain" />
        : <Sello variante="mini" tema={claro ? 'oscuro' : 'claro'} className="w-11" />}
      <span className={`leading-tight ${claro ? "" : "max-[400px]:hidden"}`}>
        <span className={`block text-base font-bold ${claro ? 'text-white' : 'text-marca-900 noche:text-[#E6EEF8]'}`}>SIGTRASALUD</span>
        <span className={`block text-xs ${claro ? 'text-marca-100' : 'text-slate-500 noche:text-[#A9BCD6]'}`}>Lima Norte</span>
      </span>
    </Link>
  )
}

/**
 * Lleva a la sección del enlace («/#documentos», «/nosotros#equipo») aunque la página siga cargando:
 * reintenta mientras el diseño se acomoda (imágenes y secciones que aparecen después) y se detiene
 * en cuanto la persona desplaza por su cuenta. Antes, al venir de otra página, se quedaba arriba.
 */
function useIrAlAncla() {
  const { pathname, hash, key } = useLocation()
  useEffect(() => {
    if (!hash) return
    const id = decodeURIComponent(hash.slice(1))
    let vueltas = 0, estable = 0, ultimo = Number.NaN, cancelado = false
    const cancelar = () => { cancelado = true }
    addEventListener('wheel', cancelar, { passive: true })
    addEventListener('touchmove', cancelar, { passive: true })
    addEventListener('keydown', cancelar)
    const reloj = setInterval(() => {
      if (cancelado || ++vueltas > 40) return terminar()
      const el = document.getElementById(id)
      // Aún no existe, o la pantalla de bienvenida tiene la página bloqueada
      if (!el || document.documentElement.style.overflow === 'hidden') return
      const margen = parseFloat(getComputedStyle(el).scrollMarginTop) || 0
      const y = Math.max(0, Math.round(el.getBoundingClientRect().top + scrollY - margen))
      if (Math.abs(y - scrollY) > 2) scrollTo({ top: y, behavior: Number.isNaN(ultimo) && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' })
      estable = y === ultimo ? estable + 1 : 0
      ultimo = y
      if (estable >= 5) terminar()
    }, 160)
    function terminar() {
      clearInterval(reloj)
      removeEventListener('wheel', cancelar)
      removeEventListener('touchmove', cancelar)
      removeEventListener('keydown', cancelar)
    }
    return terminar
  }, [pathname, hash, key])
}

export default function SitioLayout() {
  useIrAlAncla()
  const [modo, cambiarModo] = useModo()
  const { pathname } = useLocation()
  const enlace = ({ isActive }: { isActive: boolean }) =>
    `brl-boton brl-menu brl-menu-claro ${isActive ? 'activo' : ''}`
  return (
    // flex + flex-1: con poco contenido, el pie igual queda pegado abajo de la pantalla.
    <div data-modo={modo} className="flex min-h-dvh flex-col overflow-x-clip bg-white transition-colors duration-500 noche:bg-[#030F2E] noche:[color-scheme:dark]">
      {/* Aviso de transmisión en vivo o próxima (solo si hay una) */}
      <CintaEnVivo />
      <header className="cabecera-sitio print:hidden sticky top-0 z-20 border-b-[3px] border-oro-500 bg-white/95 noche:bg-[#030F2E]/95 backdrop-blur">
        <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3 sm:gap-4">
          <Marca />
          <nav aria-label="Sitio" className="hidden items-center gap-1 min-[72rem]:flex">
            <NavLink to="/" end className={enlace}>Inicio</NavLink>
            <MenuNosotros clase="brl-boton brl-menu brl-menu-claro" activo={pathname === '/nosotros'} />
            <Link to="/#afiliate" className={enlace({ isActive: false })}>Afíliate</Link>
            <NavLink to="/comunicados" className={enlace}>Comunicados</NavLink>
            <NavLink to="/agenda" className={enlace}>Agenda</NavLink>
            <Link to="/#documentos" className={enlace({ isActive: false })}>Documentos</Link>
            <NavLink to="/consulta" className={enlace}>Mi consulta</NavLink>
          </nav>
          <div className="flex items-center gap-2">
            <InterruptorModo modo={modo} alCambiar={cambiarModo} />
            {/* En celular, «Mi consulta» y «Acceso directiva» van dentro del menú ☰ */}
            <Link to="/ingresar" className={claseBrillo('solido', true, 'whitespace-nowrap mm-solo-escritorio')}>
              Acceso directiva
            </Link>
            <MenuMovil />
          </div>
        </div>
      </header>
      {/* Al cambiar de página, empieza arriba (y al volver atrás, recupera donde estabas) */}
      <ScrollRestoration />
      <div className="flex-1">
        <Outlet />
      </div>
      {/* Pie con burbujas: adaptado de «CSS Goey footer» de Zed Dash (codepen.io/z-/pen/zYxdRQy), licencia MIT */}
      <footer className="pie-burbujas print:hidden relative z-[1] mt-16 text-marca-100">
        <div className="pie-burbujas-capa" aria-hidden>
          {BURBUJAS.map((estilo, i) => <div key={i} className="pie-burbuja" style={estilo} />)}
        </div>
        <svg width="0" height="0" className="absolute" aria-hidden focusable="false">
          <defs>
            <filter id="pie-gota">
              <feGaussianBlur in="SourceGraphic" stdDeviation="10" result="blur" />
              <feColorMatrix in="blur" mode="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9" />
            </filter>
          </defs>
        </svg>
        <div className="relative z-[2] bg-marca-900">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-3">
            <Marca claro />
            <p className="max-w-sm text-sm">{SITIO.lema}.</p>
            {SITIO.registro && <p className="max-w-sm text-xs text-marca-100/80">{SITIO.registro}</p>}
            {SITIO.contacto.horario && <p className="max-w-sm text-xs text-marca-100/80"><span className="font-semibold text-oro-300">Atención:</span> {SITIO.contacto.horario}</p>}
          </div>
          <div className="text-sm">
            <p className="mb-2 font-semibold text-oro-300">Secciones</p>
            <ul className="space-y-1.5">
              <li><Link to="/nosotros" className="hover:text-white">Nosotros</Link></li>
              <li><Link to="/#afiliate" className="hover:text-white">Cómo afiliarse</Link></li>
              <li><Link to="/comunicados" className="hover:text-white">Comunicados</Link></li>
              <li><Link to="/agenda" className="hover:text-white">Agenda</Link></li>
              <li><Link to="/#documentos" className="hover:text-white">Documentos</Link></li>
              <li><Link to="/consulta" className="hover:text-white">Consulta tu Presente Navideño</Link></li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="mb-2 font-semibold text-oro-300">Directiva</p>
            <Link to="/ingresar" className="hover:text-white">Acceso al sistema <span className="flecha-mov" aria-hidden>→</span></Link>
            <p className="mt-4 text-xs text-marca-100/70">
              Tus datos personales están protegidos conforme a la Ley N.° 29733. Solo la Junta Directiva accede a ellos.
            </p>
            <RedesPie />
          </div>
        </div>
        <p className="border-t border-white/10 py-4 text-center text-xs text-marca-100/70">© {ANIO} {SITIO.nombre}</p>
        </div>
      </footer>
    </div>
  )
}
