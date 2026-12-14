/*
 * Mapa de señales: mapa de puntos con señales que viajan en arco entre ciudades.
 * Versión propia, hecha desde cero, inspirada en la idea del «Signal Map» de React Bits Pro
 * (no usa su código). Dibuja en un <canvas> 2D, sin dependencias.
 *
 * - Tierra en puntos sobre una rejilla hexagonal (proyección Miller).
 * - Señales que viajan en arco con una estela; dejan un trazo tenue que se desvanece.
 * - Al llegar, se encienden los puntos alrededor en una onda.
 * - Clic sobre una ciudad: envía señales a otras. Al pasar el mouse se ve su nombre.
 */
import type { Rejilla } from './rejillas'

export type PuntoMapa = { id: string; nombre: string; lat: number; lng: number; principal?: boolean }

export type OpcionesMapa = {
  rejilla: Rejilla
  puntos: PuntoMapa[]
  /** Señales por segundo mientras el mapa se ve. @default 1.2 */
  ritmo?: number
  /** Duración base de un viaje, en ms (los viajes largos tardan más). @default 1600 */
  viaje?: number
  /** Altura del arco, como parte del largo de la ruta. @default 0.3 */
  arco?: number
  /** Largo de la estela, como parte del recorrido. @default 0.32 */
  estela?: number
  /** Si la mayoría de señales salen o llegan a la ciudad principal. @default true */
  centrado?: boolean
  /** Nombres: al pasar el mouse, solo la ciudad principal, o ninguno (para usarlo de fondo). @default 'hover' */
  etiquetas?: 'hover' | 'principal' | 'ninguna'
  /**
   * 'contener': el mapa entero se ve; 'cubrir': llena el espacio, centrado en la ciudad principal;
   * 'auto': contener en pantallas anchas y cubrir en las angostas (celular). @default 'contener'
   */
  ajuste?: 'contener' | 'cubrir' | 'auto'
  /**
   * Lienzo aparte, debajo del principal, solo para los puntos de tierra. Sirve para mezclarlos con el fondo
   * (por ejemplo con `mix-blend-mode` en CSS) sin que se mezclen las señales.
   */
  lienzoPuntos?: HTMLCanvasElement
  /** Reacciona al mouse y a los clics. @default true */
  interactivo?: boolean
  colores?: { puntos?: string; acento?: string; cabeza?: string; llegada?: string; marcador?: string; borde?: string; texto?: string; fondoEtiqueta?: string }
}

type Senal = { a: PuntoMapa; b: PuntoMapa; inicio: number; dura: number }
type Onda = { x: number; y: number; inicio: number }

const R = Math.PI / 180
const millerY = (lat: number) => 1.25 * Math.log(Math.tan(Math.PI / 4 + 0.4 * lat * R))

export function crearMapaSenales(lienzo: HTMLCanvasElement, op: OpcionesMapa) {
  const { rejilla, puntos } = op
  const ritmo = op.ritmo ?? 1.2, viajeBase = op.viaje ?? 1600, arco = op.arco ?? 0.3, estela = op.estela ?? 0.32
  const centrado = op.centrado ?? true
  const etiquetas = op.etiquetas ?? 'hover', ajuste = op.ajuste ?? 'contener', interactivo = op.interactivo ?? true
  const col = { puntos: '#c9d6e8', acento: '#1d7ad6', cabeza: '#fff', llegada: '#e6a817', marcador: '#1d7ad6', borde: '#fff', texto: '#061e54', fondoEtiqueta: 'rgba(255,255,255,.92)', ...op.colores }
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
  const ctx = lienzo.getContext('2d')!
  const ctxP = op.lienzoPuntos?.getContext('2d') ?? ctx

  // Rejilla en coordenadas Miller
  const x0 = rejilla.lng0 * R, x1 = rejilla.lng1 * R, y1 = millerY(rejilla.lat1)
  const paso = (x1 - x0) / rejilla.cols, pasoFila = paso * Math.sqrt(3) / 2
  const tierra: [number, number][] = [] // en unidades de celda (col, fila)
  rejilla.filas.forEach((hex, r) => {
    for (let i = 0; i < hex.length; i++) {
      const n = parseInt(hex[i], 16)
      for (let b = 0; b < 4; b++) if (n & (8 >> b)) tierra.push([i * 4 + b + 0.5 + (r % 2 ? 0.5 : 0), r + 0.5])
    }
  })
  const aCelda = (p: PuntoMapa): [number, number] => [(p.lng * R - x0) / paso, (y1 - millerY(p.lat)) / pasoFila]

  const principal = puntos.find((p) => p.principal) ?? puntos[0]

  // Medidas en pantalla
  let W = 1, H = 1, dpr = 1, celda = 1, ox = 0, oy = 0
  const medir = () => {
    const r = lienzo.getBoundingClientRect()
    dpr = Math.min(devicePixelRatio || 1, 2)
    W = Math.max(1, r.width); H = Math.max(1, r.height)
    lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr)
    if (op.lienzoPuntos) { op.lienzoPuntos.width = lienzo.width; op.lienzoPuntos.height = lienzo.height }
    const anchoCeldas = rejilla.cols + 0.5, altoCeldas = rejilla.rows * (pasoFila / paso)
    if (ajuste === 'contener' || (ajuste === 'auto' && W / H >= 1.3)) {
      // La rejilla entra entera, centrada
      celda = Math.min(W / anchoCeldas, H / altoCeldas)
      ox = (W - anchoCeldas * celda) / 2; oy = (H - altoCeldas * celda) / 2
    } else {
      // Llena el espacio; si sobra mapa a los lados, se centra en la ciudad principal sin dejar huecos
      celda = Math.max(W / anchoCeldas, H / altoCeldas)
      const [pc, pf] = aCelda(principal)
      const lim = (v: number, min: number) => Math.min(0, Math.max(min, v))
      ox = lim(W / 2 - pc * celda, W - anchoCeldas * celda)
      oy = lim(H / 2 - pf * celda * (pasoFila / paso), H - altoCeldas * celda)
    }
  }
  const enPantalla = ([c, f]: [number, number]): [number, number] => [ox + c * celda, oy + f * celda * (pasoFila / paso)]

  const senales: Senal[] = []
  const trazos: { s: Senal; fin: number }[] = []
  const ondas: Onda[] = []
  let sobre: PuntoMapa | null = null

  const alAzar = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]
  const enviar = (a: PuntoMapa, b: PuntoMapa, ahora = performance.now()) => {
    if (a === b) return
    const [ax, ay] = enPantalla(aCelda(a)), [bx, by] = enPantalla(aCelda(b))
    const largo = Math.hypot(bx - ax, by - ay)
    senales.push({ a, b, inicio: ahora, dura: viajeBase * (0.65 + 0.7 * largo / Math.hypot(W, H)) })
  }
  const rafaga = (desde: PuntoMapa) => {
    const otros = puntos.filter((p) => p !== desde).sort(() => Math.random() - 0.5).slice(0, 4)
    otros.forEach((b, i) => enviar(desde, b, performance.now() + i * 140))
  }
  const senalAlAzar = () => {
    if (centrado && Math.random() < 0.7) {
      const otro = alAzar(puntos.filter((p) => p !== principal))
      if (Math.random() < 0.5) enviar(principal, otro)
      else enviar(otro, principal)
    } else {
      const a = alAzar(puntos), b = alAzar(puntos.filter((p) => p !== a))
      enviar(a, b)
    }
  }

  // Curva cuadrática que se arquea hacia arriba
  const curva = (s: Senal) => {
    const [ax, ay] = enPantalla(aCelda(s.a)), [bx, by] = enPantalla(aCelda(s.b))
    const largo = Math.hypot(bx - ax, by - ay)
    return { ax, ay, bx, by, cx: (ax + bx) / 2, cy: (ay + by) / 2 - largo * arco }
  }
  const en = (k: ReturnType<typeof curva>, t: number): [number, number] => {
    const u = 1 - t
    return [u * u * k.ax + 2 * u * t * k.cx + t * t * k.bx, u * u * k.ay + 2 * u * t * k.cy + t * t * k.by]
  }

  const dibujar = (ahora: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    ctx.clearRect(0, 0, W, H)
    if (ctxP !== ctx) { ctxP.setTransform(dpr, 0, 0, dpr, 0, 0); ctxP.clearRect(0, 0, W, H) }
    const radio = Math.max(0.6, celda * 0.3)

    // Tierra; los puntos cerca de una onda se encienden (los encendidos van en el lienzo principal)
    ctxP.fillStyle = col.puntos
    const encendidos: [number, number, number][] = []
    for (const p of tierra) {
      const [x, y] = enPantalla(p)
      let luz = 0
      for (const o of ondas) {
        const t = (ahora - o.inicio) / 900
        if (t < 0 || t > 1) continue
        const d = Math.hypot(x - o.x, y - o.y) / celda
        const frente = t * 6 // el anillo crece hasta ~6 celdas
        luz = Math.max(luz, Math.max(0, 1 - Math.abs(d - frente) / 1.4) * (1 - t))
      }
      if (luz > 0.02) encendidos.push([x, y, luz])
      else { ctxP.beginPath(); ctxP.arc(x, y, radio, 0, 7); ctxP.fill() }
    }
    ctx.fillStyle = col.llegada
    for (const [x, y, luz] of encendidos) {
      ctx.globalAlpha = 0.35 + 0.65 * luz
      ctx.beginPath(); ctx.arc(x, y, radio * (1 + 0.6 * luz), 0, 7); ctx.fill()
    }
    ctx.globalAlpha = 1

    // Trazos tenues que se desvanecen después de llegar
    ctx.lineWidth = 1
    for (let i = trazos.length - 1; i >= 0; i--) {
      const { s, fin } = trazos[i]
      const a = fin ? 1 - (ahora - fin) / 1000 : 1
      if (a <= 0) { trazos.splice(i, 1); continue }
      const k = curva(s)
      ctx.strokeStyle = col.acento; ctx.globalAlpha = 0.22 * a
      ctx.beginPath(); ctx.moveTo(k.ax, k.ay); ctx.quadraticCurveTo(k.cx, k.cy, k.bx, k.by); ctx.stroke()
    }
    ctx.globalAlpha = 1

    // Señales con su estela
    for (let i = senales.length - 1; i >= 0; i--) {
      const s = senales[i]
      const t = (ahora - s.inicio) / s.dura
      if (t < 0) continue
      if (!trazos.some((z) => z.s === s)) trazos.push({ s, fin: 0 })
      const k = curva(s)
      if (t >= 1) {
        senales.splice(i, 1)
        const z = trazos.find((z) => z.s === s); if (z) z.fin = ahora
        ondas.push({ x: k.bx, y: k.by, inicio: ahora })
        continue
      }
      const te = Math.max(0, t - estela), pasos = 14
      for (let j = 0; j < pasos; j++) {
        const ta = te + (t - te) * (j / pasos), tb = te + (t - te) * ((j + 1) / pasos)
        const [xa, ya] = en(k, ta), [xb, yb] = en(k, tb)
        ctx.strokeStyle = col.acento; ctx.globalAlpha = (j + 1) / pasos; ctx.lineWidth = 1 + 1.6 * (j / pasos)
        ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xb, yb); ctx.stroke()
      }
      const [hx, hy] = en(k, t)
      ctx.globalAlpha = 1
      ctx.shadowColor = col.acento; ctx.shadowBlur = 12
      ctx.fillStyle = col.cabeza; ctx.beginPath(); ctx.arc(hx, hy, 2.6, 0, 7); ctx.fill()
      ctx.shadowBlur = 0
    }
    for (let i = ondas.length - 1; i >= 0; i--) if (ahora - ondas[i].inicio > 900) ondas.splice(i, 1)

    // Marcadores y nombres
    ctx.textBaseline = 'middle'
    for (const p of puntos) {
      const [x, y] = enPantalla(aCelda(p))
      const r = p.principal ? 5 : 3.2
      ctx.fillStyle = p.principal ? col.llegada : col.marcador
      ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill()
      ctx.strokeStyle = col.borde; ctx.lineWidth = 1.5; ctx.stroke()
      if ((etiquetas === 'principal' && p.principal) || (etiquetas === 'hover' && (p.principal || p === sobre))) {
        ctx.font = `${p.principal ? 700 : 600} 13px Inter, system-ui, sans-serif`
        const w = ctx.measureText(p.nombre).width
        const lx = Math.min(Math.max(x + 9, 4), W - w - 14), ly = y - 14
        ctx.fillStyle = col.fondoEtiqueta; ctx.strokeStyle = p.principal ? col.llegada : col.acento; ctx.lineWidth = 1
        ctx.beginPath(); ctx.roundRect(lx - 6, ly - 11, w + 12, 22, 6); ctx.fill(); ctx.stroke()
        ctx.fillStyle = col.texto; ctx.fillText(p.nombre, lx, ly)
      }
    }
  }

  // Bucle: solo mientras se ve
  let raf = 0, activo = false, ultimo = performance.now(), acumulado = 0
  const cuadro = (ahora: number) => {
    raf = requestAnimationFrame(cuadro)
    const dt = Math.min(ahora - ultimo, 100); ultimo = ahora
    if (!quieto) {
      acumulado += dt * ritmo / 1000
      while (acumulado >= 1) { acumulado -= 1; senalAlAzar() }
    }
    dibujar(ahora)
  }
  const activar = (si: boolean) => {
    if (si === activo) return
    activo = si
    if (si) { ultimo = performance.now(); raf = requestAnimationFrame(cuadro) } else cancelAnimationFrame(raf)
  }

  // Interacción
  const cerca = (e: PointerEvent) => {
    const r = lienzo.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top
    let mejor: PuntoMapa | null = null, dmin = 14
    for (const p of puntos) { const [x, y] = enPantalla(aCelda(p)); const d = Math.hypot(x - mx, y - my); if (d < dmin) { dmin = d; mejor = p } }
    return mejor
  }
  const alMover = (e: PointerEvent) => { sobre = cerca(e); lienzo.style.cursor = sobre ? 'pointer' : 'default'; if (!activo) dibujar(performance.now()) }
  const alClic = (e: PointerEvent) => { const p = cerca(e); if (p) rafaga(p) }
  if (interactivo) {
    lienzo.addEventListener('pointermove', alMover)
    lienzo.addEventListener('pointerdown', alClic)
  }

  const ro = new ResizeObserver(() => { medir(); dibujar(performance.now()) })
  ro.observe(lienzo)
  // Solo se anima si está a la vista y si quien lo usa no lo pausó
  let visible = false, pausado = false
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; activar(visible && !pausado) })
  io.observe(lienzo)
  medir()
  dibujar(performance.now())

  return {
    /** Pausa (true) o reanuda (false) la animación, por ejemplo al pasar a modo noche. */
    pausar: (si: boolean) => { pausado = si; activar(visible && !pausado) },
    /** Una señal de una ciudad a otra (por id). */
    enviar: (de: string, a: string) => { const p = puntos.find((x) => x.id === de), q = puntos.find((x) => x.id === a); if (p && q) enviar(p, q) },
    /** Varias señales desde una ciudad (por id). */
    rafaga: (de: string) => { const p = puntos.find((x) => x.id === de); if (p) rafaga(p) },
    destruir: () => {
      cancelAnimationFrame(raf); ro.disconnect(); io.disconnect()
      lienzo.removeEventListener('pointermove', alMover); lienzo.removeEventListener('pointerdown', alClic)
    },
  }
}
