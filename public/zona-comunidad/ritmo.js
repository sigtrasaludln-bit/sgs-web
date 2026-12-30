/*
 * Ritmo sindical — juego musical tipo Guitar Hero.
 *
 * Módulos (en este orden):
 *   CONST      reglas del juego (ventanas de precisión, puntos, dificultades, instrumentos)
 *   Ajustes    configuración y récords guardados en el navegador
 *   Sonido     motor de audio (Web Audio): mezcla o pistas separadas; es el reloj del juego
 *   Catalogo   canciones y partituras (archivo canciones.json + canciones agregadas)
 *   AutoPartitura  genera notas a partir de un MP3 nuevo (análisis por bandas)
 *   Partida    estado y reglas: juicio PERFECT/GREAT/GOOD/MISS, acordes, notas largas, energía
 *   Pantalla   dibujo en canvas con perspectiva 3D
 *   Controles  teclado y pantalla táctil
 *   Menu       menús, pausa y resultados
 *
 * Formato de una partitura: { duracion, pulsos: [s...], instrumentos: { guitarra: { facil: [[t, carril, duracion, tipo], ...] } } }
 *   t en segundos desde el inicio de la canción · carril 0-4 (verde, rojo, amarillo, azul, naranja)
 *   duracion en segundos (0 = nota normal) · tipo 'n' normal, 'l' larga, 'a' acorde
 */
(() => {
  'use strict'

  // ================================================================== CONST
  const CARRILES = [
    { nombre: 'Verde', color: '#3DDC84', oscuro: '#0f6b3a', tecla: 'D', codigo: 'KeyD' },
    { nombre: 'Rojo', color: '#FF4D5E', oscuro: '#7d1420', tecla: 'F', codigo: 'KeyF' },
    { nombre: 'Amarillo', color: '#FFD23F', oscuro: '#7a5d00', tecla: '␣', codigo: 'Space' },
    { nombre: 'Azul', color: '#3FA9FF', oscuro: '#0b3f78', tecla: 'J', codigo: 'KeyJ' },
    { nombre: 'Naranja', color: '#FF9A2E', oscuro: '#7a3b00', tecla: 'K', codigo: 'KeyK' },
  ]
  const VENTANA = { PERFECT: 0.045, GREAT: 0.09, GOOD: 0.14 } // segundos a cada lado
  const PUNTOS = { PERFECT: 100, GREAT: 75, GOOD: 50 }
  const PESO = { PERFECT: 1, GREAT: 0.8, GOOD: 0.5, MISS: 0 }
  const PUNTOS_SOSTENIDA = 220 // por segundo mantenido, por multiplicador
  const DIFICULTADES = {
    facil: { nombre: 'Fácil', viaje: 2.1, texto: '3 colores · notas lentas y separadas' },
    normal: { nombre: 'Normal', viaje: 1.75, texto: '4 colores · algunos acordes' },
    dificil: { nombre: 'Difícil', viaje: 1.45, texto: '5 colores · acordes y secuencias rápidas' },
    experto: { nombre: 'Experto', viaje: 1.2, texto: '5 colores · todo, a máxima velocidad' },
  }
  const INSTRUMENTOS = {
    guitarra: { nombre: 'Guitarra principal', pista: 'otros', icono: 'M14 3l7 7-3 1-6 6a3 3 0 0 1-4 4l-4-4a3 3 0 0 1 4-4l6-6z' },
    ritmica: { nombre: 'Guitarra rítmica', pista: 'otros', icono: 'M6 3v13a3 3 0 1 0 2 3V7h9v9a3 3 0 1 0 2 3V3z' },
    bajo: { nombre: 'Bajo', pista: 'bajo', icono: 'M17 2l5 5-2 2-2-2-6 6 1 4-4 4-6-6 4-4 4 1 6-6-2-2z' },
    bateria: { nombre: 'Batería', pista: 'bateria', icono: 'M3 9c0-2 4-3 9-3s9 1 9 3v6c0 2-4 3-9 3s-9-1-9-3zM3 9c0 2 4 3 9 3s9-1 9-3M4 2l6 5M20 2l-6 5' },
    voz: { nombre: 'Voz', pista: 'voz', icono: 'M12 2a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v4M8 22h8' },
  }
  const MULT_COLOR = ['#9fb3d9', '#FFD23F', '#3DDC84', '#C38BFF']
  const LEAD = 2.6 // segundos de cuenta regresiva antes de la música
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
  const $ = (id) => document.getElementById(id)
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
  const fmt = (n) => Math.round(n).toLocaleString('es-PE')

  // ================================================================== Ajustes y récords
  const Ajustes = (() => {
    const BASE = { desfase: 0, velocidad: 1, musica: 0.9, efectos: 0.6, apagar: true, practica: false, letras: true, efectosVisuales: !quieto, cancion: 'himno', instrumento: 'guitarra', dificultad: 'normal' }
    let a = { ...BASE }
    try { a = { ...BASE, ...JSON.parse(localStorage.getItem('sgs-ritmo-ajustes') || '{}') } } catch { /* sin almacenamiento */ }
    let records = {}
    try { records = JSON.parse(localStorage.getItem('sgs-ritmo-records') || '{}') } catch { records = {} }
    const guardar = () => { try { localStorage.setItem('sgs-ritmo-ajustes', JSON.stringify(a)) } catch { /* nada */ } }
    return {
      get: (k) => a[k],
      set(k, v) { a[k] = v; guardar() },
      record: (c, i, d) => records[`${c}|${i}|${d}`],
      todos: () => records,
      guardarRecord(c, i, d, r) {
        const k = `${c}|${i}|${d}`, prev = records[k]
        if (prev && prev.puntos >= r.puntos) return false
        records[k] = r
        try { localStorage.setItem('sgs-ritmo-records', JSON.stringify(records)) } catch { /* nada */ }
        return true
      },
    }
  })()

  // ================================================================== Sonido (reloj del juego)
  const Sonido = (() => {
    let ctx = null, maestro = null, sfx = null, analizador = null, datos = null
    const cache = new Map()
    function contexto() {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })
        maestro = ctx.createGain(); analizador = ctx.createAnalyser(); analizador.fftSize = 256; datos = new Uint8Array(analizador.frequencyBinCount)
        maestro.connect(analizador).connect(ctx.destination)
        sfx = ctx.createGain(); sfx.connect(ctx.destination)
      }
      if (ctx.state === 'suspended' && !Sonido.pausado) ctx.resume()
      maestro.gain.value = Ajustes.get('musica'); sfx.gain.value = Ajustes.get('efectos')
      return ctx
    }
    async function bajar(url, alAvanzar) {
      if (cache.has(url)) return cache.get(url)
      const p = (async () => {
        const r = await fetch(url)
        if (!r.ok) throw new Error('No se pudo cargar ' + url)
        const total = +r.headers.get('content-length') || 0
        let bytes
        if (r.body && total && alAvanzar) {
          const lector = r.body.getReader(), partes = []; let n = 0
          for (;;) { const { done, value } = await lector.read(); if (done) break; partes.push(value); n += value.length; alAvanzar(n / total) }
          bytes = new Uint8Array(n); let o = 0; for (const x of partes) { bytes.set(x, o); o += x.length }
          bytes = bytes.buffer
        } else bytes = await r.arrayBuffer()
        return decodificar(bytes)
      })()
      cache.set(url, p)
      p.catch(() => cache.delete(url))
      return p
    }
    const decodificar = (bytes) => new Promise((ok, mal) => contexto().decodeAudioData(bytes, ok, mal))
    // Reproducción: varias pistas que arrancan juntas en el mismo instante del reloj de audio
    let fuentes = [], ganancias = {}, inicio = 0
    function tocar(buffers, cuando) {
      parar()
      const c = contexto()
      inicio = c.currentTime + cuando
      ganancias = {}
      for (const [nombre, b] of Object.entries(buffers)) {
        const s = c.createBufferSource(), g = c.createGain()
        s.buffer = b; s.connect(g).connect(maestro); s.start(inicio)
        fuentes.push(s); ganancias[nombre] = g
      }
      return inicio
    }
    function parar() { for (const s of fuentes) { try { s.stop() } catch { /* ya */ } } fuentes = [] }
    // Instrumento apagado al fallar (como Guitar Hero) y vuelta al acertar
    function instrumento(nombre, encendido) {
      const g = ganancias[nombre]
      if (!g) return
      const t = ctx.currentTime
      g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(encendido ? 1 : 0.08, t, encendido ? 0.02 : 0.03)
    }
    // Efecto de fallo: un golpe de cuerda apagado
    function fallo() {
      if (!ctx) return
      const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter()
      o.type = 'sawtooth'; o.frequency.setValueAtTime(110 + Math.random() * 30, t); o.frequency.exponentialRampToValueAtTime(55, t + 0.18)
      f.type = 'lowpass'; f.frequency.value = 900
      g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22)
      o.connect(f).connect(g).connect(sfx); o.start(t); o.stop(t + 0.25)
    }
    function clic(cuando, agudo) {
      const c = contexto(), o = c.createOscillator(), g = c.createGain()
      o.frequency.value = agudo ? 1760 : 1320
      g.gain.setValueAtTime(0.0001, cuando); g.gain.exponentialRampToValueAtTime(0.5, cuando + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, cuando + 0.06)
      o.connect(g).connect(sfx); o.start(cuando); o.stop(cuando + 0.08)
    }
    function nivelGraves() { if (!analizador) return 0; analizador.getByteFrequencyData(datos); let s = 0; for (let k = 1; k < 8; k++) s += datos[k]; return s / (7 * 255) }
    return {
      pausado: false, contexto, bajar, decodificar, tocar, parar, instrumento, fallo, clic, nivelGraves,
      // Tiempo de la canción que se está oyendo ahora (descuenta la latencia de salida y el desfase del jugador)
      ahora() { const c = ctx; return c.currentTime - inicio - (c.outputLatency || c.baseLatency || 0) - Ajustes.get('desfase') / 1000 },
      // Convierte la marca de tiempo de un evento de teclado/toque al tiempo de la canción
      tiempoDeEvento(e) { const ret = Math.max(0, (performance.now() - e.timeStamp) / 1000); return this.ahora() - (ret < 0.2 ? ret : 0) },
      pausar() { this.pausado = true; return ctx?.suspend() },
      reanudar() { this.pausado = false; return ctx?.resume() },
      volumen() { if (maestro) maestro.gain.value = Ajustes.get('musica'); if (sfx) sfx.gain.value = Ajustes.get('efectos') },
      ctx: () => ctx,
    }
  })()

  // ================================================================== Catálogo de canciones
  const Catalogo = (() => {
    let canciones = []
    const partituras = new Map()
    return {
      async cargar() {
        const r = await fetch('canciones.json')
        canciones = await r.json()
        return canciones
      },
      lista: () => canciones,
      busca: (id) => canciones.find((c) => c.id === id) || canciones[0],
      agregar(c) { canciones = canciones.filter((x) => x.id !== c.id).concat(c); if (c.datos) partituras.set(c.id, c.datos) },
      async partitura(c) {
        if (partituras.has(c.id)) return partituras.get(c.id)
        const p = await (await fetch(c.partitura)).json()
        partituras.set(c.id, p)
        return p
      },
      // Notas de un instrumento y dificultad, convertidas a objetos de juego
      notas(p, inst, dif) {
        const lista = p.instrumentos[inst]?.[dif] || []
        const notas = lista.map(([t, c, d, tipo], i) => ({ i, t, c, d: d || 0, tipo, estado: 0, sostenida: false, soltada: false, completa: false }))
        // Marca los acordes (notas a la misma hora) para dibujar el puente entre ellas
        for (let i = 1; i < notas.length; i++) if (Math.abs(notas[i].t - notas[i - 1].t) < 0.005) { notas[i].acorde = notas[i - 1].acorde ?? notas[i - 1].i; notas[i - 1].acorde ??= notas[i - 1].i }
        return notas
      },
    }
  })()

  // ================================================================== Partitura automática para canciones agregadas
  const AutoPartitura = (() => {
    const BANDAS = [[40, 160], [160, 500], [500, 1500], [1500, 4000], [4000, 11000]]
    const META = { facil: [3, 0.75, 0.42, 1], normal: [4, 1.35, 0.24, 2], dificil: [5, 2.3, 0.14, 2], experto: [5, 3.4, 0.085, 3] } // carriles, notas/s, separación, acorde
    async function envolventes(buffer, alAvanzar) {
      const sr = 22050, n = Math.ceil(buffer.duration * sr), hop = 512, out = []
      for (let b = 0; b < BANDAS.length; b++) {
        const off = new OfflineAudioContext(1, n, sr), s = off.createBufferSource(), f1 = off.createBiquadFilter(), f2 = off.createBiquadFilter()
        s.buffer = buffer; f1.type = 'highpass'; f1.frequency.value = BANDAS[b][0]; f2.type = 'lowpass'; f2.frequency.value = BANDAS[b][1]
        s.connect(f1).connect(f2).connect(off.destination); s.start()
        const x = (await off.startRendering()).getChannelData(0), m = Math.floor(x.length / hop), e = new Float32Array(m)
        for (let k = 0; k < m; k++) { let a = 0; for (let j = k * hop; j < (k + 1) * hop; j++) a += x[j] * x[j]; e[k] = Math.log(1e-6 + Math.sqrt(a / hop)) }
        out.push(e); alAvanzar?.((b + 1) / BANDAS.length)
      }
      return { e: out, dt: hop / sr }
    }
    function ataques(e, dt) {
      const flujo = e.map((v, k) => (k ? Math.max(0, v - e[k - 1]) : 0))
      const pk = []
      for (let k = 8; k < flujo.length - 8; k++) {
        let loc = 0; for (let j = k - 8; j < k + 8; j++) loc += flujo[j]
        loc /= 16
        if (flujo[k] > loc * 1.8 + 0.04 && flujo[k] === Math.max(...flujo.slice(k - 3, k + 4))) pk.push({ t: k * dt, f: flujo[k], k })
      }
      return pk
    }
    function duracion(e, k, dt) { const pico = e[k + 1] ?? e[k]; let b = k + 2; while (b < e.length && e[b] > pico - 1.05) b++; return (b - k) * dt }
    async function crear(buffer, alAvanzar) {
      const { e, dt } = await envolventes(buffer, alAvanzar)
      const dur = buffer.duration
      const fuentes = { bajo: [0], ritmica: [1, 2], guitarra: [2, 3], voz: [2, 3], bateria: [0, 1, 2, 3, 4] }
      const inst = {}
      for (const [nombre, bandas] of Object.entries(fuentes)) {
        let base = []
        for (const b of bandas) base = base.concat(ataques(e[b], dt).map((a) => ({ ...a, b })))
        base.sort((x, y) => x.t - y.t)
        inst[nombre] = {}
        for (const [dif, [L, meta, gap, acorde]] of Object.entries(META)) {
          const orden = [...base].sort((x, y) => y.f - x.f)
          const elegidos = [], usados = []
          for (const a of orden) {
            if (elegidos.length >= meta * dur) break
            if (a.t < 1.2 || a.t > dur - 0.8 || usados.some((u) => Math.abs(u - a.t) < gap)) continue
            usados.push(a.t); elegidos.push(a)
          }
          elegidos.sort((x, y) => x.t - y.t)
          const notas = []; let prev = -1, rep = 0
          for (const a of elegidos) {
            // Carril: la banda que más sube en ese instante (graves a la izquierda, agudos a la derecha)
            let mejor = 0, v = -1
            for (let b = 0; b < 5; b++) { const d = e[b][a.k] - e[b][a.k - 2]; if (d > v) { v = d; mejor = b } }
            let c = Math.round(mejor * (L - 1) / 4)
            if (c === prev && ++rep >= 2) { c = (c + 1 + Math.floor(Math.random() * (L - 1))) % L; rep = 0 } else if (c !== prev) rep = 0
            prev = c
            const d = nombre === 'bateria' ? 0 : duracion(e[a.b], a.k, dt)
            const larga = d > (dif === 'facil' ? 0.8 : 0.55)
            const fuerte = acorde > 1 && a.f > elegidos[Math.floor(elegidos.length * 0.1)]?.f
            const cs = fuerte ? [c, (c + 2) % L].sort() : [c]
            for (const x of cs) notas.push([+a.t.toFixed(3), x, larga && cs.length === 1 ? +Math.min(3, d).toFixed(3) : 0, cs.length > 1 ? 'a' : larga ? 'l' : 'n'])
          }
          // Las notas largas no pisan la siguiente
          for (let i = 0; i < notas.length; i++) if (notas[i][2]) { const sig = notas.find((m) => m[0] > notas[i][0]); if (sig && notas[i][0] + notas[i][2] > sig[0] - 0.1) notas[i][2] = Math.max(0, +(sig[0] - 0.1 - notas[i][0]).toFixed(3)); if (notas[i][2] < 0.3) { notas[i][2] = 0; notas[i][3] = 'n' } }
          inst[nombre][dif] = notas
        }
      }
      return { duracion: +dur.toFixed(2), pulsos: [], instrumentos: inst }
    }
    return { crear }
  })()

  // ================================================================== Partida (estado y reglas)
  const Partida = (() => {
    let s = null
    function nueva(cancion, partitura, inst, dif, buffers) {
      s = {
        cancion, partitura, inst, dif, buffers,
        notas: Catalogo.notas(partitura, inst, dif),
        pulsos: partitura.pulsos || [],
        duracion: partitura.duracion,
        viaje: DIFICULTADES[dif].viaje / Ajustes.get('velocidad'),
        puntos: 0, combo: 0, maxCombo: 0, energia: 0.6, cuenta: { PERFECT: 0, GREAT: 0, GOOD: 0, MISS: 0 },
        sostenidas: [null, null, null, null, null], pulsadas: [false, false, false, false, false],
        primera: 0, juzgadas: 0, precisionSuma: 0, largasTotal: 0, largasCompletas: 0, sobretoques: 0,
        estado: 'cuenta', apagado: false, efectos: [],
      }
      s.largasTotal = s.notas.filter((n) => n.d > 0).length
      // Puntaje máximo posible (todas PERFECT, con el multiplicador que se va ganando) para las estrellas
      let max = 0, combo = 0
      for (const n of s.notas) { combo++; max += PUNTOS.PERFECT * multDe(combo) + n.d * PUNTOS_SOSTENIDA * multDe(combo) }
      s.maximo = max
      return s
    }
    const multDe = (combo) => 1 + Math.min(3, Math.floor(combo / 10))
    const pistaInst = () => INSTRUMENTOS[s.inst].pista
    function acierto(n, juicio, t) {
      n.estado = 1
      s.combo++; s.maxCombo = Math.max(s.maxCombo, s.combo)
      s.puntos += PUNTOS[juicio] * multDe(s.combo)
      s.cuenta[juicio]++; s.juzgadas++; s.precisionSuma += PESO[juicio]
      s.energia = Math.min(1, s.energia + (juicio === 'PERFECT' ? 0.03 : 0.02))
      if (s.apagado && Ajustes.get('apagar')) { Sonido.instrumento(pistaInst(), true); s.apagado = false }
      if (n.d > 0) { n.sostenida = true; s.sostenidas[n.c] = n }
      Pantalla.efecto({ tipo: 'golpe', c: n.c, juicio, t })
      if (s.combo > 0 && s.combo % 50 === 0) Pantalla.efecto({ tipo: 'hito', texto: `¡${s.combo} seguidas!`, t })
    }
    function fallo(n, t) {
      n.estado = 2
      if (s.combo >= 10) Pantalla.efecto({ tipo: 'hito', texto: 'Racha perdida', t, malo: true })
      s.combo = 0; s.cuenta.MISS++; s.juzgadas++
      s.energia -= 0.05
      castigo(t, n.c)
    }
    function castigo(t, c) {
      if (Ajustes.get('apagar') && !s.apagado) { Sonido.instrumento(pistaInst(), false); s.apagado = true }
      Sonido.fallo()
      Pantalla.efecto({ tipo: 'fallo', c, t })
      if (s.energia <= 0 && !Ajustes.get('practica')) { s.energia = 0; s.estado = 'fallida' }
      s.energia = Math.max(0, s.energia)
    }
    return {
      nueva, multDe, get: () => s,
      // Tecla presionada en un carril
      presionar(c, t) {
        if (!s || s.estado !== 'jugando') return
        s.pulsadas[c] = true
        let mejor = null
        for (let i = s.primera; i < s.notas.length; i++) {
          const n = s.notas[i]
          if (n.t - t > VENTANA.GOOD) break
          if (n.estado || n.c !== c) continue
          if (Math.abs(n.t - t) <= VENTANA.GOOD && (!mejor || Math.abs(n.t - t) < Math.abs(mejor.t - t))) mejor = n
        }
        if (!mejor) { // tocar sin nota: corta la racha (evita aporrear)
          s.sobretoques++
          if (s.combo > 0) { s.combo = 0; s.energia -= 0.03; castigo(t, c) }
          return
        }
        const d = Math.abs(mejor.t - t)
        acierto(mejor, d <= VENTANA.PERFECT ? 'PERFECT' : d <= VENTANA.GREAT ? 'GREAT' : 'GOOD', t)
      },
      soltar(c, t) {
        if (!s) return
        s.pulsadas[c] = false
        const n = s.sostenidas[c]
        if (n && t < n.t + n.d - 0.12) { n.soltada = true; n.sostenida = false; s.sostenidas[c] = null }
      },
      // Avance de cada cuadro
      avanzar(t, dt) {
        if (!s) return
        if (s.estado === 'cuenta' && t >= -0.05) s.estado = 'jugando'
        if (s.estado !== 'jugando') return
        for (let i = s.primera; i < s.notas.length; i++) {
          const n = s.notas[i]
          if (n.t - t > VENTANA.GOOD) break
          if (!n.estado && t - n.t > VENTANA.GOOD) fallo(n, t)
        }
        while (s.primera < s.notas.length && s.notas[s.primera].estado && s.notas[s.primera].t + s.notas[s.primera].d < t - 0.3) s.primera++
        for (let c = 0; c < 5; c++) {
          const n = s.sostenidas[c]
          if (!n) continue
          const fin = n.t + n.d
          s.puntos += Math.max(0, Math.min(dt, fin - t + dt)) * PUNTOS_SOSTENIDA * multDe(s.combo)
          if (t >= fin) { n.completa = true; n.sostenida = false; s.sostenidas[c] = null; s.largasCompletas++; Pantalla.efecto({ tipo: 'golpe', c, juicio: 'SOSTENIDA', t }) }
        }
        if (t > s.duracion + 0.4 || (s.primera >= s.notas.length && t > (s.notas.at(-1)?.t ?? 0) + 3 && t > s.duracion - 0.5)) s.estado = 'fin'
      },
      precision: () => (s && s.juzgadas ? s.precisionSuma / s.juzgadas : 1),
      estrellas() { const r = s.puntos / (s.maximo || 1); return r >= 0.92 ? 5 : r >= 0.78 ? 4 : r >= 0.6 ? 3 : r >= 0.4 ? 2 : 1 },
      terminar() { s = null },
    }
  })()

  // ================================================================== Pantalla (canvas con perspectiva)
  const Pantalla = (() => {
    const lienzo = $('rs-lienzo'), g = lienzo.getContext('2d')
    let W = 0, H = 0, efectos = [], chispas = [], destellos = [0, 0, 0, 0, 0]
    const PMIN = 0.15
    function medir() {
      const r = lienzo.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1)
      W = r.width; H = r.height; lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr); g.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    new ResizeObserver(() => { medir(); dibujar(null, 0) }).observe(lienzo)
    // Geometría: p = 1 en la línea de golpe, p → 0 en el horizonte
    const geo = () => {
      const angosto = W < 600, hitY = H * 0.86, horY = H * (angosto ? 0.1 : 0.07), medio = angosto ? W * 0.47 : Math.min(W * 0.4, H * 0.5)
      return { hitY, horY, cx: W / 2, carril: (2 * medio) / 5 }
    }
    const zMax = 1 / PMIN - 1
    const pDe = (dtNota, viaje) => 1 / (1 + (dtNota / viaje) * zMax)
    function punto(x, p, G) { return [G.cx + x * G.carril * p, G.horY + (G.hitY - G.horY) * p] }
    function efecto(e) { if (Ajustes.get('efectosVisuales') || e.tipo !== 'golpe') efectos.push({ ...e, nacio: performance.now() }); if (e.tipo === 'golpe') { destellos[e.c] = 1; if (Ajustes.get('efectosVisuales')) chispear(e.c, e.juicio) } }
    function chispear(c, juicio) {
      const G = geo(), [x, y] = punto(c - 2, 1, G), n = juicio === 'PERFECT' ? 22 : juicio === 'SOSTENIDA' ? 30 : 12
      for (let k = 0; k < n; k++) chispas.push({ x, y, vx: (Math.random() - 0.5) * 7, vy: -Math.random() * 7 - 2, v: 1, col: juicio === 'PERFECT' ? '#FFF3B0' : CARRILES[c].color })
    }
    function fondo(t, s) {
      const graves = s ? Sonido.nivelGraves() : 0
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#040a24'); gr.addColorStop(0.6, '#0a1a4f'); gr.addColorStop(1, '#050d2c')
      g.fillStyle = gr; g.fillRect(0, 0, W, H)
      // Reflectores que se mueven con el pulso de la canción
      const fase = s ? t * Math.PI * 0.5 : performance.now() / 1600
      for (const [x0, col, k] of [[0.12, '247,209,84', 1], [0.88, '63,169,255', -1]]) {
        const ang = Math.sin(fase * 0.7 * k) * 0.35
        g.save(); g.translate(W * x0, -10); g.rotate(ang * k + (k > 0 ? 0.35 : -0.35))
        const h = g.createLinearGradient(0, 0, 0, H); h.addColorStop(0, `rgba(${col},${0.18 + graves * 0.25})`); h.addColorStop(1, `rgba(${col},0)`)
        g.fillStyle = h; g.beginPath(); g.moveTo(-8, 0); g.lineTo(8, 0); g.lineTo(W * 0.18, H * 1.1); g.lineTo(-W * 0.18, H * 1.1); g.fill(); g.restore()
      }
      const halo = g.createRadialGradient(W / 2, H * 0.08, 0, W / 2, H * 0.08, W * 0.55)
      halo.addColorStop(0, `rgba(255,210,63,${0.1 + graves * 0.35})`); halo.addColorStop(1, 'rgba(255,210,63,0)')
      g.fillStyle = halo; g.fillRect(0, 0, W, H)
    }
    function pista(t, s, G) {
      const mult = s ? Partida.multDe(s.combo) - 1 : 0
      const [xi0, yi0] = punto(-2.62, PMIN, G), [xd0] = punto(2.62, PMIN, G), [xi1, yi1] = punto(-2.62, 1.12, G), [xd1] = punto(2.62, 1.12, G)
      const sup = g.createLinearGradient(0, yi0, 0, yi1); sup.addColorStop(0, 'rgba(10,20,55,0)'); sup.addColorStop(0.25, '#0c1a44'); sup.addColorStop(1, '#13286a')
      g.fillStyle = sup; g.beginPath(); g.moveTo(xi0, yi0); g.lineTo(xd0, yi0); g.lineTo(xd1, yi1); g.lineTo(xi1, yi1); g.closePath(); g.fill()
      // Rieles laterales con el color del multiplicador
      const riel = g.createLinearGradient(0, yi0, 0, yi1); riel.addColorStop(0, 'rgba(0,0,0,0)'); riel.addColorStop(0.3, MULT_COLOR[mult]); g.strokeStyle = riel; g.lineWidth = 3; g.shadowColor = MULT_COLOR[mult]; g.shadowBlur = mult ? 14 : 4
      g.beginPath(); g.moveTo(xi0, yi0); g.lineTo(xi1, yi1); g.moveTo(xd0, yi0); g.lineTo(xd1, yi1); g.stroke(); g.shadowBlur = 0
      // Separadores de carril
      g.strokeStyle = 'rgba(255,255,255,.07)'; g.lineWidth = 1
      for (let k = -1.5; k <= 1.5; k++) { const [a, b] = punto(k, PMIN, G), [c, d] = punto(k, 1.12, G); g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke() }
      // Trastes: líneas en los pulsos reales de la canción, se desplazan con la música
      if (s) {
        for (let i = 0; i < s.pulsos.length; i++) {
          const dtn = s.pulsos[i] - t
          if (dtn < -0.05) continue
          if (dtn > s.viaje) break
          const p = pDe(dtn, s.viaje), [x0, y0] = punto(-2.5, p, G), [x1] = punto(2.5, p, G)
          g.strokeStyle = `rgba(255,255,255,${(i % 4 ? 0.07 : 0.2) * Math.min(1, p * 3)})`; g.lineWidth = i % 4 ? 1 : 2
          g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.stroke()
        }
      }
    }
    function trastes(s, G) {
      for (let c = 0; c < 5; c++) {
        const [x, y] = punto(c - 2, 1, G), rx = G.carril * 0.36, ry = rx * 0.42, L = CARRILES[c]
        const on = s ? s.pulsadas[c] : false
        if (destellos[c] > 0) {
          const h = g.createLinearGradient(0, y, 0, y - H * 0.35); h.addColorStop(0, L.color + 'aa'); h.addColorStop(1, L.color + '00')
          g.globalAlpha = destellos[c]; g.fillStyle = h; g.fillRect(x - rx * 0.9, y - H * 0.35, rx * 1.8, H * 0.35); g.globalAlpha = 1
          destellos[c] = Math.max(0, destellos[c] - 0.07)
        }
        g.beginPath(); g.ellipse(x, y + ry * 0.35, rx * 1.05, ry * 1.05, 0, 0, Math.PI * 2); g.fillStyle = '#02081d'; g.fill()
        g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = on ? L.color : '#0b1438'; g.fill()
        g.lineWidth = 4; g.strokeStyle = L.color; g.shadowColor = L.color; g.shadowBlur = on ? 20 : 6; g.stroke(); g.shadowBlur = 0
        g.beginPath(); g.ellipse(x, y, rx * 0.55, ry * 0.55, 0, 0, Math.PI * 2); g.fillStyle = on ? '#fff' : L.oscuro; g.fill()
        if (Ajustes.get('letras')) { g.fillStyle = on ? '#0b1438' : 'rgba(255,255,255,.85)'; g.font = `900 ${Math.round(rx * 0.5)}px Nunito, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L.tecla, x, y + 1) }
      }
    }
    function notas(t, s, G) {
      // De atrás hacia adelante para que las cercanas tapen a las lejanas
      const vis = []
      for (let i = s.primera; i < s.notas.length; i++) {
        const n = s.notas[i]
        if (n.t - t > s.viaje * 1.02) break
        vis.push(n)
      }
      // Colas de las notas largas
      for (const n of vis) {
        if (!n.d || n.completa) continue
        const ini = Math.max(n.t, n.sostenida ? t : -Infinity) - t, fin = n.t + n.d - t
        if (fin < -0.05 || (n.estado === 2 && ini < -0.3)) continue
        const p0 = n.sostenida ? 1 : pDe(Math.max(ini, -0.08), s.viaje), p1 = pDe(Math.min(fin, s.viaje), s.viaje)
        const [xa, ya] = punto(n.c - 2, p0, G), [xb, yb] = punto(n.c - 2, p1, G)
        const w0 = G.carril * 0.13 * p0, w1 = G.carril * 0.13 * p1
        const vivo = n.sostenida, muerto = n.soltada || n.estado === 2
        g.fillStyle = muerto ? 'rgba(140,150,170,.35)' : CARRILES[n.c].color + (vivo ? 'ff' : 'b0')
        if (vivo) { g.shadowColor = CARRILES[n.c].color; g.shadowBlur = 18 }
        g.beginPath()
        if (vivo && !quieto) { // la cola vibra mientras se mantiene
          const pasos = 14
          for (let k = 0; k <= pasos; k++) { const q = k / pasos, x = xa + (xb - xa) * q + Math.sin(performance.now() / 40 + q * 12) * w0 * 0.35 * (1 - q), y = ya + (yb - ya) * q, w = w0 + (w1 - w0) * q; k ? g.lineTo(x - w, y) : g.moveTo(x - w, y) }
          for (let k = pasos; k >= 0; k--) { const q = k / pasos, x = xa + (xb - xa) * q + Math.sin(performance.now() / 40 + q * 12) * w0 * 0.35 * (1 - q), y = ya + (yb - ya) * q, w = w0 + (w1 - w0) * q; g.lineTo(x + w, y) }
        } else { g.moveTo(xa - w0, ya); g.lineTo(xb - w1, yb); g.lineTo(xb + w1, yb); g.lineTo(xa + w0, ya) }
        g.closePath(); g.fill(); g.shadowBlur = 0
      }
      // Puentes de acordes
      const porHora = new Map()
      for (const n of vis) if (n.acorde != null && !n.estado) { const k = n.acorde; if (!porHora.has(k)) porHora.set(k, []); porHora.get(k).push(n) }
      for (const grupo of porHora.values()) {
        if (grupo.length < 2) continue
        const p = pDe(grupo[0].t - t, s.viaje), [x0, y] = punto(grupo[0].c - 2, p, G), [x1] = punto(grupo.at(-1).c - 2, p, G)
        g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(1.5, 5 * p); g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke()
      }
      // Gemas
      for (let k = vis.length - 1; k >= 0; k--) {
        const n = vis[k]
        if (n.estado === 1) continue
        const dtn = n.t - t
        if (n.estado === 2 && dtn < -0.25) continue
        const p = pDe(Math.max(dtn, -0.25), s.viaje)
        if (p < PMIN * 0.95) continue
        const [x, y] = punto(n.c - 2, p, G), rx = G.carril * 0.34 * p, ry = rx * 0.48, L = CARRILES[n.c]
        g.globalAlpha = n.estado === 2 ? 0.35 : Math.min(1, (p - PMIN) * 6)
        g.beginPath(); g.ellipse(x, y + ry * 0.45, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = L.oscuro; g.fill()
        g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fillStyle = n.estado === 2 ? '#6b7280' : L.color; g.fill()
        g.lineWidth = Math.max(1, 2.5 * p); g.strokeStyle = '#fff'; g.stroke()
        g.beginPath(); g.ellipse(x, y - ry * 0.12, rx * 0.42, ry * 0.36, 0, 0, Math.PI * 2); g.fillStyle = 'rgba(255,255,255,.9)'; g.fill()
        if (n.d) { g.beginPath(); g.ellipse(x, y - ry * 0.12, rx * 0.18, ry * 0.16, 0, 0, Math.PI * 2); g.fillStyle = L.color; g.fill() }
        g.globalAlpha = 1
      }
    }
    function capas(t, G) {
      const ahora = performance.now()
      chispas = chispas.filter((c) => c.v > 0)
      for (const c of chispas) { c.x += c.vx; c.y += c.vy; c.vy += 0.3; c.v -= 0.025; g.globalAlpha = Math.max(0, c.v); g.fillStyle = c.col; g.fillRect(c.x, c.y, 3.5, 3.5) }
      g.globalAlpha = 1
      efectos = efectos.filter((e) => ahora - e.nacio < (e.tipo === 'hito' ? 1400 : 650))
      for (const e of efectos) {
        const k = (ahora - e.nacio) / (e.tipo === 'hito' ? 1400 : 650)
        if (e.tipo === 'golpe' && e.juicio === 'PERFECT') { // onda expansiva
          const [x, y] = punto(e.c - 2, 1, G); g.strokeStyle = `rgba(255,243,176,${1 - k})`; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, G.carril * (0.4 + k * 0.9), G.carril * (0.17 + k * 0.38), 0, 0, Math.PI * 2); g.stroke()
        }
        if (e.tipo === 'golpe' || e.tipo === 'fallo') {
          const [x, y] = punto(e.c - 2, 1, G), j = e.tipo === 'fallo' ? 'MISS' : e.juicio
          if (j === 'SOSTENIDA') continue
          const col = { PERFECT: '#FFE066', GREAT: '#3FA9FF', GOOD: '#3DDC84', MISS: '#FF4D5E' }[j]
          g.globalAlpha = 1 - k; g.fillStyle = col; g.font = `italic 900 ${Math.round(G.carril * (j === 'PERFECT' ? 0.36 : 0.28))}px Fraunces, Georgia, serif`; g.textAlign = 'center'
          g.fillText(j, x, y - G.carril * 0.55 - k * 26); g.globalAlpha = 1
        }
        if (e.tipo === 'hito') {
          g.globalAlpha = k < 0.8 ? 1 : (1 - k) * 5; g.fillStyle = e.malo ? '#FF4D5E' : '#FFD23F'
          g.font = `italic 900 ${Math.round(Math.min(W / 12, 54) * (1 + (1 - k) * 0.15))}px Fraunces, Georgia, serif`; g.textAlign = 'center'; g.fillText(e.texto, W / 2, H * 0.34); g.globalAlpha = 1
        }
      }
    }
    function dibujar(s, t) {
      if (!W) medir()
      if (!W) return
      const G = geo()
      fondo(t, s)
      pista(t, s, G)
      if (s) notas(t, s, G)
      trastes(s, G)
      capas(t, G)
      if (s && t < 0 && s.estado === 'cuenta') {
        const n = Math.ceil(-t / (LEAD / 3))
        if (n >= 1 && n <= 3) { g.fillStyle = '#FFD23F'; g.font = `italic 900 ${Math.round(Math.min(W, H) / 5)}px Fraunces, Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n), W / 2, H * 0.4) }
      }
    }
    return { dibujar, efecto, medir, carrilEn(x) { const G = geo(); return Math.max(0, Math.min(4, Math.round((x - G.cx) / G.carril + 2))) }, limpiar() { efectos = []; chispas = [] } }
  })()

  // Panel lateral (canciones, selección, marcador en vivo y récords): se asigna más abajo
  let pintarLado = () => {}, pintarVivo = () => {}

  // ================================================================== Bucle principal
  let raf = 0, ultimo = 0
  const hud = { puntos: $('rs-puntos'), combo: $('rs-combo'), mult: $('rs-mult'), anillo: $('rs-anillo'), prec: $('rs-prec'), energia: $('rs-energia'), avance: $('rs-avance') }
  let hudPrevio = ''
  function bucle(ahoraMs) {
    raf = requestAnimationFrame(bucle)
    const s = Partida.get()
    const dt = Math.min(0.05, (ahoraMs - ultimo) / 1000); ultimo = ahoraMs
    if (!s) { Pantalla.dibujar(null, 0); return }
    if (Sonido.pausado) return
    const t = Sonido.ahora()
    Partida.avanzar(t, dt)
    Pantalla.dibujar(s, t)
    const m = Partida.multDe(s.combo), clave = `${Math.round(s.puntos)}|${s.combo}|${s.juzgadas}|${Math.round(s.energia * 100)}`
    if (clave !== hudPrevio) {
      hudPrevio = clave
      hud.puntos.textContent = fmt(s.puntos); hud.combo.textContent = s.combo; hud.mult.textContent = 'x' + m
      hud.mult.style.color = MULT_COLOR[m - 1]; hud.anillo.style.setProperty('--k', m === 4 ? 1 : (s.combo % 10) / 10); hud.anillo.style.setProperty('--c', MULT_COLOR[m - 1])
      hud.prec.textContent = s.juzgadas ? Math.round(Partida.precision() * 100) + '%' : '–'
      hud.energia.style.setProperty('--e', s.energia); hud.energia.dataset.nivel = s.energia < 0.25 ? 'bajo' : s.energia < 0.6 ? 'medio' : 'alto'
      pintarVivo()
    }
    hud.avance.style.width = Math.max(0, Math.min(100, (t / s.duracion) * 100)) + '%'
    if (s.estado === 'fallida') { Menu.final(false) } else if (s.estado === 'fin') { Menu.final(true) }
  }
  function arrancarBucle() { if (!raf) { ultimo = performance.now(); raf = requestAnimationFrame(bucle) } }
  function detenerBucle() { cancelAnimationFrame(raf); raf = 0 }

  // ================================================================== Controles
  const Controles = (() => {
    const codigos = CARRILES.map((c) => c.codigo)
    let activo = false
    const tactiles = new Map()
    addEventListener('keydown', (e) => {
      if (!activo || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.target.closest?.('input, select, textarea')) return
      if (e.code === 'Escape' || e.code === 'KeyP') { if (Partida.get()) { e.preventDefault(); Menu.alternarPausa() } return }
      if (Menu.calibrando(e)) { e.preventDefault(); return }
      const c = codigos.indexOf(e.code)
      if (c < 0 || !Partida.get()) return
      e.preventDefault()
      if (!e.repeat) Partida.presionar(c, Sonido.tiempoDeEvento(e))
    })
    addEventListener('keyup', (e) => {
      if (!activo) return
      const c = codigos.indexOf(e.code)
      if (c >= 0 && Partida.get()) { e.preventDefault(); Partida.soltar(c, Sonido.tiempoDeEvento(e)) }
    })
    // Pantalla táctil: cada dedo es un carril (sirve para acordes y notas largas)
    const zona = $('rs-escenario')
    zona.addEventListener('pointerdown', (e) => {
      if (!Partida.get() || e.target.closest('button')) return
      e.preventDefault()
      const r = zona.getBoundingClientRect(), c = Pantalla.carrilEn(e.clientX - r.left)
      tactiles.set(e.pointerId, c); zona.setPointerCapture?.(e.pointerId)
      Partida.presionar(c, Sonido.tiempoDeEvento(e))
    })
    const fin = (e) => { if (!tactiles.has(e.pointerId)) return; const c = tactiles.get(e.pointerId); tactiles.delete(e.pointerId); if (![...tactiles.values()].includes(c)) Partida.soltar(c, Sonido.tiempoDeEvento(e)) }
    zona.addEventListener('pointerup', fin); zona.addEventListener('pointercancel', fin)
    return { activar(v) { activo = v } }
  })()

  // ================================================================== Menús, pausa y resultados
  const Menu = (() => {
    const capa = $('rs-menu'), hudEl = $('rs-hud')
    let vista = 'principal'
    const sel = () => ({ cancion: Catalogo.busca(Ajustes.get('cancion')), inst: Ajustes.get('instrumento'), dif: Ajustes.get('dificultad') })
    const volver = '<button class="rs-volver" data-ir="principal">← Volver</button>'
    function resumen() { const { cancion, inst, dif } = sel(); return `<p class="rs-resumen"><span style="--c:${cancion.color}">${esc(cancion.titulo)}</span> · ${INSTRUMENTOS[inst].nombre} · ${DIFICULTADES[dif].nombre}</p>` }
    const vistas = {
      principal: () => `
        <p class="rs-ceja">SIGTRASALUD presenta</p>
        <h3 class="rs-logo">Ritmo sindical</h3>
        ${resumen()}
        <div class="rs-botones">
          <button class="rs-b rs-jugar" data-accion="jugar">JUGAR</button>
          <button class="rs-b" data-ir="canciones">Seleccionar canción</button>
          <button class="rs-b" data-ir="dificultad">Seleccionar dificultad</button>
          <button class="rs-b" data-ir="instrumento">Seleccionar instrumento</button>
          <button class="rs-b" data-ir="ajustes">Configuración</button>
          <button class="rs-b" data-ir="records">Récords</button>
        </div>
        <p class="rs-teclas">${CARRILES.map((c) => `<span style="--c:${c.color}"><kbd>${c.tecla === '␣' ? 'Espacio' : c.tecla}</kbd>${c.nombre}</span>`).join('')}</p>`,
      canciones: () => `${volver}<h4>Seleccionar canción</h4>
        <div class="rs-lista">${Catalogo.lista().map((c) => `<button class="rs-op" data-cancion="${esc(c.id)}" aria-pressed="${c.id === Ajustes.get('cancion')}"><i class="rs-disco" style="--c:${esc(c.color)}"></i><span><b>${esc(c.titulo)}</b><small>${c.agregada ? 'Agregada por ti · partitura automática' : 'Partituras por instrumento'}</small></span></button>`).join('')}</div>
        <div class="rs-agregar">
          <p><b>Agregar una canción</b>Sube un MP3: sus notas se generan automáticamente. Opcional: su partitura (.json) en el formato de Ritmo sindical.</p>
          <label class="rs-b rs-chico">Elegir MP3<input type="file" id="rs-mp3" accept="audio/*" hidden></label>
          <label class="rs-b rs-chico rs-sec">Partitura .json (opcional)<input type="file" id="rs-json" accept=".json,application/json" hidden></label>
          <p class="rs-estado" id="rs-estado-agregar" aria-live="polite"></p>
        </div>`,
      dificultad: () => `${volver}<h4>Seleccionar dificultad</h4>
        <div class="rs-lista">${Object.entries(DIFICULTADES).map(([k, d]) => `<button class="rs-op" data-dificultad="${k}" aria-pressed="${k === Ajustes.get('dificultad')}"><span class="rs-nivel">${'●'.repeat(Object.keys(DIFICULTADES).indexOf(k) + 1)}</span><span><b>${d.nombre}</b><small>${d.texto}</small></span></button>`).join('')}</div>`,
      instrumento: () => `${volver}<h4>Seleccionar instrumento</h4><p class="rs-nota">Cada instrumento tiene sus propias notas, sacadas de su pista en la canción. Los 5 colores son posiciones en el mástil, no instrumentos.</p>
        <div class="rs-lista" id="rs-inst">${Object.entries(INSTRUMENTOS).map(([k, i]) => `<button class="rs-op" data-instrumento="${k}" aria-pressed="${k === Ajustes.get('instrumento')}"><svg viewBox="0 0 24 24" class="rs-ico" aria-hidden="true"><path d="${i.icono}"/></svg><span><b>${i.nombre}</b><small data-cuenta="${k}">…</small></span></button>`).join('')}</div>`,
      ajustes: () => `${volver}<h4>Configuración</h4>
        <div class="rs-ajustes">
          <label for="rs-desfase">Desfase de audio <output id="rs-desfase-v">${Ajustes.get('desfase')} ms</output></label>
          <div class="rs-fila"><input type="range" id="rs-desfase" min="-250" max="250" step="5" value="${Ajustes.get('desfase')}"><button class="rs-b rs-chico" data-accion="calibrar">Calibrar</button></div>
          <p class="rs-nota" id="rs-calib" aria-live="polite">Si sientes que las notas llegan antes o después de la música, usa «Calibrar»: pulsa Espacio (o toca la pantalla) con cada clic.</p>
          <label for="rs-vel">Velocidad de las notas <output id="rs-vel-v">${Ajustes.get('velocidad')}x</output></label>
          <input type="range" id="rs-vel" min="0.7" max="1.6" step="0.05" value="${Ajustes.get('velocidad')}">
          <label for="rs-mus">Volumen de la música</label>
          <input type="range" id="rs-mus" min="0" max="1" step="0.05" value="${Ajustes.get('musica')}">
          <label for="rs-efx">Volumen del sonido de fallo</label>
          <input type="range" id="rs-efx" min="0" max="1" step="0.05" value="${Ajustes.get('efectos')}">
          <label class="rs-check"><input type="checkbox" id="rs-apagar" ${Ajustes.get('apagar') ? 'checked' : ''}> El instrumento se apaga cuando fallas (como en Guitar Hero)</label>
          <label class="rs-check"><input type="checkbox" id="rs-practica" ${Ajustes.get('practica') ? 'checked' : ''}> Modo práctica: la energía no te saca de la canción</label>
          <label class="rs-check"><input type="checkbox" id="rs-letras" ${Ajustes.get('letras') ? 'checked' : ''}> Mostrar las teclas en los trastes</label>
          <label class="rs-check"><input type="checkbox" id="rs-efv" ${Ajustes.get('efectosVisuales') ? 'checked' : ''}> Partículas y destellos</label>
        </div>`,
      records: () => {
        const todos = Ajustes.todos(), filas = Object.entries(todos).sort((a, b) => b[1].puntos - a[1].puntos)
        return `${volver}<h4>Récords</h4>${filas.length ? `<div class="rs-tabla"><table><thead><tr><th>Canción</th><th>Instrumento</th><th>Dificultad</th><th>Puntos</th><th>Precisión</th></tr></thead><tbody>${filas.map(([k, r]) => { const [c, i, d] = k.split('|'); return `<tr><td>${esc(Catalogo.busca(c)?.id === c ? Catalogo.busca(c).titulo : c)}</td><td>${INSTRUMENTOS[i]?.nombre || esc(i)}</td><td>${DIFICULTADES[d]?.nombre || esc(d)}</td><td><b>${fmt(r.puntos)}</b> ${'★'.repeat(r.estrellas)}</td><td>${Math.round(r.precision * 100)}%</td></tr>` }).join('')}</tbody></table></div>` : '<p class="rs-nota">Todavía no hay récords. ¡Juega una canción!</p>'}`
      },
      pausa: () => `<h3 class="rs-logo">En pausa</h3>${resumen()}<div class="rs-botones"><button class="rs-b rs-jugar" data-accion="reanudar">Reanudar</button><button class="rs-b" data-accion="reiniciar">Reiniciar canción</button><button class="rs-b" data-accion="salir">Salir al menú</button></div><p class="rs-nota">Tecla <kbd>Esc</kbd> o <kbd>P</kbd> para pausar y reanudar.</p>`,
      cargando: () => `<h3 class="rs-logo">Cargando…</h3>${resumen()}<div class="rs-barra"><i id="rs-carga" style="width:0"></i></div><p class="rs-nota" id="rs-carga-t">Preparando la canción</p>`,
    }
    function mostrar(v) {
      vista = v
      capa.innerHTML = `<div class="rs-panel">${vistas[v]()}</div>`
      capa.hidden = false; hudEl.hidden = !Partida.get()
      pintarLado()
      if (v === 'instrumento') contarNotas()
      if (v === 'ajustes') enlazarAjustes()
      if (v === 'canciones') enlazarAgregar()
      capa.querySelector('.rs-jugar, .rs-volver, .rs-op[aria-pressed=true], .rs-b')?.focus({ preventScroll: true })
    }
    async function contarNotas() {
      const { cancion, dif } = sel()
      try {
        const p = await Catalogo.partitura(cancion)
        for (const k of Object.keys(INSTRUMENTOS)) {
          const el = capa.querySelector(`[data-cuenta="${k}"]`)
          if (!el) continue
          const lista = p.instrumentos[k]?.[dif] || [], golpes = new Set(lista.map((n) => n[0])).size
          el.textContent = `${golpes} notas en ${DIFICULTADES[dif].nombre} · ${lista.filter((n) => n[3] === 'a').length ? 'con acordes' : 'notas sueltas'}${lista.some((n) => n[2] > 0) ? ' y largas' : ''}`
        }
      } catch { /* sin partitura aún */ }
    }
    function enlazarAjustes() {
      const r = (id, k, f = (v) => v, salida) => $(id).addEventListener('input', (e) => { Ajustes.set(k, f(e.target.value)); if (salida) $(salida).textContent = salida === 'rs-vel-v' ? Ajustes.get(k) + 'x' : Ajustes.get(k) + ' ms'; Sonido.volumen() })
      r('rs-desfase', 'desfase', Number, 'rs-desfase-v'); r('rs-vel', 'velocidad', Number, 'rs-vel-v'); r('rs-mus', 'musica', Number); r('rs-efx', 'efectos', Number)
      for (const [id, k] of [['rs-apagar', 'apagar'], ['rs-practica', 'practica'], ['rs-letras', 'letras'], ['rs-efv', 'efectosVisuales']]) $(id).addEventListener('change', (e) => Ajustes.set(k, e.target.checked))
    }
    // ---------- Calibración del desfase: 8 clics, el jugador pulsa con cada uno
    let calib = null
    function calibrar() {
      const c = Sonido.contexto(), t0 = c.currentTime + 0.8, paso = 0.6
      calib = { t0, paso, toques: [] }
      for (let k = 0; k < 10; k++) Sonido.clic(t0 + k * paso, k % 4 === 0)
      $('rs-calib').textContent = 'Escucha y pulsa Espacio (o toca aquí) con cada clic…'
      setTimeout(terminarCalib, (0.8 + 10 * paso + 0.4) * 1000)
    }
    function toqueCalib(tiempoEvento) {
      if (!calib) return false
      const c = Sonido.ctx(), t = c.currentTime - Math.max(0, (performance.now() - tiempoEvento) / 1000) - (c.outputLatency || c.baseLatency || 0)
      const k = Math.round((t - calib.t0) / calib.paso)
      if (k >= 2 && k < 10) calib.toques.push(t - (calib.t0 + k * calib.paso))
      return true
    }
    function terminarCalib() {
      if (!calib) return
      const v = calib.toques.sort((a, b) => a - b), med = v.length >= 3 ? v[Math.floor(v.length / 2)] : null
      calib = null
      const el = $('rs-calib')
      if (med == null) { if (el) el.textContent = 'No se registraron suficientes toques. Inténtalo de nuevo.'; return }
      const ms = Math.round(med * 1000 / 5) * 5
      Ajustes.set('desfase', Math.max(-250, Math.min(250, ms)))
      if (el) el.textContent = `Listo: desfase ajustado a ${Ajustes.get('desfase')} ms.`
      if ($('rs-desfase')) { $('rs-desfase').value = Ajustes.get('desfase'); $('rs-desfase-v').textContent = Ajustes.get('desfase') + ' ms' }
    }
    // ---------- Agregar canción
    function enlazarAgregar() {
      let jsonPropio = null
      $('rs-json').addEventListener('change', async (e) => {
        const f = e.target.files[0]; if (!f) return
        try { jsonPropio = JSON.parse(await f.text()); if (!jsonPropio.instrumentos) throw new Error(); $('rs-estado-agregar').textContent = `Partitura «${f.name}» lista. Ahora elige el MP3.` }
        catch { jsonPropio = null; $('rs-estado-agregar').textContent = 'Ese archivo no es una partitura válida de Ritmo sindical.' }
      })
      $('rs-mp3').addEventListener('change', async (e) => {
        const f = e.target.files[0]; if (!f) return
        const est = $('rs-estado-agregar')
        try {
          est.textContent = 'Leyendo el audio…'
          const buffer = await Sonido.decodificar(await f.arrayBuffer())
          const datos = jsonPropio || await AutoPartitura.crear(buffer, (k) => { est.textContent = `Analizando la canción… ${Math.round(k * 100)}%` })
          if (!datos.duracion) datos.duracion = buffer.duration
          const id = 'propia-' + Date.now(), url = URL.createObjectURL(f)
          Catalogo.agregar({ id, titulo: f.name.replace(/\.[^.]+$/, ''), color: '#C38BFF', mezcla: url, pistas: null, agregada: true, datos, buffer })
          Ajustes.set('cancion', id)
          mostrar('canciones')
          $('rs-estado-agregar').innerHTML = `Canción agregada. Puedes jugarla ahora (dura mientras la página esté abierta). <button class="rs-b rs-chico" data-accion="copiar" data-id="${id}">Copiar su partitura</button>`
        } catch { est.textContent = 'No se pudo leer ese archivo de audio.' }
      })
    }
    // ---------- Jugar
    let preparando = false
    async function jugar() {
      if (preparando) return
      preparando = true
      const { cancion, inst, dif } = sel()
      Sonido.contexto(); window.dispatchEvent(new CustomEvent('sgs-sonido', { detail: 'ritmo' }))
      mostrar('cargando')
      try {
        const p = await Catalogo.partitura(cancion)
        let buffers
        if (cancion.buffer) buffers = { mezcla: cancion.buffer }
        else if (Ajustes.get('apagar') && cancion.pistas) {
          const nombres = Object.keys(cancion.pistas), avance = {}
          const lista = await Promise.all(nombres.map((k) => Sonido.bajar(cancion.pistas[k], (x) => { avance[k] = x; const m = Object.values(avance).reduce((a, b) => a + b, 0) / nombres.length; const el = $('rs-carga'); if (el) { el.style.width = m * 100 + '%'; $('rs-carga-t').textContent = `Cargando las pistas de la canción… ${Math.round(m * 100)}%` } })))
          buffers = Object.fromEntries(nombres.map((k, i) => [k, lista[i]]))
        } else buffers = { mezcla: await Sonido.bajar(cancion.mezcla, (x) => { const el = $('rs-carga'); if (el) el.style.width = x * 100 + '%' }) }
        empezar(cancion, p, inst, dif, buffers)
      } catch (err) {
        capa.innerHTML = `<div class="rs-panel"><h3 class="rs-logo">Ups</h3><p class="rs-nota">No se pudo cargar la canción. Revisa tu conexión e inténtalo de nuevo.</p><button class="rs-b" data-ir="principal">Volver al menú</button></div>`
      } finally { preparando = false }
    }
    function empezar(cancion, p, inst, dif, buffers) {
      Sonido.reanudar()
      const s = Partida.nueva(cancion, p, inst, dif, buffers)
      Pantalla.limpiar()
      Sonido.tocar(buffers, LEAD)
      capa.hidden = true; hudEl.hidden = false
      $('rs-hud-titulo').textContent = `${cancion.titulo} · ${INSTRUMENTOS[inst].nombre} · ${DIFICULTADES[dif].nombre}`
      document.activeElement?.blur?.()
      if (innerWidth < 860) $('rs-escenario').scrollIntoView({ behavior: quieto ? 'auto' : 'smooth', block: 'center' })
      Controles.activar(true); arrancarBucle()
      pintarLado()
      return s
    }
    function alternarPausa() {
      const s = Partida.get()
      if (!s || s.estado === 'fin' || s.estado === 'fallida') return
      if (Sonido.pausado) { Sonido.reanudar(); capa.hidden = true } else { Sonido.pausar(); mostrar('pausa') }
    }
    function final(completa) {
      const s = Partida.get()
      if (!s || s.mostrado) return
      s.mostrado = true
      Sonido.parar()
      const prec = Partida.precision(), estrellas = completa ? Partida.estrellas() : 0
      const nuevo = completa && Ajustes.guardarRecord(s.cancion.id, s.inst, s.dif, { puntos: Math.round(s.puntos), precision: prec, estrellas, combo: s.maxCombo, fecha: new Date().toLocaleDateString('es-PE') })
      capa.innerHTML = `<div class="rs-panel rs-res">
        <p class="rs-ceja">${completa ? 'Canción completada' : 'Te quedaste sin energía'}</p>
        <h3 class="rs-logo">${completa ? (estrellas >= 4 ? '¡Concierto de oro!' : estrellas >= 3 ? '¡Muy bien tocado!' : '¡Buen intento!') : '¡Canción fallida!'}</h3>
        ${completa ? `<p class="rs-estrellas" aria-label="${estrellas} de 5 estrellas">${'★'.repeat(estrellas)}<span>${'★'.repeat(5 - estrellas)}</span></p>` : ''}
        <p class="rs-total">${fmt(s.puntos)} <small>puntos${nuevo ? ' · ¡nuevo récord!' : ''}</small></p>
        <div class="rs-cuadro">
          <div><b>${Math.round(prec * 100)}%</b><small>precisión</small></div>
          <div><b>${s.maxCombo}</b><small>combo máximo</small></div>
          <div><b>${s.largasTotal ? Math.round((s.largasCompletas / s.largasTotal) * 100) + '%' : '–'}</b><small>notas largas</small></div>
        </div>
        <div class="rs-juicios">${['PERFECT', 'GREAT', 'GOOD', 'MISS'].map((j) => `<span class="j-${j}"><b>${s.cuenta[j]}</b>${j}</span>`).join('')}</div>
        <div class="rs-botones rs-dos"><button class="rs-b rs-jugar" data-accion="reiniciar">Reintentar</button><button class="rs-b" data-accion="salir">Menú</button></div>
      </div>`
      capa.hidden = false
      Controles.activar(false)
      pintarLado()
      capa.querySelector('.rs-jugar')?.focus({ preventScroll: true })
    }
    function salir() { Sonido.parar(); Sonido.reanudar(); Partida.terminar(); Controles.activar(true); mostrar('principal') }
    capa.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b) return
      if (b.dataset.ir) return mostrar(b.dataset.ir)
      if (b.dataset.cancion) { Ajustes.set('cancion', b.dataset.cancion); return mostrar('principal') }
      if (b.dataset.dificultad) { Ajustes.set('dificultad', b.dataset.dificultad); return mostrar('principal') }
      if (b.dataset.instrumento) { Ajustes.set('instrumento', b.dataset.instrumento); return mostrar('principal') }
      const a = b.dataset.accion
      if (a === 'jugar') jugar()
      if (a === 'reanudar') alternarPausa()
      if (a === 'reiniciar') { const s = Partida.get(); if (s) { Sonido.parar(); const { cancion, partitura, inst, dif, buffers } = s; Partida.terminar(); empezar(cancion, partitura, inst, dif, buffers) } else jugar() }
      if (a === 'salir') salir()
      if (a === 'calibrar') calibrar()
      if (a === 'copiar') {
        const c = Catalogo.busca(b.dataset.id)
        try { await navigator.clipboard.writeText(JSON.stringify(c.datos)); b.textContent = 'Partitura copiada' } catch { b.textContent = 'No se pudo copiar' }
      }
    })
    $('rs-pausa').addEventListener('click', alternarPausa)
    // Toque en la pantalla durante la calibración
    capa.addEventListener('pointerdown', (e) => { if (calib && !e.target.closest('button, input, label')) toqueCalib(e.timeStamp) })
    return {
      mostrar, alternarPausa, final, jugar,
      calibrando(e) { if (calib && e.code === 'Space') { if (!e.repeat) toqueCalib(e.timeStamp); return true } return false },
      salirSiJuega() { if (Partida.get()) salir() },
    }
  })()

  // ================================================================== Panel lateral
  ;(() => {
    const el = $('rs-lado')
    if (!el) return
    const jugando = () => { const s = Partida.get(); return !!s && !['fin', 'fallida'].includes(s.estado) }
    pintarLado = () => {
      const c = Ajustes.get('cancion'), inst = Ajustes.get('instrumento'), dif = Ajustes.get('dificultad'), ocupado = jugando()
      const top = Object.entries(Ajustes.todos()).sort((a, b) => b[1].puntos - a[1].puntos).slice(0, 5)
      el.innerHTML = `
        <p class="rs-lado-tit">${ocupado ? 'En el escenario' : 'Elige y toca'}</p>
        <h3>CANCIONES</h3>
        <div class="rs-lista">${Catalogo.lista().map((x) => { const r = Ajustes.record(x.id, inst, dif); return `<button class="rs-lc" data-lc="${esc(x.id)}" aria-pressed="${x.id === c}" ${ocupado ? 'disabled' : ''} style="--c:${esc(x.color)}"><i></i><span>${esc(x.titulo)}<small>${r ? `Récord: <b>${fmt(r.puntos)}</b> ${'★'.repeat(r.estrellas)}` : 'Sin récord en esta dificultad'}</small></span></button>` }).join('')}</div>
        <h3>DIFICULTAD</h3>
        <div class="rs-chips">${Object.entries(DIFICULTADES).map(([k, d]) => `<button class="rs-chip" data-ld="${k}" aria-pressed="${k === dif}" ${ocupado ? 'disabled' : ''}>${d.nombre}</button>`).join('')}</div>
        <h3>INSTRUMENTO</h3>
        <div class="rs-chips">${Object.entries(INSTRUMENTOS).map(([k, i]) => `<button class="rs-chip" data-li="${k}" aria-pressed="${k === inst}" ${ocupado ? 'disabled' : ''}>${i.nombre}</button>`).join('')}</div>
        <div id="rs-vivo-caja" ${ocupado ? '' : 'hidden'}><h3>EN VIVO</h3><div class="rs-vivo" id="rs-vivo"></div></div>
        <div ${ocupado ? 'hidden' : ''}><h3>MEJORES PUNTAJES</h3>${top.length ? `<ol class="rs-top">${top.map(([k, r]) => { const [cc, ii, dd] = k.split('|'); const t = Catalogo.lista().find((x) => x.id === cc)?.titulo || cc; return `<li><span>${esc(t)} · ${INSTRUMENTOS[ii]?.nombre || esc(ii)} · ${DIFICULTADES[dd]?.nombre || esc(dd)}</span><b>${fmt(r.puntos)}</b></li>` }).join('')}</ol>` : '<p class="rs-nota">Aún no hay puntajes. ¡El primero puede ser el tuyo!</p>'}</div>
        ${ocupado ? '<button class="rs-b" data-la="pausa">❚❚ Pausa</button>' : `<button class="rs-b rs-jugar" data-la="jugar">JUGAR · ${esc(Catalogo.busca(c)?.titulo || '')}</button>`}`
      pintarVivo()
    }
    pintarVivo = () => {
      const s = Partida.get(), v = $('rs-vivo')
      if (!s || !v) return
      const restantes = s.notas.length - s.juzgadas
      v.innerHTML = [['PERFECT', s.cuenta.PERFECT, '#FFE066'], ['GREAT', s.cuenta.GREAT, '#3FA9FF'], ['GOOD', s.cuenta.GOOD, '#3DDC84'], ['MISS', s.cuenta.MISS, '#FF4D5E'], ['COMBO MÁX.', s.maxCombo, '#fff'], ['NOTAS RESTANTES', restantes, '#fff']]
        .map(([t, n, col]) => `<div><b style="color:${col}">${n}</b><small>${t}</small></div>`).join('')
    }
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return
      if (b.dataset.lc) Ajustes.set('cancion', b.dataset.lc)
      if (b.dataset.ld) Ajustes.set('dificultad', b.dataset.ld)
      if (b.dataset.li) Ajustes.set('instrumento', b.dataset.li)
      if (b.dataset.la === 'jugar') return Menu.jugar()
      if (b.dataset.la === 'pausa') return Menu.alternarPausa()
      if (!jugando()) Menu.mostrar('principal') // el menú del escenario refleja la nueva selección
      else pintarLado()
    })
  })()

  // ================================================================== Arranque
  window.RitmoSindical = {
    activar(v) { Controles.activar(v); if (v) { Pantalla.medir(); arrancarBucle() } else { Menu.salirSiJuega(); detenerBucle() } },
    parar() { Menu.salirSiJuega() },
    // Para pruebas automáticas: estado de la partida y tiempo de la canción
    _depurar: () => ({ s: Partida.get(), t: Partida.get() ? Sonido.ahora() : 0 }),
  }
  window.addEventListener('sgs-sonido', (e) => { if (e.detail !== 'ritmo') Menu.salirSiJuega() })
  Catalogo.cargar().then(() => { if (!Catalogo.lista().some((c) => c.id === Ajustes.get('cancion'))) Ajustes.set('cancion', Catalogo.lista()[0].id); Menu.mostrar('principal') })
    .catch(() => { $('rs-menu').innerHTML = '<div class="rs-panel"><p class="rs-nota">No se pudo cargar la lista de canciones.</p></div>' })
})()
