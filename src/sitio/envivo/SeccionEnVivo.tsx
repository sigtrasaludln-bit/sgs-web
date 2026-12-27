/**
 * Opción B: sección «En vivo» bajo la portada.
 * Programada: cuenta regresiva · En vivo: el video de YouTube · Terminada: las grabaciones.
 * Sin nada que mostrar, la sección no aparece.
 * `datos` + `vista`: el panel la usa como vista previa (sin reproducción automática).
 */
import { useState, type SyntheticEvent } from 'react'
import { claseBrillo } from '../brilloClases'
import {
  faltan, fechaTransmision, miniatura, resolver, urlEmbed, urlWhatsApp, urlYoutube, useReloj, useTransmisiones,
  type Transmision, type TransmisionesPublicas,
} from './datos'

/** Si la miniatura no carga, se oculta (queda el fondo) en vez de mostrar el ícono de imagen rota. */
const ocultar = (e: SyntheticEvent<HTMLImageElement>) => { e.currentTarget.style.visibility = 'hidden' }

/** Grabación: miniatura con botón; el reproductor de YouTube se carga solo al pulsar (la página no se pone lenta). */
function Grabacion({ t, vista }: { t: Transmision; vista: boolean }) {
  const [abierta, setAbierta] = useState<number | null>(null)
  if (abierta === t.id) {
    return <iframe title={`Grabación: ${t.titulo}`} className="ev-video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin" src={urlEmbed(t.videoYoutube, !vista)} />
  }
  return (
    <button type="button" className="ev-video ev-miniatura" onClick={() => setAbierta(t.id)} aria-label={`Ver la grabación: ${t.titulo}`}>
      <img src={miniatura(t.videoYoutube)} alt="" loading="lazy" onError={ocultar} />
      <span className="ev-play" aria-hidden />
    </button>
  )
}

function Contador({ ms }: { ms: number }) {
  const f = faltan(ms)
  const partes: [number, string][] = f.dias > 0 ? [[f.dias, f.dias === 1 ? 'día' : 'días'], [f.horas, 'horas'], [f.minutos, 'min']]
    : [[f.horas, 'horas'], [f.minutos, 'min'], [f.segundos, 'seg']]
  return (
    <div className="ev-cuenta" role="timer" aria-label={`Faltan ${partes.map(([n, u]) => `${n} ${u}`).join(', ')}`}>
      {partes.map(([n, u]) => <div key={u}><b>{String(n).padStart(2, '0')}</b><small>{u}</small></div>)}
    </div>
  )
}

export default function SeccionEnVivo({ datos, vista = false }: { datos?: TransmisionesPublicas; vista?: boolean }) {
  const q = useTransmisiones(!datos)
  const d = datos ?? q.data
  // Cuenta regresiva: cada segundo mientras hay una programada; si no, basta cada 30 s
  const programada = d?.actual?.estado === 'PROGRAMADA'
  const ahora = useReloj(programada ? 1000 : 30_000, q.data && !datos ? { ahora: q.data.ahora, recibido: q.dataUpdatedAt } : undefined)
  const r = resolver(d, ahora)
  const [elegida, setElegida] = useState<number | null>(null)
  if (!r.seccion) return null

  const actual = r.actual
  const vivo = actual?.estado === 'EN_VIVO'
  const principal = actual ?? r.anteriores.find((t) => t.id === elegida) ?? r.anteriores[0]
  const otras = r.anteriores.filter((t) => t.id !== principal.id)
  const accion = (texto: string, href: string, tono: 'oro' | 'oscuro') => (
    <a className={`${claseBrillo(tono, true)} ${href.startsWith('https://wa.me/') ? 'boton-wa' : ''}`} href={href} target="_blank" rel="noopener noreferrer" tabIndex={vista ? -1 : undefined}>{texto}</a>
  )

  return (
    <section id="envivo" className="seccion-envivo scroll-mt-20" aria-labelledby="envivo-titulo">
      <div className="mx-auto max-w-6xl px-4 py-14 md:py-16">
        <p className="ev-rotulo">
          {vivo ? <span className="ev-chip"><span className="punto-vivo" aria-hidden />EN VIVO</span> : actual ? 'Próxima transmisión' : 'Transmisiones'}
        </p>
        <h2 id="envivo-titulo" className="mt-2 text-2xl font-bold tracking-tight text-white md:text-3xl">
          {actual ? actual.titulo : 'Transmisiones anteriores'}
        </h2>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr] lg:items-start">
          <div className="ev-marco">
            {vivo && actual ? (
              <iframe title={`En vivo: ${actual.titulo}`} className="ev-video" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen
                referrerPolicy="strict-origin-when-cross-origin" src={urlEmbed(actual.videoYoutube, !vista)} />
            ) : actual ? (
              <div className="ev-video ev-cartel">
                <img src={miniatura(actual.videoYoutube)} alt="" loading="lazy" onError={ocultar} />
                <div><b>La transmisión empieza pronto</b><span>{fechaTransmision(actual.inicio)}</span></div>
              </div>
            ) : (
              <Grabacion key={principal.id} t={principal} vista={vista} />
            )}
          </div>

          <div className="ev-lado">
            {actual ? (
              <>
                <p className="ev-fecha">{vivo ? 'Transmitiendo ahora' : fechaTransmision(actual.inicio)}</p>
                {actual.descripcion && <p className="ev-texto">{actual.descripcion}</p>}
                {!vivo && <Contador ms={Date.parse(actual.inicio) - ahora} />}
                <div className="mt-4 flex flex-wrap gap-2">
                  {accion(vivo ? 'Abrir en YouTube ↗' : 'Recordármelo en YouTube ↗', urlYoutube(actual.videoYoutube), 'oro')}
                  {accion('Compartir por WhatsApp', urlWhatsApp(actual, vivo), 'oscuro')}
                </div>
              </>
            ) : (
              <>
                <h3 className="text-lg font-semibold text-white">{principal.titulo}</h3>
                <p className="ev-fecha">Transmitida el {fechaTransmision(principal.inicio)}</p>
                {principal.descripcion && <p className="ev-texto">{principal.descripcion}</p>}
                <div className="mt-4">{accion('Ver en YouTube ↗', urlYoutube(principal.videoYoutube), 'oro')}</div>
              </>
            )}
            {r.proximas.length > 0 && (
              <div className="mt-6">
                <p className="ev-subtitulo">Próximas transmisiones</p>
                <ul className="mt-2 space-y-2">
                  {r.proximas.map((t) => {
                    const f = new Date(t.inicio)
                    return (
                      <li key={t.id} className="ev-agenda">
                        <time dateTime={t.inicio}>
                          {f.toLocaleDateString('es-PE', { day: '2-digit', timeZone: 'America/Lima' })}
                          <small>{f.toLocaleDateString('es-PE', { month: 'short', timeZone: 'America/Lima' }).replace('.', '')}</small>
                        </time>
                        <span>{t.titulo}<small>{fechaTransmision(t.inicio).split(' · ')[1]}</small></span>
                      </li>
                    )
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>

        {otras.length > 0 && (
          <div className="mt-10">
            <p className="ev-subtitulo">{actual ? 'Transmisiones anteriores' : 'Más grabaciones'}</p>
            <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {otras.slice(0, 6).map((t) => (
                <li key={t.id}>
                  {actual ? (
                    <a className="ev-grabacion" href={urlYoutube(t.videoYoutube)} target="_blank" rel="noopener noreferrer" tabIndex={vista ? -1 : undefined}>
                      <img src={miniatura(t.videoYoutube)} alt="" loading="lazy" onError={ocultar} /><span>{t.titulo}</span>
                    </a>
                  ) : (
                    <button type="button" className="ev-grabacion" onClick={() => setElegida(t.id)}>
                      <img src={miniatura(t.videoYoutube)} alt="" loading="lazy" onError={ocultar} /><span>{t.titulo}</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  )
}
