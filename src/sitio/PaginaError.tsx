import { isRouteErrorResponse, Link, useRouteError } from 'react-router'

/**
 * Se muestra cuando algo falla al dibujar una página (antes quedaba la pantalla en blanco).
 * Si el fallo es por una versión nueva publicada mientras la página estaba abierta, invita a recargar.
 */
export default function PaginaError() {
  const error = useRouteError()
  const texto = error instanceof Error ? error.message : isRouteErrorResponse(error) ? `${error.status} ${error.statusText}` : String(error ?? '')
  const versionNueva = /dynamically imported module|Importing a module script failed|Failed to fetch/i.test(texto)
  const enPanel = window.location.pathname.startsWith('/panel')

  // Queda en la consola para quien revise el problema (no se muestra el detalle técnico al visitante)
  console.error(error)

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-white px-4 py-16 text-center">
      <img src="/favicon.png" alt="" className="size-16" />
      <h1 className="mt-6 text-2xl font-bold tracking-tight text-marca-900">
        {versionNueva ? 'Hay una versión nueva de la web' : 'Algo salió mal'}
      </h1>
      <p className="mt-3 max-w-md text-sm text-slate-600">
        {versionNueva
          ? 'Recarga la página para ver la versión más reciente.'
          : 'No pudimos mostrar esta página. Vuelve a intentarlo; si el problema sigue, avisa a la directiva.'}
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => window.location.reload()} className="rounded-full bg-marca-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-marca-700">
          Volver a intentar
        </button>
        <Link to={enPanel ? '/panel' : '/'} reloadDocument className="rounded-full px-5 py-2.5 text-sm font-semibold text-marca-900 ring-1 ring-slate-300 transition hover:bg-slate-50">
          {enPanel ? 'Ir al inicio del panel' : 'Ir al inicio'}
        </Link>
      </div>
    </main>
  )
}
