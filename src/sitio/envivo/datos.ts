/*
 * Transmisiones en vivo (se programan en el panel: Web: Transmisiones).
 * El video está en YouTube; la web muestra la cinta de aviso arriba y la sección «En vivo» bajo la portada.
 * El estado se recalcula aquí con la hora del servidor, para que «Programada» pase a «EN VIVO» sin recargar.
 */
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { api } from '../../lib/api'

export type EstadoTransmision = 'PROGRAMADA' | 'EN_VIVO' | 'TERMINADA'

export type Transmision = {
  id: number; titulo: string; descripcion: string | null; videoYoutube: string
  inicio: string; finEn: string | null; estado: EstadoTransmision
}

/** Lo que responde GET /api/publico/transmisiones. */
export type TransmisionesPublicas = { ahora: string; actual: Transmision | null; proximas: Transmision[]; anteriores: Transmision[] }

/** Igual que el servidor: sin «Terminar», se da por terminada 8 horas después del inicio. */
const DURACION_MAXIMA = 8 * 3600_000
/** La cinta anuncia una transmisión programada desde 7 días antes. */
const ANUNCIO_CINTA = 7 * 24 * 3600_000
/** Sin nada programado, la sección muestra las grabaciones si la última terminó hace menos de 15 días. */
const MOSTRAR_GRABACIONES = 15 * 24 * 3600_000

export const transmisionesPublicas = () => api<TransmisionesPublicas>('/api/publico/transmisiones', { token: '' })

export function estadoEn(t: Transmision, ahora: number): EstadoTransmision {
  const inicio = Date.parse(t.inicio)
  if (t.finEn || ahora >= inicio + DURACION_MAXIMA) return 'TERMINADA'
  return ahora < inicio ? 'PROGRAMADA' : 'EN_VIVO'
}

const finalDe = (t: Transmision) => (t.finEn ? Date.parse(t.finEn) : Date.parse(t.inicio) + DURACION_MAXIMA)

/** Qué mostrar con estos datos a esta hora. */
export function resolver(datos: TransmisionesPublicas | undefined, ahora: number) {
  if (!datos) return { actual: null, cinta: false, seccion: null as null | 'actual' | 'grabaciones', anteriores: [] as Transmision[], proximas: [] as Transmision[] }
  const a = datos.actual ? { ...datos.actual, estado: estadoEn(datos.actual, ahora) } : null
  const actual = a && a.estado !== 'TERMINADA' ? a : null
  // Si la actual terminó entre dos consultas, pasa a encabezar las grabaciones
  const anteriores = a && !actual ? [a, ...datos.anteriores.filter((t) => t.id !== a.id)] : datos.anteriores
  const cinta = !!actual && (actual.estado === 'EN_VIVO' || Date.parse(actual.inicio) - ahora < ANUNCIO_CINTA)
  const seccion = actual ? 'actual' : anteriores.length && ahora - finalDe(anteriores[0]) < MOSTRAR_GRABACIONES ? 'grabaciones' : null
  return { actual, cinta, seccion, anteriores, proximas: datos.proximas }
}

/** Datos de la portada: se vuelven a pedir cada minuto (por si empieza o termina una transmisión). */
export function useTransmisiones(activo = true) {
  return useQuery({ queryKey: ['publico-transmisiones'], queryFn: transmisionesPublicas, refetchInterval: 60_000, staleTime: 30_000, enabled: activo })
}

/**
 * Hora actual según el servidor (corrige el reloj del celular), actualizada cada `cadaMs`.
 * `referencia`: la hora que dio el servidor y cuándo llegó la respuesta.
 */
export function useReloj(cadaMs: number, referencia?: { ahora: string; recibido: number }) {
  const desfase = referencia ? Date.parse(referencia.ahora) - referencia.recibido : 0
  const [ahora, setAhora] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setAhora(Date.now()), cadaMs)
    return () => window.clearInterval(id)
  }, [cadaMs])
  return ahora + desfase
}

/** «sábado 20 de diciembre · 10:00 a. m.» (hora de Lima). */
export function fechaTransmision(iso: string): string {
  const d = new Date(iso)
  const dia = d.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Lima' })
  const hora = d.toLocaleTimeString('es-PE', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Lima' })
  return `${dia} · ${hora}`
}

/** Días, horas, minutos y segundos que faltan. */
export function faltan(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000))
  return { dias: Math.floor(s / 86400), horas: Math.floor((s % 86400) / 3600), minutos: Math.floor((s % 3600) / 60), segundos: s % 60 }
}

export const urlYoutube = (id: string) => `https://www.youtube.com/watch?v=${id}`
export const miniatura = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`
export function urlEmbed(id: string, autoplay: boolean) {
  return `https://www.youtube-nocookie.com/embed/${id}?${autoplay ? 'autoplay=1&' : ''}mute=${autoplay ? 1 : 0}&rel=0&playsinline=1&modestbranding=1`
}

/** Enlace para compartir por WhatsApp (lleva a la sección de la portada). */
export function urlWhatsApp(t: Transmision, vivo: boolean) {
  const sitio = typeof window !== 'undefined' ? `${window.location.origin}/#envivo` : '/#envivo'
  const texto = vivo
    ? `🔴 EN VIVO: ${t.titulo} — SIGTRASALUD Lima Norte. Míralo aquí: ${sitio}`
    : `📅 ${t.titulo} — ${fechaTransmision(t.inicio)}. Transmisión de SIGTRASALUD Lima Norte: ${sitio}`
  return `https://wa.me/?text=${encodeURIComponent(texto)}`
}
