import { useEffect } from 'react'
import { Link } from 'react-router'

/**
 * Página «No encontrada» para direcciones que no existen (antes se redirigía a la portada sin avisar).
 * El servidor responde 200 porque la web es una sola página; por eso se marca noindex para que Google no la guarde.
 */
export default function NoEncontrada() {
  useEffect(() => {
    const titulo = document.title
    document.title = 'Página no encontrada · SIGTRASALUD Lima Norte'
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex'
    document.head.appendChild(meta)
    return () => { document.title = titulo; meta.remove() }
  }, [])

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 py-20 text-center">
      <p className="text-7xl font-black tracking-tight text-oro-500">404</p>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]">No encontramos esta página</h1>
      <p className="mt-3 text-sm text-slate-600 noche:text-[#A9BCD6]">
        Puede que el enlace esté mal escrito o que la página ya no exista.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/" className="rounded-full bg-marca-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-marca-700">Ir al inicio</Link>
        <Link to="/comunicados" className="rounded-full px-5 py-2.5 text-sm font-semibold text-marca-900 ring-1 ring-slate-300 transition hover:bg-slate-50 noche:text-[#E6EEF8] noche:ring-white/20 noche:hover:bg-white/5">Ver comunicados</Link>
        <Link to="/consulta" className="rounded-full px-5 py-2.5 text-sm font-semibold text-marca-900 ring-1 ring-slate-300 transition hover:bg-slate-50 noche:text-[#E6EEF8] noche:ring-white/20 noche:hover:bg-white/5">Consultar mis aportes</Link>
      </div>
    </main>
  )
}
