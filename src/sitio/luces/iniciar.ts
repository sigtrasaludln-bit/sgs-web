/*
 * Arranque de «Holiday Lights» de Liam Egan — https://codepen.io/shubniggurath/pen/RNVdjMq
 * (pen público de CodePen, licencia MIT). Mismos valores y la misma animación; cambios para la portada:
 * - el lienzo ocupa su contenedor (no toda la ventana) y el puntero se mide respecto a él;
 * - sin el panel de controles (Tweakpane);
 * - se puede pausar (por ejemplo, de día o cuando la portada no se ve) y destruir.
 */
import { Mesh, Program, Renderer, Triangle, Uniform, Vec2, type UniformKind } from 'wtc-gl'
import { CONFIG } from './config'
import { createLayer } from './capa'
import { backgroundFragment, backgroundVertex, bokehFragment, bokehVertex, sparkleFragment, sparkleVertex } from './shaders'

type Vec = [number, number]

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

const uniform = (name: string, value: number | number[], kind: UniformKind = 'float') => new Uniform({ name, value, kind })

/** ¿El navegador puede dibujar el efecto? Necesita WebGL 2. */
export function hayWebGL2() {
  try { return !!document.createElement('canvas').getContext('webgl2') } catch { return false }
}

export function iniciarLuces(contenedor: HTMLElement) {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
  const params = {
    speed: reducedMotion ? 0.25 : CONFIG.speed,
    parallax: reducedMotion ? 0 : CONFIG.parallax,
    pointer: reducedMotion ? 0 : CONFIG.pointer.strength,
  }

  const renderer = new Renderer({
    dpr: Math.min(devicePixelRatio, CONFIG.dpr),
    clearColour: [...hexToRgb(CONFIG.palette.top), 1] as [number, number, number, number],
  })
  const { gl } = renderer
  const lienzo = gl.canvas as HTMLCanvasElement
  lienzo.style.cssText = 'display:block;width:100%;height:100%'
  contenedor.appendChild(lienzo)

  // Compartidos por todos los programas.
  const shared: Record<string, Uniform> = {
    u_time: uniform('time', 0),
    u_delta: uniform('delta', 0),
    u_aspect: uniform('aspect', 1),
    u_resolution: uniform('resolution', [1, 1], 'float_vec2'),
    u_dpr: uniform('dpr', renderer.dpr),
    u_parallax: uniform('parallax', [0, 0], 'float_vec2'),
    u_parallaxAmount: uniform('parallaxAmount', params.parallax),
    u_pointer: uniform('pointer', [0.5, 0.5], 'float_vec2'),
    u_pointerVelocity: uniform('pointerVelocity', [0, 0], 'float_vec2'),
    u_pointerStrength: uniform('pointerStrength', 0),
    u_pointerRadius: uniform('pointerRadius', CONFIG.pointer.radius),
    u_pointerForce: uniform('pointerForce', [CONFIG.pointer.push, CONFIG.pointer.swirl, CONFIG.pointer.drag], 'float_vec3'),
    ...Object.fromEntries(Object.entries(CONFIG.palette).map(([key, hex]) => [`u_${key}`, uniform(key, hexToRgb(hex), 'float_vec3')])),
  }

  const simUniforms = (cfg: typeof CONFIG.bokeh | typeof CONFIG.sparkles) => ({
    ...shared,
    u_lifespan: uniform('lifespan', cfg.lifespan, 'float_vec2'),
    u_rise: uniform('rise', cfg.rise),
    u_wander: uniform('wander', cfg.wander),
    u_spawnBias: uniform('spawnBias', cfg.spawnBias),
    u_pointerResponse: uniform('pointerResponse', cfg.pointerResponse),
  })

  const b = CONFIG.bokeh
  const bokehSim = simUniforms(b)
  const bokehUniforms = {
    ...shared,
    u_size: uniform('size', b.size.map((v) => v * b.scale), 'float_vec2'),
    u_soft: uniform('soft', b.soft.map((v) => Math.min(v * b.softness, 1)), 'float_vec2'),
    u_focus: uniform('focus', b.focus),
    u_brightness: uniform('brightness', b.brightness),
    u_texture: uniform('texture', b.texture),
    u_coolChance: uniform('coolChance', b.coolChance),
  }

  const s = CONFIG.sparkles
  const sparkleSim = simUniforms(s)
  const sparkleUniforms = {
    ...shared,
    u_size: uniform('size', [...s.size], 'float_vec2'),
    u_brightness: uniform('brightness', s.brightness),
    u_twinkle: uniform('twinkle', s.twinkle),
    u_glintChance: uniform('glintChance', s.glintChance),
  }

  const fondoPrograma = new Program(gl, { vertex: backgroundVertex, fragment: backgroundFragment, uniforms: shared, depthTest: false, depthWrite: false })
  const fondo = new Mesh(gl, { geometry: new Triangle(gl), program: fondoPrograma })

  // Las esferas solo se crean si hay alguna (CONFIG.bokeh.count > 0)
  const bokeh = b.count > 0 ? createLayer(gl, { count: b.count, spawn: b, simUniforms: bokehSim, uniforms: bokehUniforms, vertex: bokehVertex, fragment: bokehFragment }) : null
  const sparkles = createLayer(gl, { count: s.count, spawn: s, simUniforms: sparkleSim, uniforms: sparkleUniforms, vertex: sparkleVertex, fragment: sparkleFragment })

  // La profundidad de foco ronda `focus`: dos senos lentos, para que no se repita.
  const focusAt = (t: number) => {
    const w = b.focusDriftSpeed * t
    const drift = 0.65 * Math.sin(w) + 0.35 * Math.sin(w * 1.7 + 2.1)
    return Math.min(1, Math.max(0, b.focus + drift * b.focusDrift))
  }

  const resize = () => {
    const w = Math.max(1, contenedor.clientWidth), h = Math.max(1, contenedor.clientHeight)
    renderer.dimensions = new Vec2(w, h)
    shared.u_resolution.value = [w * renderer.dpr, h * renderer.dpr]
    shared.u_aspect.value = w / h
  }
  const ro = new ResizeObserver(resize)
  ro.observe(contenedor)
  resize()

  // El puntero, suavizado, separa las capas; su posición y su velocidad agitan las partículas mientras se mueve.
  const pointer: Vec = [0, 0]
  const eased: Vec = [0, 0]
  const stir = { at: [0.5, 0.5] as Vec, last: [0.5, 0.5] as Vec, velocity: [0, 0] as Vec, activity: 0, movedAt: -Infinity }
  const alMover = (e: PointerEvent) => {
    const r = contenedor.getBoundingClientRect()
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height
    if (x < 0 || x > 1 || y < 0 || y > 1) { pointer[0] = pointer[1] = 0; stir.movedAt = -Infinity; return } // fuera de la portada
    pointer[0] = x * 2 - 1
    pointer[1] = 1 - y * 2
    stir.at = [x, 1 - y]
    // Primer movimiento al entrar: el salto no cuenta como velocidad.
    if (performance.now() - stir.movedAt > 500) stir.last = [...stir.at]
    stir.movedAt = performance.now()
  }
  const alSalir = () => { pointer[0] = pointer[1] = 0; stir.movedAt = -Infinity }
  addEventListener('pointermove', alMover)
  document.documentElement.addEventListener('pointerleave', alSalir)

  // Suaviza la velocidad del puntero y su actividad: despierta rápido al moverse y se calma despacio.
  const updateStir = (now: number, dt: number) => {
    const { maxSpeed } = CONFIG.pointer
    const frame = Math.max(dt, 1 / 240)
    let vx = (stir.at[0] - stir.last[0]) / frame
    let vy = (stir.at[1] - stir.last[1]) / frame
    const speed = Math.hypot(vx, vy)
    if (speed > maxSpeed) [vx, vy] = [(vx / speed) * maxSpeed, (vy / speed) * maxSpeed]
    stir.last = [...stir.at]

    const k = 1 - Math.exp(-dt * 8)
    stir.velocity[0] += (vx - stir.velocity[0]) * k
    stir.velocity[1] += (vy - stir.velocity[1]) * k

    const moving = now - stir.movedAt < 120
    stir.activity += ((moving ? 1 : 0) - stir.activity) * (1 - Math.exp(-dt * (moving ? 5 : 0.9)))

    shared.u_pointer.value = [...stir.at]
    shared.u_pointerVelocity.value = [...stir.velocity]
    shared.u_pointerStrength.value = stir.activity * params.pointer
  }

  let time = 0
  let last = performance.now()
  let raf = 0
  let activo = false

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    // Limitado para que una pestaña en segundo plano no dé un salto.
    const dt = Math.min((now - last) / 1000, 0.05)
    last = now

    const step = dt * params.speed
    time += step
    shared.u_time.value = time
    shared.u_delta.value = step

    const ease = 1 - Math.exp(-dt * 2.5)
    eased[0] += (pointer[0] - eased[0]) * ease
    eased[1] += (pointer[1] - eased[1]) * ease
    shared.u_parallax.value = [...eased]
    updateStir(now, dt)
    bokehUniforms.u_focus.value = focusAt(time)

    if (step > 0) {
      bokeh?.simulation.step()
      sparkles.simulation.step()
    }

    renderer.render({ scene: fondo })
    if (bokeh) renderer.render({ scene: bokeh.mesh, clear: false })
    renderer.render({ scene: sparkles.mesh, clear: false })
  }

  return {
    /** Anima (true) o congela (false) las luces; congeladas no gastan nada. */
    activar(si: boolean) {
      if (si === activo) return
      activo = si
      if (si) { last = performance.now(); raf = requestAnimationFrame(frame) } else cancelAnimationFrame(raf)
    },
    destruir() {
      cancelAnimationFrame(raf)
      ro.disconnect()
      removeEventListener('pointermove', alMover)
      document.documentElement.removeEventListener('pointerleave', alSalir)
      bokeh?.remove()
      sparkles.remove()
      fondo.geometry.remove()
      fondoPrograma.remove()
      renderer.dispose()
      lienzo.remove()
    },
  }
}
