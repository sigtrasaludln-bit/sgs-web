import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense, type ComponentType, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, RouterProvider } from 'react-router'
import { ToastProvider } from './components/Toasts'
import { Aviso } from './components/ui'
import { ApiError } from './lib/api'
import { AuthProvider, useAuth } from './lib/auth'
import NoEncontrada from './sitio/NoEncontrada'
import PaginaError from './sitio/PaginaError'
import Portada from './sitio/Portada'
import SitioLayout from './sitio/SitioLayout'

// Carga por partes: el panel, el portal, la ficha y las páginas internas se descargan
// solo cuando alguien entra en ellas. La portada queda liviana.
function perezoso(cargar: () => Promise<{ default: ComponentType }>) {
  const Componente = lazy(cargar)
  return function Perezoso() {
    return (
      <Suspense fallback={<Cargando />}>
        <Componente />
      </Suspense>
    )
  }
}

function Cargando() {
  return (
    <div role="status" className="flex min-h-[40vh] items-center justify-center text-sm text-slate-500 noche:text-slate-400">
      Cargando…
    </div>
  )
}

const Layout = perezoso(() => import('./components/Layout'))
const Inicio = perezoso(() => import('./pages/Inicio'))
const Afiliados = perezoso(() => import('./pages/Afiliados'))
const Aportes = perezoso(() => import('./pages/Aportes'))
const Presente = perezoso(() => import('./pages/Presente'))
const ListaFirmas = perezoso(() => import('./pages/ListaFirmas'))
const Tesoreria = perezoso(() => import('./pages/Tesoreria'))
const Documentos = perezoso(() => import('./pages/Documentos'))
const Comunicados = perezoso(() => import('./pages/Comunicados'))
const BeneficiosWeb = perezoso(() => import('./pages/BeneficiosWeb'))
const TransmisionesWeb = perezoso(() => import('./pages/TransmisionesWeb'))
const AgendaWeb = perezoso(() => import('./pages/AgendaWeb'))
const JuntaWeb = perezoso(() => import('./pages/JuntaWeb'))
const DocumentosWeb = perezoso(() => import('./pages/DocumentosWeb'))
const MiFicha = perezoso(() => import('./pages/MiFicha'))
const Fichas = perezoso(() => import('./pages/Fichas'))
const Catalogos = perezoso(() => import('./pages/Catalogos'))
const Usuarios = perezoso(() => import('./pages/Usuarios'))
const Login = perezoso(() => import('./pages/Login'))
const CambiarClave = perezoso(() => import('./pages/CambiarClave'))
const ConsultaAfiliado = perezoso(() => import('./sitio/ConsultaAfiliado'))
const IngresoAfiliado = perezoso(() => import('./sitio/portal/IngresoAfiliado'))
const PortalAfiliado = perezoso(() => import('./sitio/portal/PortalAfiliado'))
const PaginaNosotros = perezoso(() => import('./sitio/conocenos/PaginaNosotros'))
const PaginaComunidad = perezoso(() => import('./sitio/comunidad/PaginaComunidad'))
const FichaAfiliacion = perezoso(() => import('./sitio/ficha/FichaAfiliacion'))
const RenunciaSindicato = perezoso(() => import('./sitio/ficha/RenunciaSindicato'))
const PaginaAgenda = perezoso(() => import('./sitio/agenda/PaginaAgenda'))
const ListaComunicados = perezoso(() => import('./sitio/ComunicadosPublicos').then((m) => ({ default: m.ListaComunicados })))
const DetalleComunicado = perezoso(() => import('./sitio/ComunicadosPublicos').then((m) => ({ default: m.DetalleComunicado })))

const cliente = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: false,
      // No reintentar errores de permisos o validación; sí los de red.
      retry: (intentos, e) => !(e instanceof ApiError && e.status >= 400 && e.status < 500) && intentos < 2,
    },
  },
})

/** permiso: uno o varios (basta con tener alguno) */
function Protegida({ permiso, children }: { permiso?: string | string[]; children: ReactNode }) {
  const { sesion, tiene } = useAuth()
  if (!sesion) return <Navigate to="/ingresar" replace />
  if (permiso && ![permiso].flat().some(tiene)) return <Aviso>No tienes permiso para ver esta sección.</Aviso>
  return <>{children}</>
}

function SoloSinSesion({ children }: { children: ReactNode }) {
  const { sesion } = useAuth()
  return sesion ? <Navigate to="/panel" replace /> : <>{children}</>
}

const router = createBrowserRouter([
  // Página pública: sin sesión.
  {
    element: <SitioLayout />,
    errorElement: <PaginaError />,
    children: [
      { index: true, element: <Portada /> },
      { path: 'nosotros', element: <PaginaNosotros /> },
      { path: 'comunidad', element: <PaginaComunidad /> },
      { path: 'comunicados', element: <ListaComunicados /> },
      { path: 'agenda', element: <PaginaAgenda /> },
      { path: 'comunicados/:id', element: <DetalleComunicado /> },
      { path: 'consulta', element: <ConsultaAfiliado /> },
      // Portal del afiliado (sesión propia por cookie, distinta de la del panel)
      { path: 'mi-cuenta', element: <PortalAfiliado /> },
      { path: 'mi-cuenta/ingresar', element: <IngresoAfiliado /> },
      // Direcciones que no existen: aviso «No encontrada» (antes iba a la portada sin decir nada)
      { path: '*', element: <NoEncontrada /> },
    ],
  },
  // Ficha de afiliación para llenar en línea e imprimir (página aparte, sin menú, para que imprima solo la hoja)
  { path: '/afiliacion/ficha', element: <FichaAfiliacion />, errorElement: <PaginaError /> },
  { path: '/afiliacion/renuncia', element: <RenunciaSindicato />, errorElement: <PaginaError /> },
  { path: '/ingresar', element: <SoloSinSesion><Login /></SoloSinSesion>, errorElement: <PaginaError /> },
  { path: '/cambiar-clave', element: <CambiarClave />, errorElement: <PaginaError /> },
  { path: '/panel/presente/firmas', element: <Protegida permiso="APORTES:VER"><ListaFirmas /></Protegida>, errorElement: <PaginaError /> },
  {
    path: '/panel',
    element: <Protegida><Layout /></Protegida>,
    errorElement: <PaginaError />,
    children: [
      { index: true, element: <Inicio /> },
      { path: 'afiliados', element: <Protegida permiso="AFILIADOS_FICHA:VER"><Afiliados /></Protegida> },
      { path: 'fichas', element: <Protegida permiso="FICHAS:VER"><Fichas /></Protegida> },
      { path: 'aportes', element: <Protegida permiso="APORTES:VER"><Aportes /></Protegida> },
      { path: 'presente', element: <Protegida permiso="APORTES:VER"><Presente /></Protegida> },
      { path: 'tesoreria', element: <Protegida permiso={['TESORERIA:VER', 'GASTOS:EDITAR']}><Tesoreria /></Protegida> },
      { path: 'documentos', element: <Protegida permiso="DOCUMENTOS:VER"><Documentos /></Protegida> },
      { path: 'comunicados', element: <Protegida permiso="COMUNICADOS:VER"><Comunicados /></Protegida> },
      { path: 'web-beneficios', element: <Protegida permiso="COMUNICADOS:VER"><BeneficiosWeb /></Protegida> },
      { path: 'web-transmisiones', element: <Protegida permiso="COMUNICADOS:VER"><TransmisionesWeb /></Protegida> },
      { path: 'web-agenda', element: <Protegida permiso="COMUNICADOS:VER"><AgendaWeb /></Protegida> },
      { path: 'web-junta', element: <Protegida permiso="COMUNICADOS:VER"><JuntaWeb /></Protegida> },
      { path: 'web-documentos', element: <Protegida permiso="COMUNICADOS:VER"><DocumentosWeb /></Protegida> },
      { path: 'mi-ficha', element: <MiFicha /> },
      { path: 'catalogos', element: <Protegida permiso="CATALOGOS:VER"><Catalogos /></Protegida> },
      { path: 'usuarios', element: <Protegida permiso="USUARIOS:VER"><Usuarios /></Protegida> },
      { path: '*', element: <Navigate to="/panel" replace /> },
    ],
  },
])

export default function App() {
  return (
    <QueryClientProvider client={cliente}>
      <AuthProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </AuthProvider>
    </QueryClientProvider>
  )
}
