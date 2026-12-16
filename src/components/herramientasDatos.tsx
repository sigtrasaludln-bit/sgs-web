/* Datos del cuadro de herramientas del panel y preferencias de cada navegador (fijadas y uso). */
import { useCallback, useState } from 'react'

export type Herramienta = {
  a: string; texto: string; desc: string; grupo: string; icono: keyof typeof ICONOS
  color: string; fondo: string; palabras: string; permiso?: string
}

export const GRUPOS = ['Afiliados y aportes', 'Finanzas y documentos', 'Sitio web', 'Configuración'] as const

export const HERRAMIENTAS: Herramienta[] = [
  { a: '/panel/afiliados', texto: 'Afiliados', desc: 'Padrón, fichas y altas', grupo: GRUPOS[0], icono: 'afiliados', color: '#0B4DA2', fondo: '#E3EEFB', palabras: 'padron socios fichas nomina dni altas bajas importar', permiso: 'AFILIADOS_FICHA:VER' },
  { a: '/panel/aportes', texto: 'Aportes', desc: 'Descuentos por planilla', grupo: GRUPOS[0], icono: 'aportes', color: '#0E7C66', fondo: '#E0F4EF', palabras: 'cuotas pagos planilla descuentos plata dinero', permiso: 'APORTES:VER' },
  { a: '/panel/presente', texto: 'Presente Navideño', desc: 'Entregas y regularización', grupo: GRUPOS[0], icono: 'presente', color: '#B7791F', fondo: '#FCF1DC', palabras: 'regalo navidad canasta entrega', permiso: 'APORTES:VER' },
  { a: '/panel/tesoreria', texto: 'Tesorería', desc: 'Ingresos, gastos y saldos', grupo: GRUPOS[1], icono: 'tesoreria', color: '#5B3FB8', fondo: '#ECE7FA', palabras: 'caja dinero plata gastos ingresos saldo banco', permiso: 'TESORERIA:VER' },
  { a: '/panel/documentos', texto: 'Documentos', desc: 'Actas, oficios y archivos', grupo: GRUPOS[1], icono: 'documentos', color: '#3D5A80', fondo: '#E6EDF5', palabras: 'actas oficios archivos pdf resoluciones', permiso: 'DOCUMENTOS:VER' },
  { a: '/panel/comunicados', texto: 'Comunicados', desc: 'Noticias de la portada', grupo: GRUPOS[2], icono: 'comunicados', color: '#C2410C', fondo: '#FDEBDF', palabras: 'noticias anuncios avisos portada web', permiso: 'COMUNICADOS:VER' },
  { a: '/panel/web-beneficios', texto: 'Beneficios', desc: 'Tarjetas de convenios', grupo: GRUPOS[2], icono: 'beneficios', color: '#B7791F', fondo: '#FCF1DC', palabras: 'convenios descuentos beneficios web', permiso: 'COMUNICADOS:VER' },
  { a: '/panel/web-transmisiones', texto: 'En vivo', desc: 'Transmisiones en YouTube', grupo: GRUPOS[2], icono: 'envivo', color: '#C62828', fondo: '#FDE7E7', palabras: 'live transmision youtube video vivo web', permiso: 'COMUNICADOS:VER' },
  { a: '/panel/web-junta', texto: 'Junta Directiva', desc: 'Constancia ROSSP y cargos', grupo: GRUPOS[2], icono: 'junta', color: '#0B2A6B', fondo: '#E3E8F3', palabras: 'junta directiva rossp constancia cargos secretarias personal web', permiso: 'COMUNICADOS:VER' },
  { a: '/panel/catalogos', texto: 'Catálogos', desc: 'Establecimientos y cargos', grupo: GRUPOS[3], icono: 'catalogos', color: '#3D5A80', fondo: '#E6EDF5', palabras: 'establecimientos eess cargos ocupaciones ris', permiso: 'CATALOGOS:EDITAR' },
  { a: '/panel/usuarios', texto: 'Usuarios', desc: 'Cuentas y permisos', grupo: GRUPOS[3], icono: 'usuarios', color: '#0B2A6B', fondo: '#E3E8F3', palabras: 'cuentas permisos roles directiva claves contrasenas', permiso: 'USUARIOS:VER' },
]

export const ICONOS = {
  afiliados: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></>,
  aportes: <><rect x="2" y="5" width="20" height="14" rx="2" /><path d="M2 10h20" /><path d="M6 15h4" /></>,
  presente: <><rect x="3" y="8" width="18" height="4" rx="1" /><path d="M12 8v13" /><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" /><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5" /></>,
  tesoreria: <><path d="M3 21h18" /><path d="M5 21V10" /><path d="M19 21V10" /><path d="M9 21V10" /><path d="M15 21V10" /><path d="M12 3 3 8h18z" /></>,
  documentos: <><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6" /><path d="M8 13h8" /><path d="M8 17h6" /></>,
  comunicados: <><path d="M3 11v2a1 1 0 0 0 1 1h3l5 4V6L7 10H4a1 1 0 0 0-1 1z" /><path d="M16 8a5 5 0 0 1 0 8" /><path d="M19 5a9 9 0 0 1 0 14" /></>,
  beneficios: <path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" />,
  envivo: <><circle cx="12" cy="12" r="2" /><path d="M16.2 7.8a6 6 0 0 1 0 8.4" /><path d="M7.8 16.2a6 6 0 0 1 0-8.4" /><path d="M19.1 4.9a10 10 0 0 1 0 14.2" /><path d="M4.9 19.1a10 10 0 0 1 0-14.2" /></>,
  junta: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></>,
  catalogos: <><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" /><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" /><path d="M9 7h7" /><path d="M9 11h5" /></>,
  usuarios: <><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><circle cx="12" cy="10" r="2.5" /><path d="M8.5 16a3.5 3.5 0 0 1 7 0" /></>,
}

export const MAX_FIJADAS = 3
export const sinTildes = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

type Preferencias = { fijadas: string[]; usos: Record<string, number> }

/** Fijadas y conteo de uso, guardados en este navegador (por cargo). */
export function usePreferencias(cargo: string | undefined) {
  const clave = `sgs.herramientas.${cargo ?? 'x'}`
  const leer = useCallback((): Preferencias => {
    try {
      const v = JSON.parse(localStorage.getItem(clave) ?? '')
      if (Array.isArray(v?.fijadas) && v.usos && typeof v.usos === 'object') return v
    } catch { /* sin preferencias guardadas */ }
    return { fijadas: [], usos: {} }
  }, [clave])
  const [prefs, setPrefs] = useState(leer)

  const guardar = useCallback((cambio: (p: Preferencias) => Preferencias) => {
    setPrefs((p) => {
      const n = cambio(p)
      try { localStorage.setItem(clave, JSON.stringify(n)) } catch { /* almacenamiento no disponible */ }
      return n
    })
  }, [clave])

  /** Fija o quita; devuelve false si ya hay el máximo. */
  const alternarFijada = useCallback((a: string) => {
    if (!prefs.fijadas.includes(a) && prefs.fijadas.length >= MAX_FIJADAS) return false
    guardar((p) => ({ ...p, fijadas: p.fijadas.includes(a) ? p.fijadas.filter((x) => x !== a) : [...p.fijadas, a] }))
    return true
  }, [prefs.fijadas, guardar])

  const usar = useCallback((a: string) => guardar((p) => ({ ...p, usos: { ...p.usos, [a]: (p.usos[a] ?? 0) + 1 } })), [guardar])

  return { ...prefs, alternarFijada, usar }
}

