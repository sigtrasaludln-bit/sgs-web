/*
 * «¿Puedo afiliarme?»: los 3 requisitos se responden en cualquier orden y, a la derecha, se va llenando
 * un carnet del sindicato. Al completar todo cae el sello «¡Puedes afiliarte!» (o «Falta 1 requisito»).
 * Las respuestas no se guardan ni se envían: todo pasa en el navegador.
 */
import { useQuery } from '@tanstack/react-query'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { Link } from 'react-router'
import { limitar } from '../animaciones'
import { SITIO } from '../contenido'
import { establecimientosPublicos } from '../publico'
import CarnetAfiliado from './CarnetAfiliado'
import { CONDICIONES, DOCUMENTOS, ESTABLECIMIENTOS_RESPALDO, MENSAJES_NO, normalizar } from './datos'

/** undefined = sin responder · '' = no cumple · texto = lo que se escribe en el carnet */
type Respuesta = string | undefined
const estado = (v: Respuesta) => (v === undefined ? '' : v ? 'ok' : 'mal')

function Requisito({ n, titulo, ayuda, valor, mensaje, children }: { n: number; titulo: string; ayuda: string; valor: Respuesta; mensaje: string; children: ReactNode }) {
  return (
    <div className={`va-req ${estado(valor)}`}>
      <span className="va-num" aria-hidden>{n}</span>
      <div className="min-w-0">
        <h3>{titulo}</h3>
        <p>{ayuda}</p>
        {children}
        {valor === '' && <p className="va-msg" role="status">{mensaje}</p>}
      </div>
    </div>
  )
}

function Opciones({ opciones, valor, alElegir, etiqueta }: { opciones: { valor: string; texto: string }[]; valor: Respuesta; alElegir: (v: string) => void; etiqueta: string }) {
  return (
    <div className="va-botones" role="group" aria-label={etiqueta}>
      {opciones.map((o) => (
        <button key={o.texto} type="button" className={`va-chip ${o.valor ? '' : 'no'}`} aria-pressed={valor !== undefined && valor === o.valor} onClick={() => alElegir(o.valor)}>{o.texto}</button>
      ))}
    </div>
  )
}

/** Buscador de establecimientos con lista desplegable (mouse, flechas y Enter). */
function Buscador({ lista, valor, alElegir }: { lista: string[]; valor: Respuesta; alElegir: (v: string) => void }) {
  const id = useId()
  const [texto, setTexto] = useState(valor ?? '')
  const [abierto, setAbierto] = useState(false)
  const [activo, setActivo] = useState(0)
  const t = normalizar(texto.trim())
  const hallados = lista.filter((e) => !t || normalizar(e).includes(t))

  function elegir(e: string) { setTexto(e); setAbierto(false); alElegir(e) }
  function teclas(e: KeyboardEvent<HTMLInputElement>) {
    if (!abierto || !hallados.length) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      setActivo((a) => (a + (e.key === 'ArrowDown' ? 1 : -1) + hallados.length) % hallados.length)
    } else if (e.key === 'Enter') { e.preventDefault(); elegir(hallados[Math.min(activo, hallados.length - 1)]) } else if (e.key === 'Escape') setAbierto(false)
  }
  const resaltar = (e: string) => {
    if (!t) return e
    const k = normalizar(e).indexOf(t)
    return <>{e.slice(0, k)}<mark>{e.slice(k, k + t.length)}</mark>{e.slice(k + t.length)}</>
  }

  return (
    <div className="va-combo">
      <input type="search" value={texto} placeholder="Escribe el nombre de tu establecimiento" autoComplete="off" role="combobox"
        aria-label="Busca tu establecimiento" aria-expanded={abierto} aria-controls={id} aria-activedescendant={abierto && hallados.length ? `${id}-${activo}` : undefined}
        onFocus={() => setAbierto(true)} onBlur={() => setTimeout(() => setAbierto(false), 120)} onKeyDown={teclas}
        onChange={(e) => { setTexto(e.target.value); setActivo(0); setAbierto(true) }} />
      {abierto && (
        <div className="va-sug" id={id} role="listbox">
          {hallados.length ? hallados.map((e, i) => (
            <button key={e} id={`${id}-${i}`} type="button" role="option" aria-selected={i === activo} className={i === activo ? 'act' : ''}
              onMouseDown={(ev) => { ev.preventDefault(); elegir(e) }}>{resaltar(e)}</button>
          )) : <p>Sin coincidencias. Si no está, usa «No está en la lista».</p>}
        </div>
      )}
    </div>
  )
}

/** Cifra que sube desde 0 al aparecer en pantalla. */
function Cifra({ total, quieto }: { total: number; quieto: boolean }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el || quieto) return
    let id = 0
    const obs = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      obs.disconnect()
      const t0 = performance.now()
      const paso = (t: number) => {
        const q = limitar((t - t0) / 1600)
        el.textContent = Math.round(total * (1 - Math.pow(1 - q, 3))).toLocaleString('es-PE')
        if (q < 1) id = requestAnimationFrame(paso)
      }
      id = requestAnimationFrame(paso)
    }, { threshold: 0.5 })
    obs.observe(el)
    return () => { obs.disconnect(); cancelAnimationFrame(id) }
  }, [total, quieto])
  return <b ref={ref}>{total.toLocaleString('es-PE')}</b>
}

function Contactar() {
  const { whatsapp, correo } = SITIO.contacto
  if (whatsapp) return <a className="va-btn pri boton-wa" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent('Hola, tengo una consulta sobre la afiliación al sindicato.')}`} target="_blank" rel="noopener noreferrer">Escríbenos por WhatsApp</a>
  if (correo) return <a className="va-btn pri" href={`mailto:${correo}?subject=${encodeURIComponent('Consulta sobre la afiliación')}`}>Escríbenos por correo</a>
  return <p className="va-nota">Acércate a la Secretaría General o al delegado de tu establecimiento.</p>
}

export default function VerificadorAfiliacion({ total, quieto }: { total: number; quieto: boolean }) {
  const catalogo = useQuery({ queryKey: ['publico-establecimientos'], queryFn: establecimientosPublicos, retry: false, staleTime: 3_600_000 })
  const lista = catalogo.data?.length ? catalogo.data : ESTABLECIMIENTOS_RESPALDO
  const [condicion, setCondicion] = useState<Respuesta>()
  const [eess, setEess] = useState<Respuesta>()
  const [documento, setDocumento] = useState<Respuesta>()

  const respuestas = [condicion, eess, documento]
  const cumplidos = respuestas.filter((r) => r).length
  const respondidos = respuestas.filter((r) => r !== undefined).length
  const apto = cumplidos === 3
  const hoja = SITIO.afiliacion.formulario
  // Avance por requisito (se usa mientras responde y cuando no cumple todo)
  const avance = (
    <ol className="va-avance">
      {([['Condición laboral', 'Nombrado o CAS', condicion, 'Solo nombrados y CAS'], ['Establecimiento', 'De la DIRIS Lima Norte', eess, 'No está en la DIRIS Lima Norte'], ['Documento', 'DNI o Carnet de Extranjería', documento, 'Necesitas tu documento vigente']] as const).map(([titulo, pista, r, falta], i) => (
        <li key={titulo} className={r ? 'si' : r === '' ? 'no' : ''}>
          <span className="va-avance-n" aria-hidden>{r ? '✓' : r === '' ? '!' : i + 1}</span>
          <span><b>{titulo}</b><small>{r || (r === '' ? falta : pista)}</small></span>
        </li>
      ))}
    </ol>
  )

  return (
    <>
      <p className="mt-3 max-w-2xl text-slate-600 noche:text-[#A9BCD6]">
        Responde los tres requisitos y mira cómo se arma tu carnet. ¿Ya eres afiliado?{' '}
        <Link to="/consulta" className="font-bold text-marca-700 underline-offset-2 hover:underline noche:text-[#7DB8F2]">Revisa tus aportes y tu Presente Navideño →</Link>
      </p>

      <div className="va-grid">
        <div className="grid gap-3.5">
          <Requisito n={1} titulo="Soy nombrado o CAS" ayuda="Tu condición laboral está en tu contrato o en tu boleta." valor={condicion} mensaje={MENSAJES_NO.condicion}>
            <Opciones etiqueta="Condición laboral" opciones={CONDICIONES} valor={condicion} alElegir={setCondicion} />
          </Requisito>
          <Requisito n={2} titulo="Trabajo en un EESS de la DIRIS Lima Norte" ayuda="Busca tu establecimiento: «Ancón», «Luzmila», «Carabayllo»…" valor={eess} mensaje={MENSAJES_NO.establecimiento}>
            <Buscador key={eess === '' ? 'vacio' : 'buscar'} lista={lista} valor={eess} alElegir={setEess} />
            <div className="va-botones">
              <button type="button" className="va-chip no" aria-pressed={eess === ''} onClick={() => setEess('')}>No está en la lista</button>
            </div>
          </Requisito>
          <Requisito n={3} titulo="Tengo mi DNI o Carnet de Extranjería" ayuda="Vigente: lo necesitas para tu ficha de afiliación." valor={documento} mensaje={MENSAJES_NO.documento}>
            <Opciones etiqueta="Documento de identidad" opciones={DOCUMENTOS} valor={documento} alElegir={setDocumento} />
          </Requisito>

          <div className="va-mano">
            <h4>Ten esto a la mano</h4>
            <div className="va-fichas">
              <div><span aria-hidden><svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="2" /><circle cx="9" cy="11" r="2" /><path d="M15 10h3M15 14h3M6 16c.5-1.5 1.7-2 3-2s2.5.5 3 2" /></svg></span><b>DNI o CE</b><small>vigente</small></div>
              <div><span aria-hidden><svg viewBox="0 0 24 24"><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18" /></svg></span><b>Tu cargo</b><small>y condición</small></div>
              <div><span aria-hidden><svg viewBox="0 0 24 24"><path d="M4 21V8l8-5 8 5v13" /><path d="M10 21v-5h4v5M12 8v4M10 10h4" /></svg></span><b>Tu EESS</b><small>donde trabajas</small></div>
              <div><span aria-hidden><svg viewBox="0 0 24 24"><path d="M12 11c0 3-1 6-3 8M8 6a6 6 0 0 1 10 4c0 2-.3 4-1 6M5 9a8 8 0 0 1 1.5-3M12 11a2 2 0 0 0-4 0c0 2-.5 4-1.5 5.5M16 11c0 1.5-.2 3-.6 4.5" /></svg></span><b>Firma y huella</b><small>en la ficha</small></div>
            </div>
          </div>
        </div>

        <aside className="va-lado">
          <CarnetAfiliado condicion={condicion} eess={eess} documento={documento} />
          <div className="va-medidor"><div><i style={{ width: `${(cumplidos / 3) * 100}%` }} /></div><b>{cumplidos} de 3</b></div>
          {/* Cifras compactas bajo la barra: así la columna cierra a la altura de «Ten esto a la mano» */}
          <p className="va-cifras">
            {total > 0 && <><span><Cifra total={total} quieto={quieto} /> afiliados</span><i aria-hidden>·</i></>}
            <span><b>S/ 12</b> al mes por planilla <small>(incluye S/ 2 del Presente)</small></span>
          </p>

          <div className="va-final" aria-live="polite">
            {apto ? (
              <>
                <span className="va-apto" aria-hidden><i>✓</i> Puedes afiliarte</span>
                <h4>¡Cumples los tres requisitos!</h4>
                {/* Resumen de lo que respondió: confirma que el carnet quedó con sus datos */}
                <ul className="va-resumen" aria-label="Tus respuestas">
                  {[condicion, eess, documento].map((r) => <li key={r}><span aria-hidden>✓</span>{r}</li>)}
                </ul>
                <p>Llena tu hoja de afiliación y autoriza tu cuota: toma unos 5 minutos.</p>
                <div className="va-acciones">
                  {hoja ? <a className="va-btn oro" href={hoja} target="_blank" rel="noopener noreferrer">Abrir la hoja de afiliación →</a>
                    : <span className="va-btn oro" aria-disabled>Hoja de afiliación: muy pronto</span>}
                  <a className="va-btn sec" href="#pasos">Ver los 4 pasos</a>
                </div>
                {/* Antes de enviar: recordatorio sutil de los pasos y de la renuncia si viene de otro sindicato */}
                <ul className="va-antes">
                  <li><span className="va-antes-ico ok" aria-hidden>✓</span><span>Revisa los <a href="#pasos">4 pasos</a> para no olvidar ningún documento.</span></li>
                  <li><span className="va-antes-ico" aria-hidden>⇄</span><span>Si vienes de otro sindicato, <Link to="/afiliacion/renuncia">renuncia primero</Link> para evitar el doble descuento.</span></li>
                </ul>
              </>
            ) : respondidos === 3 ? (
              <>
                <span className="va-apto va-revisar" aria-hidden><i>!</i> Revisemos tu caso</span>
                <h4>Por ahora no cumples todo</h4>
                <p>Lo marcado en dorado no cumple. Si crees que tu caso es distinto, escríbenos y lo revisamos contigo.</p>
                {avance}
                <div className="va-acciones"><Contactar /></div>
                <p className="va-privado">¿Te equivocaste? Cambia tu respuesta en la izquierda y se actualiza al instante.</p>
              </>
            ) : (
              <>
                <h4>{respondidos ? `Vas ${respondidos} de 3` : 'Completa los tres requisitos'}</h4>
                <p>Toma menos de un minuto: tu carnet se va armando con cada respuesta.</p>
                {/* Avance de cada requisito: llena el recuadro mientras la persona responde */}
                {avance}
                <p className="va-privado"><span aria-hidden>🔒</span> No guardamos ni enviamos tus respuestas.</p>
              </>
            )}
          </div>

        </aside>
      </div>
    </>
  )
}
