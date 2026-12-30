/*
 * Luces del establecimiento — juego de memoria musical.
 *
 * Un centro de salud de noche con seis ventanas, una por área (Medicina, Enfermería, Laboratorio,
 * Obstetricia, Administración y Farmacia). Las ventanas se encienden con una nota y el jugador repite
 * la melodía con el panel de llamado, el teclado (1–6) o tocando las ventanas.
 *
 * Partes: AREAS (datos) · Escena (dibujo SVG) · Sonido (marimba con reverberación, fragmentos del himno)
 *         · Juego (modos Clásico, Infinito y Libre; velocidades; vidas; récords) · Interfaz
 */
(() => {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
  const NS = 'http://www.w3.org/2000/svg'

  const AREAS = [
    { nombre: 'Medicina', color: '#FF6B6B', nota: 440 },
    { nombre: 'Enfermería', color: '#F7D154', nota: 493.88 },
    { nombre: 'Laboratorio', color: '#5FD39A', nota: 554.37 },
    { nombre: 'Obstetricia', color: '#5FB0FF', nota: 659.25 },
    { nombre: 'Administración', color: '#C38BFF', nota: 739.99 },
    { nombre: 'Farmacia', color: '#FF9A6B', nota: 880 },
  ]
  const MODOS = {
    clasico: { nombre: 'Clásico', texto: '8 rondas · 3 vidas · premios del himno' },
    infinito: { nombre: 'Infinito', texto: 'Hasta donde llegues · 1 vida' },
    libre: { nombre: 'Libre', texto: 'Toca y crea tu propia melodía' },
  }
  const VELOCIDADES = { tranquilo: { nombre: 'Tranquilo', paso: 0.78 }, normal: { nombre: 'Normal', paso: 0.62 }, rapido: { nombre: 'Rápido', paso: 0.48 } }
  const RONDAS = 8

  // ================================================================ Escena
  const escena = $('lz-escena')
  function el(tag, attrs, padre) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); padre?.appendChild(e); return e }
  // Estrellas que titilan
  const cielo = $('lz-estrellas')
  for (let i = 0; i < 120; i++) {
    const x = (i * 197) % 800, y = ((i * 83) % 530) - 320, r = i % 7 === 0 ? 1.7 : i % 3 ? 0.8 : 1.2
    el('circle', { cx: x, cy: y, r, class: i % 4 === 0 ? 'lz-titila' : '', style: `animation-delay:${(i % 9) * 0.4}s`, opacity: 0.35 + (i % 5) / 8 }, cielo)
  }
  // Lucecitas de las casas en los cerros de Lima Norte
  const cerros = $('lz-casitas')
  for (let i = 0; i < 46; i++) {
    const x = 10 + (i * 61) % 780, y = 268 + ((i * 37) % 60) - (x > 300 && x < 520 ? 22 : 0)
    el('rect', { x, y, width: 2.6, height: 2, rx: 0.4, fill: i % 5 === 0 ? '#9fd0ff' : '#ffd98a', opacity: 0.45 + (i % 4) / 8 }, cerros)
  }
  // Ventanas: dos pisos de tres
  const ventanas = $('lz-ventanas')
  const FIGURAS = [
    // Medicina: estetoscopio
    '<path d="M-9 4 C-9 14 9 14 9 4" fill="none" stroke="#e9eef8" stroke-width="2.2"/><circle cx="0" cy="17" r="3" fill="#e9eef8"/>',
    // Enfermería: gorro con cruz
    '<path d="M-11 -24 L11 -24 L8 -31 L-8 -31 Z" fill="#e9eef8"/><path d="M-1.5 -30 h3 v2 h2 v3 h-2 v2 h-3 v-2 h-2 v-3 h2z" fill="#E53935"/>',
    // Laboratorio: matraz
    '<path d="M14 2 h6 v6 l6 12 h-18 l6 -12z" fill="#e9eef8"/><path d="M10.5 16 h13 l1.5 3 h-16z" fill="#5FD39A"/>',
    // Obstetricia: bebé en brazos
    '<ellipse cx="0" cy="12" rx="11" ry="6" fill="#e9eef8"/><circle cx="-7" cy="9" r="4" fill="#f5d6c0"/>',
    // Administración: portapapeles
    '<rect x="8" y="0" width="13" height="17" rx="1.5" fill="#e9eef8"/><rect x="11" y="-1.5" width="7" height="3" rx="1" fill="#9aa3b4"/><path d="M10.5 6 h8 M10.5 9.5 h8 M10.5 13 h5" stroke="#9aa3b4" stroke-width="1.2"/>',
    // Farmacia: cápsula
    '<g transform="translate(16 8) rotate(-35)"><rect x="-9" y="-3.6" width="18" height="7.2" rx="3.6" fill="#e9eef8"/><path d="M0 -3.6 h5.4 a3.6 3.6 0 0 1 0 7.2 h-5.4z" fill="#FF9A6B"/></g>',
  ]
  const POS = AREAS.map((_, i) => ({ x: 214 + (i % 3) * 136, y: i < 3 ? 236 : 334 }))
  AREAS.forEach((a, i) => {
    const { x, y } = POS[i]
    const g = el('g', { class: 'lz-ventana', 'data-i': i, role: 'button', tabindex: '-1', 'aria-label': `Ventana ${i + 1}: ${a.nombre}` }, ventanas)
    g.innerHTML = `
      <ellipse class="lz-derrame" cx="${x + 52}" cy="${y + 78}" rx="70" ry="16" fill="${a.color}" filter="url(#lz-difuso)"/>
      <rect x="${x - 4}" y="${y - 4}" width="112" height="78" rx="5" fill="#cdd6e6"/>
      <rect x="${x}" y="${y}" width="104" height="70" rx="3" fill="#0f2453"/>
      <rect class="lz-luz" x="${x}" y="${y}" width="104" height="70" rx="3" fill="url(#lz-luz-${i})"/>
      <g class="lz-persona" transform="translate(${x + 52} ${y + 70})">
        <path d="M-22 0 C-22 -16 -14 -22 0 -22 C14 -22 22 -16 22 0Z" fill="#0b1d4a"/>
        <circle cx="0" cy="-32" r="10.5" fill="#0b1d4a"/>
        <g transform="translate(0 -22)">${FIGURAS[i]}</g>
      </g>
      <g class="lz-persianas" stroke="#ffffff" stroke-opacity=".07">${[1, 2, 3, 4, 5, 6].map((k) => `<path d="M${x} ${y + k * 10}h104"/>`).join('')}</g>
      <rect x="${x + 50}" y="${y}" width="4" height="70" fill="#cdd6e6"/>
      <rect x="${x - 7}" y="${y + 70}" width="118" height="6" rx="2" fill="#aab6cc"/>
      <g class="lz-placa"><circle cx="${x + 12}" cy="${y + 12}" r="9" fill="#fff"/><text x="${x + 12}" y="${y + 16.2}" text-anchor="middle" font-family="Nunito,sans-serif" font-weight="900" font-size="12" fill="#0B1D4A">${i + 1}</text></g>
      <rect class="lz-marco-luz" x="${x - 4}" y="${y - 4}" width="112" height="78" rx="5" fill="none" stroke="${a.color}" stroke-width="3"/>`
    const def = el('radialGradient', { id: `lz-luz-${i}`, cx: '50%', cy: '35%', r: '75%' }, $('lz-defs'))
    el('stop', { offset: '0', 'stop-color': '#fff7df' }, def); el('stop', { offset: '.45', 'stop-color': a.color }, def); el('stop', { offset: '1', 'stop-color': a.color, 'stop-opacity': '.65' }, def)
  })

  // ================================================================ Sonido
  let ctx = null, mezcla = null, himno = null
  function audio() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)()
      mezcla = ctx.createGain(); mezcla.gain.value = 0.9
      // Reverberación corta generada (sala amplia)
      const rev = ctx.createConvolver(), n = Math.floor(ctx.sampleRate * 1.8), ir = ctx.createBuffer(2, n, ctx.sampleRate)
      for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let k = 0; k < n; k++) d[k] = (Math.random() * 2 - 1) * (1 - k / n) ** 3 }
      rev.buffer = ir
      const humedo = ctx.createGain(); humedo.gain.value = 0.22
      mezcla.connect(ctx.destination); mezcla.connect(rev).connect(humedo).connect(ctx.destination)
    }
    if (ctx.state === 'suspended') ctx.resume()
    return ctx
  }
  // Marimba: fundamental + parcial agudo que se apaga rápido + golpe de mazo
  function nota(f, dur = 0.9, vol = 0.45, cuando = 0) {
    const c = audio(), t = c.currentTime + cuando
    const g = c.createGain(); g.connect(mezcla)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    for (const [m, a, d] of [[1, 1, dur], [3.98, 0.22, 0.18], [9.9, 0.06, 0.06], [2, 0.12, dur * 0.6]]) {
      const o = c.createOscillator(), og = c.createGain()
      o.type = 'sine'; o.frequency.value = f * m
      og.gain.setValueAtTime(a, t); og.gain.exponentialRampToValueAtTime(0.0001, t + d)
      o.connect(og).connect(g); o.start(t); o.stop(t + dur + 0.05)
    }
  }
  function error() {
    const c = audio(), t = c.currentTime
    for (const f of [196, 185]) {
      const o = c.createOscillator(), g = c.createGain(), fl = c.createBiquadFilter()
      o.type = 'triangle'; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + 0.45)
      fl.type = 'lowpass'; fl.frequency.value = 700
      g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5)
      o.connect(fl).connect(g).connect(mezcla); o.start(t); o.stop(t + 0.55)
    }
  }
  const acorde = () => [440, 554.37, 659.25, 880].forEach((f, k) => nota(f, 1.2, 0.3, k * 0.07))
  let fragmento = null
  async function fragmentoHimno(desde, dur) {
    pararFragmento()
    try {
      if (!himno) himno = fetch('audio/himno.mp3').then((r) => r.arrayBuffer()).then((b) => new Promise((ok, mal) => audio().decodeAudioData(b, ok, mal)))
      const b = await himno, c = audio(), s = c.createBufferSource(), g = c.createGain(), t = c.currentTime
      s.buffer = b; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.95, t + 0.5)
      g.gain.setValueAtTime(0.95, t + dur - 1.2); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
      s.connect(g).connect(ctx.destination); s.start(t, desde, dur); fragmento = s
    } catch { himno = null }
  }
  function pararFragmento() { try { fragmento?.stop() } catch { /* ya */ } fragmento = null }

  // ================================================================ Juego
  let records = {}
  try { records = JSON.parse(localStorage.getItem('sgs-luces') || '{}') } catch { records = {} }
  const guardar = () => { try { localStorage.setItem('sgs-luces', JSON.stringify(records)) } catch { /* nada */ } }
  const j = { modo: 'clasico', vel: 'normal', sec: [], pos: 0, ronda: 1, vidas: 3, fase: 'inicio', repetir: 1, tiempos: [] }
  function limpiar() { j.tiempos.forEach(clearTimeout); j.tiempos = [] }
  const luego = (ms, f) => j.tiempos.push(setTimeout(f, ms))
  function azar() { let n; do n = Math.floor(Math.random() * 6); while (j.sec.length >= 2 && n === j.sec.at(-1) && n === j.sec.at(-2)); return n }

  function encender(i, dur = 0.42, conSonido = true) {
    const g = ventanas.children[i], t = teclas[i]
    g.classList.add('on'); t.classList.add('on')
    if (conSonido) nota(AREAS[i].nota, dur + 0.6)
    clearTimeout(g._apagar)
    g._apagar = setTimeout(() => { g.classList.remove('on'); t.classList.remove('on') }, dur * 1000)
  }
  function mostrar() {
    limpiar(); j.fase = 'mostrando'; j.pos = 0; j.repetir = 1; pintar()
    msj('Mira y escucha…', `${j.sec.length} luces. Atento al orden.`)
    const paso = Math.max(0.34, VELOCIDADES[j.vel].paso - (j.ronda - 1) * 0.025)
    j.sec.forEach((n, k) => luego(700 + k * paso * 1000, () => encender(n, paso * 0.7)))
    luego(700 + j.sec.length * paso * 1000, () => { j.fase = 'turno'; msj('¡Tu turno!', 'Repite las luces en el mismo orden.'); pintar() })
  }
  function empezar() {
    audio(); pararFragmento(); limpiar()
    window.dispatchEvent(new CustomEvent('sgs-sonido', { detail: 'luces' }))
    if (j.modo === 'libre') { j.fase = 'libre'; j.sec = []; msj('Modo libre', 'Toca las ventanas o las teclas 1 a 6 y crea tu propia melodía.'); pintar(); return }
    j.sec = [azar(), azar(), azar()]; j.ronda = 1; j.vidas = j.modo === 'clasico' ? 3 : 1
    mostrar()
  }
  function pulsar(i) {
    if (j.fase === 'mostrando' || j.fase === 'pausa') return
    if (['inicio', 'libre', 'fin', 'gano', 'fallo'].includes(j.fase)) { encender(i); return }
    if (j.fase !== 'turno') return
    encender(i)
    if (j.sec[j.pos] === i) {
      j.pos++; pintar()
      if (j.pos < j.sec.length) return
      rondaSuperada()
    } else fallo(i)
  }
  function rondaSuperada() {
    j.fase = 'pausa'
    const clave = j.modo
    if (j.ronda > (records[clave] || 0)) { records[clave] = j.ronda; guardar() }
    if (j.modo === 'clasico' && j.ronda === RONDAS) return ganar()
    luego(280, acorde)
    if (j.modo === 'clasico' && j.ronda % 3 === 0) {
      msj('¡Desbloqueaste un fragmento del himno!', 'Escúchalo… la siguiente ronda empieza enseguida.')
      fragmentoHimno(j.ronda === 3 ? 95 : 103, 7)
      luego(7800, siguiente)
    } else {
      msj('¡Muy bien!', j.modo === 'infinito' ? `Ronda ${j.ronda} superada. Se suma una luz más.` : 'Se suma una luz más.')
      luego(1300, siguiente)
    }
    pintar()
  }
  function siguiente() { j.ronda++; j.sec.push(azar()); mostrar() }
  function fallo(i) {
    error(); j.vidas--
    const ventana = ventanas.children[i]
    ventana.classList.add('mal'); setTimeout(() => ventana.classList.remove('mal'), 700)
    if (j.vidas > 0) {
      j.fase = 'fallo'
      msj('¡Casi!', `Tocaste ${AREAS[i].nombre} (${i + 1}). Seguía ${AREAS[j.sec[j.pos]].nombre} (${j.sec[j.pos] + 1}).`)
    } else {
      j.fase = 'fin'
      const marca = records[j.modo] || 0
      msj(j.modo === 'infinito' ? (j.ronda > 1 ? `Superaste ${j.ronda - 1} ${j.ronda - 1 === 1 ? 'ronda' : 'rondas'}` : 'Esta vez no pasaste la primera ronda') : 'Se acabaron las vidas',
        `Seguía ${AREAS[j.sec[j.pos]].nombre} (${j.sec[j.pos] + 1}). Tu mejor marca en ${MODOS[j.modo].nombre}: ${marca ? 'ronda ' + marca : 'aún ninguna'}.`)
    }
    pintar(i)
  }
  function ganar() {
    j.fase = 'gano'
    msj('¡Ganaste las 8 rondas!', 'Todo el establecimiento se ilumina con el himno de SIGTRASALUD.')
    fragmentoHimno(95, 16)
    if (!quieto) { for (let v = 0; v < 3; v++) AREAS.forEach((_, i) => luego(400 + (v * 6 + i) * 160, () => encender(i, 0.5, false))); confeti() }
    luego(3800, () => ventanas.querySelectorAll('.lz-ventana').forEach((g) => g.classList.add('on')))
    pintar()
  }
  function repetirMelodia() { if (j.fase === 'turno' && j.repetir > 0) { mostrar(); j.repetir = 0; pintar() } } // una vez por ronda; vuelves a empezar la secuencia
  function confeti() {
    const colores = AREAS.map((a) => a.color).concat('#fff')
    for (let i = 0; i < 90; i++) {
      const e = document.createElement('i'); e.className = 'confeti'
      e.style.left = Math.random() * 100 + 'vw'; e.style.background = colores[i % colores.length]
      e.style.animationDuration = 2 + Math.random() * 2.5 + 's'; e.style.animationDelay = Math.random() * 0.8 + 's'
      document.body.appendChild(e); setTimeout(() => e.remove(), 5500)
    }
  }

  // ================================================================ Interfaz
  const teclado = $('lz-teclas')
  teclado.innerHTML = AREAS.map((a, i) => `<button class="lz-tecla" data-i="${i}" style="--c:${a.color}" aria-label="${i + 1}: ${a.nombre}"><b>${i + 1}</b><small>${a.nombre}</small></button>`).join('')
  const teclas = [...teclado.children]
  function msj(t, s) { $('lz-msj').innerHTML = `<b>${t}</b>${s}` }
  function pintar(mal) {
    const jugando = !['inicio', 'libre', 'fin', 'gano'].includes(j.fase)
    $('lz-ronda').textContent = j.modo === 'libre' ? 'MODO LIBRE' : j.modo === 'clasico' ? `RONDA ${Math.min(j.ronda, RONDAS)} DE ${RONDAS}` : `RONDA ${j.ronda}`
    $('lz-vidas').innerHTML = j.modo === 'libre' ? '' : Array.from({ length: j.modo === 'clasico' ? 3 : 1 }, (_, k) => `<svg viewBox="0 0 20 20" class="${k < j.vidas ? '' : 'off'}" aria-hidden="true"><path d="M7 1h6v6h6v6h-6v6H7v-6H1V7h6z"/></svg>`).join('')
    $('lz-vidas').setAttribute('aria-label', `${j.vidas} ${j.vidas === 1 ? 'vida' : 'vidas'}`)
    $('lz-marca').textContent = records[j.modo] ? `Mejor: ronda ${records[j.modo]}` : ''
    $('lz-fichas').innerHTML = j.modo === 'libre' || j.fase === 'inicio' ? '' : j.sec.map((n, k) => {
      if (k < j.pos) return `<span class="lz-ficha ok" style="--c:${AREAS[n].color}">${n + 1}</span>`
      if (k === j.pos && mal != null) return `<span class="lz-ficha mal">${mal + 1}</span>`
      return '<span class="lz-ficha"></span>'
    }).join('')
    const b = $('lz-btn')
    b.hidden = ['mostrando', 'pausa', 'turno'].includes(j.fase) || j.modo === 'libre' && j.fase === 'libre'
    b.textContent = j.fase === 'fallo' ? 'Repetir la misma melodía' : j.fase === 'fin' || j.fase === 'gano' ? 'Jugar otra vez' : 'Empezar'
    $('lz-escuchar').hidden = j.fase !== 'turno' || j.repetir < 1
    $('lz-ajustes').hidden = jugando || j.fase === 'fallo'
    $('lz-salir').hidden = !(jugando || j.fase === 'fallo' || j.fase === 'libre')
    document.querySelectorAll('[data-lz-modo]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.lzModo === j.modo)))
    document.querySelectorAll('[data-lz-vel]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.lzVel === j.vel)))
    escena.classList.toggle('mostrando', j.fase === 'mostrando')
  }
  function salir() { limpiar(); pararFragmento(); j.fase = 'inicio'; j.sec = []; j.pos = 0; ventanas.querySelectorAll('.lz-ventana').forEach((g) => g.classList.remove('on')); msj('Mira, escucha y repite.', 'Las ventanas se encienden en orden. Repítelas con el panel o tocándolas.'); pintar() }

  $('lz-modos').innerHTML = Object.entries(MODOS).map(([k, m]) => `<button class="lz-seg" data-lz-modo="${k}" aria-pressed="${k === j.modo}"><b>${m.nombre}</b><small>${m.texto}</small></button>`).join('')
  $('lz-vels').innerHTML = Object.entries(VELOCIDADES).map(([k, v]) => `<button class="lz-chip" data-lz-vel="${k}" aria-pressed="${k === j.vel}">${v.nombre}</button>`).join('')
  $('lz-modos').addEventListener('click', (e) => { const b = e.target.closest('[data-lz-modo]'); if (!b) return; j.modo = b.dataset.lzModo; if (j.modo === 'libre') empezar(); else salir() })
  $('lz-vels').addEventListener('click', (e) => { const b = e.target.closest('[data-lz-vel]'); if (b) { j.vel = b.dataset.lzVel; pintar() } })
  $('lz-btn').addEventListener('click', () => { if (j.fase === 'fallo') mostrar(); else empezar() })
  $('lz-escuchar').addEventListener('click', repetirMelodia)
  $('lz-salir').addEventListener('click', () => { if (j.modo === 'libre') j.modo = 'clasico'; salir() })
  teclado.addEventListener('pointerdown', (e) => { const b = e.target.closest('.lz-tecla'); if (b) { e.preventDefault(); pulsar(+b.dataset.i) } })
  teclado.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest('.lz-tecla')) { e.preventDefault(); pulsar(+e.target.dataset.i) } })
  ventanas.addEventListener('pointerdown', (e) => { const g = e.target.closest('.lz-ventana'); if (g) { e.preventDefault(); pulsar(+g.dataset.i) } })
  salir()

  window.LucesJuego = {
    tecla(e) {
      const n = '123456'.indexOf(e.key)
      if (n >= 0) { if (!e.repeat) pulsar(n); return true }
      if (e.key === 'Enter' && !$('lz-btn').hidden) { $('lz-btn').click(); return true }
      if ((e.key === 'r' || e.key === 'R') && j.fase === 'turno') { repetirMelodia(); return true }
      return false
    },
    parar() { if (j.fase !== 'inicio') salir() },
    _estado: () => ({ ...j }),
  }
  window.addEventListener('sgs-sonido', (e) => { if (e.detail !== 'luces') { pararFragmento(); if (!['inicio', 'libre'].includes(j.fase)) salir() } })
})()
