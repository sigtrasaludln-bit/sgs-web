/*
 * Tornamesa SIGTRASALUD · DJ Edition
 *
 * Partes:
 *   DISCOS    las tres canciones con su etiqueta, color y audio (audio/*.mp3)
 *   Motor     Web Audio: reproducción con arranque y freno progresivos, velocidad 33⅓/45, volumen
 *   Scratch   el disco se rasca con el mouse o el dedo: cada cuadro suena el tramo de audio recorrido,
 *             hacia adelante o al revés, a la velocidad de la mano (modo SLIP opcional)
 *   Brazo     geometría real: el brazo gira sobre su pivote y la aguja recorre el disco según el avance
 *   Interfaz  botones físicos, pantalla, selector de discos, teclado
 */
(() => {
  'use strict'
  const $ = (id) => document.getElementById(id)
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches
  const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`

  const DISCOS = [
    { id: 'himno', titulo: 'Himno de SIGTRASALUD', corto: 'Himno', audio: 'audio/himno.mp3', etiqueta: 'etq-himno', acento: '#F7D154' },
    { id: 'marcha', titulo: 'Marcha SIGTRASALUD', corto: 'Marcha', audio: 'audio/marcha.mp3', etiqueta: 'etq-marcha', acento: '#FF4D4D' },
    { id: 'gallo', titulo: 'Gallo de Oro SIGTRASALUD', corto: 'Gallo de Oro', audio: 'audio/gallo.mp3', etiqueta: 'etq-gallo', acento: '#FF9A2E' },
  ]
  const SEG_VUELTA = 1.8 // segundos de audio por vuelta (33⅓ rpm; a 45 el disco gira y suena más rápido)
  const deck = $('dj-deck'), disco = $('dj-disco'), giro = $('dj-giro'), puntos = $('dj-puntos')

  // ---------------------------------------------------------------- Motor de audio
  let ctx = null, salida = null, analizador = null, datosNivel = null
  function contexto() {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' })
      salida = ctx.createGain(); salida.gain.value = +$('dj-vol').value
      analizador = ctx.createAnalyser(); analizador.fftSize = 512; datosNivel = new Uint8Array(analizador.frequencyBinCount)
      salida.connect(analizador).connect(ctx.destination)
    }
    if (ctx.state === 'suspended') ctx.resume()
    return ctx
  }
  const cache = new Map()
  function cargar(d) {
    if (!cache.has(d.id)) {
      const p = fetch(d.audio).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer() })
        .then((b) => new Promise((ok, mal) => contexto().decodeAudioData(b, ok, mal)))
      p.catch(() => cache.delete(d.id))
      cache.set(d.id, p)
    }
    return cache.get(d.id)
  }

  const est = {
    idx: 0, buf: null, pos: 0, vel: 0, motor: false, rpm: 33, angulo: 0,
    fuente: null, agarrado: false, cambiando: false, error: false, cargando: false,
    slip: false, sens: 1, continuo: false, fantasma: 0, brazo: 0, brazoObjetivo: 0, demo: null,
  }
  const factor = () => (est.rpm === 45 ? 1.35 : 1)
  function pararFuente() { try { est.fuente?.stop() } catch { /* ya */ } est.fuente = null }
  function arrancarFuente() {
    pararFuente()
    if (!est.buf || est.pos >= est.buf.duration - 0.05) return
    const f = contexto().createBufferSource()
    f.buffer = est.buf; f.playbackRate.value = Math.max(0.01, est.vel * factor())
    f.connect(salida); f.start(0, Math.max(0, est.pos)); est.fuente = f
  }

  // ---------------------------------------------------------------- Scratch: granos de audio contiguos
  let siguienteGrano = 0
  function grano(delta, dt) {
    const b = est.buf
    if (!b) return
    const c = contexto(), sr = b.sampleRate
    if (Math.abs(delta) < 0.0012) { siguienteGrano = 0; return } // mano quieta: el disco no suena
    const desde = delta > 0 ? est.pos - delta : est.pos
    const ini = Math.max(0, Math.floor(desde * sr)), n = Math.min(Math.floor(Math.abs(delta) * sr), b.length - ini)
    if (n < 24) return
    const g = c.createBuffer(b.numberOfChannels, n, sr), borde = Math.min(96, n >> 2)
    for (let ch = 0; ch < b.numberOfChannels; ch++) {
      const o = b.getChannelData(ch).subarray(ini, ini + n), d = g.getChannelData(ch)
      for (let k = 0; k < n; k++) {
        let v = delta > 0 ? o[k] : o[n - 1 - k]
        if (k < borde) v *= k / borde; else if (k > n - borde) v *= (n - k) / borde
        d[k] = v
      }
    }
    const tasa = Math.min(4, Math.max(0.05, Math.abs(delta) / dt))
    const s = c.createBufferSource(), filtro = c.createBiquadFilter()
    s.buffer = g; s.playbackRate.value = tasa
    filtro.type = 'lowpass'; filtro.frequency.value = 1800 + 9000 * Math.min(1, tasa) // la mano lenta suena más opaca
    s.connect(filtro).connect(salida)
    const ahora = c.currentTime + 0.008
    if (!siguienteGrano || siguienteGrano < ahora || siguienteGrano > ahora + 0.1) siguienteGrano = ahora
    s.start(siguienteGrano); siguienteGrano += n / sr / tasa
  }

  // ---------------------------------------------------------------- Brazo fonocaptor (unidades del dibujo 100×70)
  const PIVOTE = [84, 14], LARGO = 47, CENTRO = [40, 36], R_VINILO = 29.45
  const aguja = (a) => { const r = (a * Math.PI) / 180; return [PIVOTE[0] - LARGO * Math.sin(r), PIVOTE[1] + LARGO * Math.cos(r)] }
  const distancia = (a) => { const [x, y] = aguja(a); return Math.hypot(x - CENTRO[0], y - CENTRO[1]) }
  function anguloPara(radio) { let lo = 5, hi = 60; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (distancia(m) > radio) lo = m; else hi = m } return (lo + hi) / 2 }
  const A_FUERA = anguloPara(R_VINILO * 0.95), A_DENTRO = anguloPara(R_VINILO * 0.41)
  const brazo = $('dj-brazo'), sombra = $('dj-brazo-sombra')
  function objetivoBrazo() {
    if (est.cambiando || (!est.motor && !est.agarrado && est.pos === 0)) return 0
    const p = est.buf ? Math.min(1, est.pos / est.buf.duration) : 0
    return A_FUERA + (A_DENTRO - A_FUERA) * p
  }
  function dibujarBrazo(dt) {
    est.brazoObjetivo = objetivoBrazo()
    const dif = est.brazoObjetivo - est.brazo
    est.brazo += Math.abs(dif) < 0.02 ? dif : dif * Math.min(1, dt * (Math.abs(dif) > 3 ? 3.2 : 12))
    const enDisco = est.brazo > A_FUERA - 1.5
    const t = `rotate(${est.brazo.toFixed(3)} ${PIVOTE[0]} ${PIVOTE[1]})`
    brazo.setAttribute('transform', t)
    // Sombra: más cerca cuando la aguja apoya en el disco
    sombra.setAttribute('transform', `translate(${enDisco ? '0.9 1.3' : '2.4 3.4'}) ${t}`)
    sombra.style.opacity = enDisco ? 0.55 : 0.3
  }

  // ---------------------------------------------------------------- Bucle de animación
  let raf = 0, ultimo = 0
  function bucle(tms) {
    raf = requestAnimationFrame(bucle)
    const dt = Math.min(0.05, (tms - ultimo) / 1000); ultimo = tms
    if (est.agarrado || est.demo) {
      let d
      if (est.demo) { // «baby scratch» automático: adelante y atrás dos veces por segundo
        const t = (tms - est.demo.inicio) / 1000
        if (t > 1.8) { soltar(); est.demo = null; d = 0 } else d = Math.cos(t * Math.PI * 4) * Math.PI * 4 * 0.11 * dt * SEG_VUELTA
      } else { d = mano.delta / (2 * Math.PI) * SEG_VUELTA * est.sens; mano.delta = 0 }
      const max = est.buf ? est.buf.duration - 0.05 : 0
      const nueva = Math.max(0, Math.min(max, est.pos + d)), real = nueva - est.pos
      est.pos = nueva
      grano(real, Math.max(dt, 0.012))
      est.angulo += (real / SEG_VUELTA) * 360
      if (est.motor) est.fantasma += dt * factor()
    } else {
      const meta = est.motor ? 1 : 0
      const k = meta > est.vel ? 6 : 2.6 // arranque rápido, freno progresivo
      est.vel += (meta - est.vel) * Math.min(1, dt * k)
      if (Math.abs(meta - est.vel) < 0.002) est.vel = meta
      if (est.fuente) est.fuente.playbackRate.value = Math.max(0.01, est.vel * factor())
      if (!est.motor && est.vel < 0.015) { est.vel = 0; pararFuente() }
      est.pos += dt * est.vel * factor()
      est.angulo += dt * est.vel * (est.rpm / 60) * 360 * (est.rpm === 45 ? 1 : 1)
      if (est.buf && est.pos >= est.buf.duration - 0.06 && est.motor) terminarCancion()
    }
    giro.style.transform = `rotate(${est.angulo % 360}deg)`
    puntos.style.transform = `rotate(${est.angulo % 360}deg)`
    dibujarBrazo(dt)
    pintarAvance()
    // Nivel del audio → luces LED, vúmetro y resplandor
    let nivel = 0
    if (analizador) { analizador.getByteFrequencyData(datosNivel); let s = 0; for (let i = 2; i < 60; i++) s += datosNivel[i]; nivel = s / (58 * 255) }
    deck.style.setProperty('--nivel', nivel.toFixed(3))
    const encendidos = Math.round(Math.min(1, nivel * 2.2) * 12)
    vu.forEach((e, i) => e.classList.toggle('on', i < encendidos))
    if (!est.motor && est.vel === 0 && !est.agarrado && !est.demo && Math.abs(est.brazoObjetivo - est.brazo) < 0.03 && nivel < 0.01) { cancelAnimationFrame(raf); raf = 0 }
  }
  function despertar() { if (!raf) { ultimo = performance.now(); raf = requestAnimationFrame(bucle) } }

  // ---------------------------------------------------------------- Acciones
  async function asegurarAudio() {
    if (est.buf) return true
    const d = DISCOS[est.idx]
    est.cargando = true; estado()
    try { est.buf = await cargar(d); est.error = false; $('dj-total').textContent = mmss(est.buf.duration); return true }
    catch { est.error = true; return false }
    finally { est.cargando = false; estado() }
  }
  async function reproducir() {
    if (est.cambiando) return
    contexto()
    window.dispatchEvent(new CustomEvent('sgs-sonido', { detail: 'tornamesa' }))
    if (!(await asegurarAudio())) return
    if (est.pos >= est.buf.duration - 0.1) est.pos = 0
    est.motor = true; est.vel = Math.max(est.vel, 0.04)
    arrancarFuente(); estado(); despertar()
  }
  function pausar(inmediato) {
    if (!est.motor && !inmediato) return
    est.motor = false
    if (inmediato) { est.vel = 0; pararFuente() }
    estado(); despertar()
  }
  function alternar() { est.motor ? pausar() : reproducir() }
  function terminarCancion() {
    est.motor = false; est.vel = 0; pararFuente(); est.pos = 0
    estado()
    if (est.continuo) cambiar(est.idx + 1, true)
  }
  // Cambio de disco: se detiene, el brazo vuelve, el disco sale, entra el nuevo y queda listo
  async function cambiar(i, tocar = est.continuo && est.motor) {
    if (est.cambiando) return
    const nuevo = (i + DISCOS.length) % DISCOS.length
    est.cambiando = true; est.motor = false; estado(); despertar()
    await espera(est.vel > 0.05 ? 450 : 120)
    pararFuente(); est.vel = 0
    await espera(quieto ? 0 : 450) // el brazo regresa a su soporte
    if (!quieto) { disco.classList.add('sale'); await espera(380) }
    est.idx = nuevo; est.buf = null; est.pos = 0; est.angulo = 0; est.error = false
    pintarDisco()
    if (!quieto) { disco.classList.remove('sale'); disco.classList.add('entra'); void disco.offsetWidth; disco.classList.remove('entra'); await espera(480) }
    est.cambiando = false
    const ok = await asegurarAudio()
    estado()
    if (ok && tocar) reproducir()
  }
  const espera = (ms) => new Promise((r) => setTimeout(r, ms))
  function buscar(p) {
    if (!est.buf) return
    est.pos = Math.max(0, Math.min(est.buf.duration - 0.1, p * est.buf.duration))
    if (est.fuente) arrancarFuente()
    despertar()
  }

  // ---------------------------------------------------------------- Rascar con mouse o dedo
  const mano = { delta: 0, ang: 0, id: null }
  function anguloEn(e) { const r = disco.getBoundingClientRect(); return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) }
  function dentroDelDisco(e) { const r = disco.getBoundingClientRect(); return Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) <= r.width / 2 }
  disco.addEventListener('pointerdown', async (e) => {
    if (est.cambiando || !dentroDelDisco(e)) return
    e.preventDefault()
    contexto()
    disco.setPointerCapture(e.pointerId); mano.id = e.pointerId; mano.ang = anguloEn(e); mano.delta = 0
    est.agarrado = true; est.fantasma = est.pos; pararFuente(); siguienteGrano = 0
    deck.classList.add('rascando'); estado(); despertar()
    if (!est.buf) { await asegurarAudio(); est.fantasma = est.pos }
  })
  disco.addEventListener('pointermove', (e) => {
    if (!est.agarrado || e.pointerId !== mano.id) return
    const a = anguloEn(e); let d = a - mano.ang
    if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI
    mano.ang = a; mano.delta += d
  })
  function soltar() {
    if (!est.agarrado && !est.demo) return
    est.agarrado = false; mano.id = null; deck.classList.remove('rascando')
    if (est.slip && est.motor) est.pos = Math.min(est.fantasma, est.buf ? est.buf.duration - 0.1 : 0)
    if (est.motor) { est.vel = 0.75; arrancarFuente() }
    estado(); despertar()
  }
  disco.addEventListener('pointerup', (e) => { if (e.pointerId === mano.id) soltar() })
  disco.addEventListener('pointercancel', (e) => { if (e.pointerId === mano.id) soltar() })

  // ---------------------------------------------------------------- Interfaz
  const vu = [...$('dj-vu').children]
  function pintarDisco() {
    const d = DISCOS[est.idx]
    $('dj-etq-use').setAttribute('href', '#' + d.etiqueta)
    deck.style.setProperty('--acento', d.acento)
    $('dj-pista').textContent = `PISTA ${String(est.idx + 1).padStart(2, '0')}/${String(DISCOS.length).padStart(2, '0')}`
    $('dj-titulo').textContent = d.titulo.toUpperCase()
    $('dj-nombre').textContent = d.titulo
    $('dj-total').textContent = est.buf ? mmss(est.buf.duration) : '–:––'
    document.querySelectorAll('.dj-funda').forEach((b) => b.setAttribute('aria-pressed', String(+b.dataset.i === est.idx)))
    disco.setAttribute('aria-label', `Disco «${d.titulo}». Arrástralo para rascarlo.`)
  }
  function estado() {
    const t = est.error ? ['ERROR AL CARGAR EL AUDIO', 'error'] : est.cargando ? ['CARGANDO…', 'carga'] : est.cambiando ? ['CAMBIANDO DE DISCO', 'carga']
      : est.agarrado || est.demo ? ['RASCANDO', 'rasca'] : est.motor ? ['REPRODUCIENDO', 'play'] : est.pos > 0 ? ['EN PAUSA', 'pausa'] : est.buf ? ['LISTO · PULSA PLAY', 'listo'] : ['DETENIDO', 'listo']
    $('dj-estado').textContent = t[0]; $('dj-estado').dataset.t = t[1]
    deck.dataset.estado = t[1]
    const sonando = est.motor
    for (const id of ['dj-play', 'dj-start']) { const b = $(id); b.setAttribute('aria-pressed', String(sonando)); b.setAttribute('aria-label', sonando ? 'Pausar' : 'Reproducir') }
    $('dj-play-ico').innerHTML = sonando ? '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>' : '<path d="M7 4v16l13-8z"/>'
    $('dj-reintentar').hidden = !est.error
  }
  let avancePrevio = -1
  function pintarAvance() {
    if (!est.buf) return
    const p = Math.round((est.pos / est.buf.duration) * 1000)
    if (p === avancePrevio) return
    avancePrevio = p
    $('dj-ya').textContent = mmss(est.pos)
    if (document.activeElement !== $('dj-avance')) $('dj-avance').value = p
    $('dj-avance').style.setProperty('--p', p / 10 + '%')
  }
  // Selector de discos (fundas)
  $('dj-cajon').innerHTML = DISCOS.map((d, i) => `<button class="dj-funda" data-i="${i}" aria-pressed="${i === 0}" style="--acento:${d.acento}">
    <svg viewBox="-100 -100 200 200" aria-hidden="true"><use href="#${d.etiqueta}" x="-100" y="-100" width="200" height="200"/></svg><span><small>PISTA ${String(i + 1).padStart(2, '0')}</small>${d.corto}</span></button>`).join('')
  $('dj-cajon').addEventListener('click', (e) => { const b = e.target.closest('.dj-funda'); if (b && +b.dataset.i !== est.idx) cambiar(+b.dataset.i, est.continuo) })
  $('dj-play').addEventListener('click', alternar)
  $('dj-start').addEventListener('click', alternar)
  $('dj-ant').addEventListener('click', () => cambiar(est.idx - 1))
  $('dj-sig').addEventListener('click', () => cambiar(est.idx + 1))
  $('dj-reintentar').addEventListener('click', () => { est.error = false; asegurarAudio() })
  $('dj-avance').addEventListener('input', (e) => buscar(e.target.value / 1000))
  $('dj-vol').addEventListener('input', (e) => { if (salida) salida.gain.value = +e.target.value; $('dj-vol-v').textContent = Math.round(e.target.value * 100) + '%' })
  document.querySelectorAll('[data-dj-rpm]').forEach((b) => b.addEventListener('click', () => {
    est.rpm = +b.dataset.djRpm
    document.querySelectorAll('[data-dj-rpm]').forEach((x) => x.setAttribute('aria-pressed', String(+x.dataset.djRpm === est.rpm)))
    $('dj-rpm-lcd').textContent = est.rpm === 45 ? '45 RPM' : '33⅓ RPM'
  }))
  $('dj-slip').addEventListener('click', (e) => { est.slip = !est.slip; e.currentTarget.setAttribute('aria-pressed', String(est.slip)) })
  $('dj-continuo').addEventListener('click', (e) => { est.continuo = !est.continuo; e.currentTarget.setAttribute('aria-pressed', String(est.continuo)) })
  $('dj-sens').addEventListener('input', (e) => { est.sens = +e.target.value; $('dj-sens-v').textContent = est.sens.toFixed(1) + 'x' })
  $('dj-baby').addEventListener('click', async () => {
    if (est.cambiando || est.agarrado) return
    contexto()
    if (!(await asegurarAudio())) return
    est.demo = { inicio: performance.now() }; est.fantasma = est.pos; pararFuente(); siguienteGrano = 0
    deck.classList.add('rascando'); estado(); despertar()
  })

  pintarDisco(); estado(); dibujarBrazo(1)

  window.Tornamesa = {
    pausar(inmediato) { pausar(inmediato) },
    tecla(e) {
      if (e.code === 'Space') { alternar(); return true }
      if (e.key === 'ArrowRight') { cambiar(est.idx + 1); return true }
      if (e.key === 'ArrowLeft') { cambiar(est.idx - 1); return true }
      if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
        const v = $('dj-vol'); v.value = Math.max(0, Math.min(1, +v.value + (e.key === 'ArrowUp' ? 0.05 : -0.05))); v.dispatchEvent(new Event('input')); return true
      }
      return false
    },
    _estado: () => ({ ...est, buf: !!est.buf, fuente: !!est.fuente, A_FUERA, A_DENTRO }),
  }
  window.addEventListener('sgs-sonido', (e) => { if (e.detail !== 'tornamesa') pausar(true) })
})()
