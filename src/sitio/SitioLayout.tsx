import { Link, NavLink, Outlet } from 'react-router'
import { SITIO } from './contenido'

const ANIO = new Date().getFullYear()

export function Marca({ claro = false }: { claro?: boolean }) {
  return (
    <Link to="/" className="flex items-center gap-3">
      {SITIO.logo
        ? <img src={SITIO.logo} alt="" className="size-10 rounded-lg object-contain" />
        : <span className={`grid size-10 place-items-center rounded-lg text-xs font-black tracking-tight ${claro ? 'bg-white/15 text-white' : 'bg-marca-700 text-white'}`}>SGS</span>}
      <span className="leading-tight">
        <span className={`block text-base font-bold ${claro ? 'text-white' : 'text-slate-900'}`}>SIGTRASALUD</span>
        <span className={`block text-xs ${claro ? 'text-marca-100' : 'text-slate-500'}`}>Lima Norte</span>
      </span>
    </Link>
  )
}

export default function SitioLayout() {
  const enlace = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-2 text-sm font-medium transition ${isActive ? 'text-marca-800' : 'text-slate-600 hover:text-slate-900'}`
  return (
    <div className="min-h-dvh bg-white">
      <header className="sticky top-0 z-20 border-b border-slate-200/70 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
          <Marca />
          <nav aria-label="Sitio" className="hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={enlace}>Inicio</NavLink>
            <a href="/#nosotros" className={enlace({ isActive: false })}>Nosotros</a>
            <a href="/#afiliate" className={enlace({ isActive: false })}>Afíliate</a>
            <NavLink to="/comunicados" className={enlace}>Comunicados</NavLink>
            <a href="/#documentos" className={enlace({ isActive: false })}>Documentos</a>
          </nav>
          <Link to="/ingresar" className="rounded-lg bg-marca-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-marca-800">
            Acceso directiva
          </Link>
        </div>
      </header>
      <Outlet />
      <footer className="bg-marca-900 text-marca-100">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-12 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-3">
            <Marca claro />
            <p className="max-w-sm text-sm">{SITIO.lema}.</p>
            {SITIO.registro && <p className="max-w-sm text-xs text-marca-100/80">{SITIO.registro}</p>}
          </div>
          <div className="text-sm">
            <p className="mb-2 font-semibold text-white">Secciones</p>
            <ul className="space-y-1.5">
              <li><a href="/#nosotros" className="hover:text-white">Nosotros</a></li>
              <li><a href="/#afiliate" className="hover:text-white">Cómo afiliarse</a></li>
              <li><Link to="/comunicados" className="hover:text-white">Comunicados</Link></li>
              <li><a href="/#documentos" className="hover:text-white">Documentos</a></li>
            </ul>
          </div>
          <div className="text-sm">
            <p className="mb-2 font-semibold text-white">Directiva</p>
            <Link to="/ingresar" className="hover:text-white">Acceso al sistema →</Link>
            <p className="mt-4 text-xs text-marca-100/70">
              Tus datos personales están protegidos conforme a la Ley N.° 29733. Solo la Junta Directiva accede a ellos.
            </p>
          </div>
        </div>
        <p className="border-t border-white/10 py-4 text-center text-xs text-marca-100/70">© {ANIO} {SITIO.nombre}</p>
      </footer>
    </div>
  )
}
