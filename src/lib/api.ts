/**
 * Cliente de la API del backend.
 * - Agrega el token (JWT) a cada petición.
 * - Convierte las respuestas de error (ProblemDetail) en ApiError con un mensaje legible.
 * - Si el backend responde 401 con una sesión abierta, la cierra (token vencido o inválido).
 */

export class ApiError extends Error {
  readonly status: number
  readonly errores: Record<string, string>

  constructor(status: number, mensaje: string, errores: Record<string, string> = {}) {
    super(mensaje)
    this.status = status
    this.errores = errores
  }
}

let obtenerToken: () => string | null = () => null
let alNoAutorizado: () => void = () => {}

export function configurarApi(token: () => string | null, noAutorizado: () => void) {
  obtenerToken = token
  alNoAutorizado = noAutorizado
}

type Opciones = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'
  body?: unknown
  /** Token a usar en lugar del de la sesión (por ejemplo, el token temporal de cambio de clave). */
  token?: string
  /** Cabeceras extra (por ejemplo «X-Portal» en el portal del afiliado). */
  headers?: Record<string, string>
}

const MENSAJES: Record<number, string> = {
  400: 'Hay datos inválidos.',
  401: 'Tu sesión terminó. Vuelve a iniciar sesión.',
  403: 'No tienes permiso para esta acción.',
  404: 'No se encontró lo solicitado.',
  409: 'La acción no se puede realizar en el estado actual.',
  413: 'El archivo es demasiado grande (máximo 5 MB).',
  423: 'La cuenta está bloqueada temporalmente.',
}

async function peticion(ruta: string, opciones: Opciones = {}): Promise<Response> {
  const headers: Record<string, string> = { Accept: 'application/json, application/problem+json, */*', ...opciones.headers }
  const token = opciones.token ?? obtenerToken()
  if (token) headers.Authorization = `Bearer ${token}`

  let body: BodyInit | undefined
  if (opciones.body instanceof FormData) {
    body = opciones.body
  } else if (opciones.body !== undefined) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(opciones.body)
  }

  let respuesta: Response
  try {
    respuesta = await fetch(ruta, { method: opciones.method ?? 'GET', headers, body })
  } catch {
    throw new ApiError(0, 'No hay conexión con el servidor. Revisa que el backend esté encendido.')
  }

  if (!respuesta.ok) {
    let detalle = ''
    let errores: Record<string, string> = {}
    try {
      const datos = (await respuesta.json()) as { detail?: string; errores?: Record<string, string> }
      detalle = datos.detail ?? ''
      errores = datos.errores ?? {}
    } catch {
      // respuesta sin cuerpo JSON
    }
    // Solo cierra la sesión si la petición usó el token de la sesión (no en la página pública).
    if (respuesta.status === 401 && opciones.token === undefined && obtenerToken()) {
      alNoAutorizado()
    }
    throw new ApiError(respuesta.status, detalle || MENSAJES[respuesta.status] || `Error ${respuesta.status}`, errores)
  }
  return respuesta
}

export async function api<T>(ruta: string, opciones: Opciones = {}): Promise<T> {
  const respuesta = await peticion(ruta, opciones)
  if (respuesta.status === 204) return undefined as T
  const texto = await respuesta.text()
  return (texto ? JSON.parse(texto) : undefined) as T
}

/** Trae una imagen protegida (con la sesión) y devuelve una URL local para mostrarla. Liberar con URL.revokeObjectURL. */
export async function urlDeImagen(ruta: string): Promise<string> {
  const respuesta = await peticion(ruta)
  return URL.createObjectURL(await respuesta.blob())
}

/** Trae un archivo protegido (PDF o imagen) para verlo en pantalla: URL local y tipo. Liberar con URL.revokeObjectURL. */
export async function verArchivo(ruta: string): Promise<{ url: string; tipo: string }> {
  const respuesta = await peticion(ruta)
  const blob = await respuesta.blob()
  return { url: URL.createObjectURL(blob), tipo: blob.type }
}

/** Descarga un archivo protegido (Excel, comprobante) y lo guarda con su nombre. */
export async function descargar(ruta: string, nombrePorDefecto: string): Promise<void> {
  const respuesta = await peticion(ruta)
  const disposicion = respuesta.headers.get('Content-Disposition') ?? ''
  const coincidencia = /filename="?([^";]+)"?/i.exec(disposicion)
  const nombre = coincidencia ? decodeURIComponent(coincidencia[1]) : nombrePorDefecto
  const url = URL.createObjectURL(await respuesta.blob())
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = nombre
  document.body.appendChild(enlace)
  enlace.click()
  enlace.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function mensajeDeError(e: unknown): string {
  if (e instanceof ApiError) {
    const campos = Object.values(e.errores)
    return campos.length ? `${e.message} ${campos.join(' ')}` : e.message
  }
  return e instanceof Error ? e.message : 'Ocurrió un error inesperado.'
}
