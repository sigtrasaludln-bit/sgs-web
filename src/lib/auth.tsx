import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { api, configurarApi } from './api'
import type { Sesion } from './tipos'

/**
 * Sesión del usuario. El token se guarda en sessionStorage: dura mientras la pestaña esté abierta
 * y se borra al cerrarla (más seguro en computadoras compartidas del establecimiento).
 */
const CLAVE = 'sgs.sesion'

type ContextoAuth = {
  sesion: Sesion | null
  /** Sesión temporal que solo permite cambiar la clave (primer ingreso o clave restablecida). */
  pendienteCambio: Sesion | null
  ingresar: (dni: string, clave: string) => Promise<Sesion>
  salir: (motivo?: string) => void
  tiene: (permiso: string) => boolean
  aviso: string | null
  limpiarAviso: () => void
}

const Contexto = createContext<ContextoAuth | null>(null)

function leer(): Sesion | null {
  try {
    const texto = sessionStorage.getItem(CLAVE)
    if (!texto) return null
    const s = JSON.parse(texto) as Sesion
    return new Date(s.expiraEn).getTime() > Date.now() ? s : null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [sesion, setSesion] = useState<Sesion | null>(leer)
  const [pendienteCambio, setPendienteCambio] = useState<Sesion | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  const salir = useCallback((motivo?: string) => {
    sessionStorage.removeItem(CLAVE)
    setSesion(null)
    setPendienteCambio(null)
    setAviso(motivo ?? null)
  }, [])

  // El cliente de la API lee el token actual y cierra la sesión si el backend responde 401.
  // useLayoutEffect (no useEffect): React lo corre antes que los useEffect de las páginas hijas, que son los que
  // piden datos. Con useEffect, al recargar (F5) en el panel la primera petición salía sin token.
  useLayoutEffect(() => {
    configurarApi(
      () => sesion?.token ?? null,
      () => salir('Tu sesión terminó. Vuelve a iniciar sesión.'),
    )
  }, [sesion, salir])

  // Cierre automático cuando vence el token.
  useEffect(() => {
    if (!sesion) return
    const restante = new Date(sesion.expiraEn).getTime() - Date.now()
    const id = window.setTimeout(() => salir('Tu sesión venció. Vuelve a iniciar sesión.'), Math.max(restante, 0))
    return () => window.clearTimeout(id)
  }, [sesion, salir])

  const ingresar = useCallback(async (dni: string, clave: string) => {
    const s = await api<Sesion>('/api/auth/login', { method: 'POST', body: { dni, clave } })
    setAviso(null)
    if (s.debeCambiarClave) {
      setPendienteCambio(s)
    } else {
      sessionStorage.setItem(CLAVE, JSON.stringify(s))
      setSesion(s)
    }
    return s
  }, [])

  const valor = useMemo<ContextoAuth>(
    () => ({
      sesion,
      pendienteCambio,
      ingresar,
      salir,
      tiene: (permiso) => sesion?.permisos.includes(permiso) ?? false,
      aviso,
      limpiarAviso: () => setAviso(null),
    }),
    [sesion, pendienteCambio, ingresar, salir, aviso],
  )

  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): ContextoAuth {
  const c = useContext(Contexto)
  if (!c) throw new Error('useAuth debe usarse dentro de AuthProvider')
  return c
}
