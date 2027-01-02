/* Datos del cuadro de herramientas del panel y preferencias de cada navegador (fijadas y uso). */
import { useCallback, useState } from 'react'

export type Herramienta = {
  a: string; texto: string; desc: string; grupo: string; icono: keyof typeof ICONOS
  color: string; fondo: string; palabras: string
  /** uno o varios (basta con tener alguno) */
  permiso?: string | string[]
}

export const GRUPOS = ['Afiliados y aportes', 'Finanzas y documentos', 'Sitio web', 'Configuración'] as const

export const HERRAMIENTAS: Herramienta[] = [
  { a: '/panel/afiliados', texto: 'Afiliados', desc: 'Padrón, fichas y altas', grupo: GRUPOS[0], icono: 'afiliados', color: '#0B4DA2', fondo: '#E3EEFB', palabras: 'padron socios fichas nomina dni altas bajas importar', permiso: 'AFILIADOS_FICHA:VER' },
  { a: '/panel/fichas', texto: 'Fichas de afiliación', desc: 'Recibidas por la web', grupo: GRUPOS[0], icono: 'fichas', color: '#9A3412', fondo: '#FDECE0', palabras: 'fichas afiliacion nuevos inscripcion solicitudes web escaneo firma huella altas', permiso: 'FICHAS:VER' },
  { a: '/panel/aportes', texto: 'Aportes', desc: 'Descuentos por planilla', grupo: GRUPOS[0], icono: 'aportes', color: '#0E7C66', fondo: '#E0F4EF', palabras: 'cuotas pagos planilla descuentos plata dinero', permiso: 'APORTES:VER' },
  { a: '/panel/presente', texto: 'Presente Navideño', desc: 'Entregas y regularización', grupo: GRUPOS[0], icono: 'presente', color: '#B7791F', fondo: '#FCF1DC', palabras: 'regalo navidad canasta entrega', permiso: 'APORTES:VER' },
  { a: '/panel/tesoreria', texto: 'Tesorería', desc: 'Ingresos, gastos y saldos', grupo: GRUPOS[1], icono: 'tesoreria', color: '#5B3FB8', fondo: '#ECE7FA', palabras: 'caja dinero plata gastos ingresos saldo banco movilidad alimentacion pasajes', permiso: ['TESORERIA:VER', 'GASTOS:EDITAR'] },
  { a: '/panel/documentos', texto: 'Documentos', desc: 'Actas, oficios y archivos', grupo: GRUPOS[1], icono: 'documentos', color: '#0369A1', fondo: '#E0F2FE', palabras: 'actas oficios archivos pdf resoluciones', permiso: 'DOCUMENTOS:VER' },
  { a: '/panel/comunicados', texto: 'Comunicados', desc: 'Noticias de la portada', grupo: GRUPOS[2], icono: 'comunicados', color: '#C2410C', fondo: '#FDEBDF', palabras: 'noticias anuncios avisos portada web', permiso: 'COMUNICADOS:VER' },
  { a: '/panel/web-beneficios', texto: 'Beneficios', desc: 'Tarjetas de convenios', grupo: GRUPOS[2], icono: 'beneficios', color: '#BE185D', fondo: '#FCE7F3', palabras: 'convenios descuentos beneficios web', permiso: 'COMUNICADOS:VER' },
  { a: '/panel/web-transmisiones', texto: 'En vivo', desc: 'Transmisiones en YouTube', grupo: GRUPOS[2], icono: 'envivo', color: '#C62828', fondo: '#FDE7E7', palabras: 'live transmision youtube video vivo web', permiso: 'COMUNICADOS:VER' },
  { a: '/panel/web-agenda', texto: 'Agenda', desc: 'Eventos del sindicato', grupo: GRUPOS[2], icono: 'agenda', color: '#6D28D9', fondo: '#EDE9FE', palabras: 'agenda eventos calendario asamblea reunion capacitacion almuerzo cumpleanos actividades web', permiso: 'COMUNICADOS:VER' },
  { a: '/panel/web-junta', texto: 'Junta Directiva', desc: 'Constancia ROSSP y cargos', grupo: GRUPOS[2], icono: 'junta', color: '#0B2A6B', fondo: '#E3E8F3', palabras: 'junta directiva rossp constancia cargos secretarias personal web', permiso: 'COMUNICADOS:VER' },
  { a: '/panel/web-documentos', texto: 'Doc. institucionales', desc: 'Tarjetas de Transparencia', grupo: GRUPOS[2], icono: 'documentos', color: '#0E7490', fondo: '#CFFAFE', palabras: 'documentos institucionales transparencia ruc rossp resolucion constitucion portada web tarjetas', permiso: 'COMUNICADOS:VER' },
  { a: '/panel/mi-ficha', texto: 'Mi ficha web', desc: 'Mi foto y datos en Nosotros', grupo: GRUPOS[2], icono: 'ficha', color: '#0F766E', fondo: '#DDF4F1', palabras: 'mi ficha perfil foto profesion whatsapp celular nuestro equipo nosotros privacidad' },
  { a: '/panel/catalogos', texto: 'Catálogos', desc: 'Establecimientos y cargos', grupo: GRUPOS[3], icono: 'catalogos', color: '#4D7C0F', fondo: '#ECFCCB', palabras: 'establecimientos eess cargos ocupaciones ris', permiso: 'CATALOGOS:VER' },
  { a: '/panel/usuarios', texto: 'Usuarios', desc: 'Cuentas y permisos', grupo: GRUPOS[3], icono: 'usuarios', color: '#475569', fondo: '#E2E8F0', palabras: 'cuentas permisos roles directiva claves contrasenas', permiso: 'USUARIOS:VER' },
]

/* Íconos (24 × 24). «ico-d» es la parte con relleno suave; «ico-anim» y sus piezas se animan al pasar el cursor
   (estilos en index.css, sección «Cuadro de herramientas»). */
export const ICONOS = {
  // grupo de personas: el padrón
  afiliados: <g className="ico-anim"><circle className="ico-d" cx="12" cy="7.5" r="3.3" /><path className="ico-d" d="M6.3 20a5.7 5.7 0 0 1 11.4 0z" /><g className="ico-lado"><circle cx="5" cy="9.5" r="2.2" /><path d="M1.5 18.5a3.8 3.8 0 0 1 3.6-3.4" /></g><g className="ico-lado"><circle cx="19" cy="9.5" r="2.2" /><path d="M22.5 18.5a3.8 3.8 0 0 0-3.6-3.4" /></g></g>,
  // monedas que bajan: descuento por planilla
  aportes: <g className="ico-anim"><ellipse className="ico-d" cx="9" cy="7" rx="6" ry="2.4" /><path d="M3 7v5c0 1.3 2.7 2.4 6 2.4s6-1.1 6-2.4V7" /><path d="M3 12v5c0 1.3 2.7 2.4 6 2.4s6-1.1 6-2.4v-5" /><path className="ico-flecha" d="M19.5 3.5v9m-3-3 3 3 3-3" /></g>,
  // caja de regalo con lazo
  presente: <g className="ico-anim"><rect className="ico-d" x="3" y="9" width="18" height="4" rx="1" /><path d="M5 13v7a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-7M12 9v12" /><path className="ico-lazo" d="M12 9C10.4 6.2 7.3 4.6 6.2 6.4 5.2 8.2 8 9 12 9zm0 0c1.6-2.8 4.7-4.4 5.8-2.6 1 1.8-1.8 2.6-5.8 2.6z" /></g>,
  // billetera: ingresos, gastos y saldo
  tesoreria: <g className="ico-anim"><path d="M4 7.5 15.5 4a1 1 0 0 1 1.3.9V7.5" /><rect className="ico-d" x="3" y="7.5" width="18" height="13" rx="2.2" /><path className="ico-moneda ico-d" d="M21.5 11.5h-4a2 2 0 0 0 0 4h4z" /><circle cx="17.6" cy="13.5" r=".4" fill="currentColor" /></g>,
  // hoja con esquina doblada y renglones
  documentos: <g className="ico-anim"><path className="ico-d" d="M14 2.5H6.5a2 2 0 0 0-2 2v15a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V8z" /><path d="M14 2.5V8h5.5" /><path className="ico-hoja" d="M8.5 12.5h7M8.5 16h5" /></g>,
  // megáfono con ondas
  comunicados: <g className="ico-anim"><path className="ico-d" d="M3 10v4a1 1 0 0 0 1 1h2.5l6.5 4.5v-15L6.5 9H4a1 1 0 0 0-1 1z" /><path d="m6.5 15 1.2 5h2.6l-.9-4" /><path className="ico-onda" d="M16.5 9.5a3.5 3.5 0 0 1 0 5" /><path className="ico-onda ico-onda2" d="M19 7a7 7 0 0 1 0 10" /></g>,
  // etiqueta de descuento: convenios
  beneficios: <g className="ico-anim ico-etiqueta"><path className="ico-d" d="M3 11.6V4a1 1 0 0 1 1-1h7.6a1 1 0 0 1 .7.3l8.4 8.4a1 1 0 0 1 0 1.4l-7.6 7.6a1 1 0 0 1-1.4 0L3.3 12.3a1 1 0 0 1-.3-.7z" /><circle cx="7.3" cy="7.3" r="1.3" /><path d="m9.5 15.5 5-5" /><circle cx="10.2" cy="11" r=".9" /><circle cx="14" cy="14.8" r=".9" /></g>,
  // cámara con punto «en vivo»
  // calendario con el día marcado: la agenda
  agenda: <g className="ico-anim"><rect className="ico-d" x="3" y="5" width="18" height="16" rx="2.5" /><path d="M3 10h18M8 3v4M16 3v4" /><rect x="13" y="13.5" width="4" height="4" rx="1" fill="currentColor" stroke="none" /></g>,
  envivo: <g className="ico-anim"><rect className="ico-d" x="2" y="6" width="14" height="12" rx="2.2" /><path d="m16 10.2 5.2-3a.5.5 0 0 1 .8.4v8.8a.5.5 0 0 1-.8.4l-5.2-3z" /><circle className="ico-vivo" cx="6.5" cy="10" r="1.7" stroke="none" /></g>,
  // organigrama: cargos de la Junta
  junta: <g className="ico-anim"><rect className="ico-d" x="9" y="2.5" width="6" height="5" rx="1.2" /><rect x="2.5" y="16.5" width="6" height="5" rx="1.2" /><rect x="15.5" y="16.5" width="6" height="5" rx="1.2" /><path className="ico-rama" d="M12 7.5V12M5.5 16.5V12h13v4.5" /></g>,
  // carnet con foto y datos: mi ficha en «Nuestro equipo»
  fichas: <g className="ico-anim"><path className="ico-d" d="M6 3h9l4 4v14H6z" /><path d="M15 3v4h4" /><path className="ico-hoja" d="M9 11h6M9 14.5h4" /><path d="m9 18 1.6 1.6L14 16.4" /></g>,
  ficha: <g className="ico-anim"><rect className="ico-d" x="2.5" y="5" width="19" height="14" rx="2.2" /><circle cx="8.5" cy="10.4" r="2.3" /><path d="M5.2 16.2a3.4 3.4 0 0 1 6.6 0" /><path className="ico-hoja" d="M14.5 10h4.5M14.5 13.5h3" /><path d="M10 5V3.5h4V5" /></g>,
  // establecimiento de salud
  catalogos: <g className="ico-anim"><path className="ico-d" d="M4.5 21V9a1 1 0 0 1 1-1H9V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v4h3.5a1 1 0 0 1 1 1v12z" /><path className="ico-cruz" d="M12 5v4m-2-2h4" /><path d="M2.5 21h19M10 21v-4h4v4M7.5 12h1m7 0h1m-9 3h1m7 0h1" /></g>,
  // persona con llave: cuentas y permisos
  usuarios: <g className="ico-anim"><circle className="ico-d" cx="9" cy="8" r="3.6" /><path d="M2.5 20.5a6.5 6.5 0 0 1 10.6-5" /><g className="ico-llave"><circle className="ico-d" cx="17" cy="14.5" r="2.6" /><path d="m18.9 16.4 3.1 3.1m-1.4-1.4-1.3 1.3" /></g></g>,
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

