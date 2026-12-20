/*
 * «¿Por qué afiliarme?» en tarjetas acordeón (idea: «pure-css elastic accordion» de Fatih Yıldız y
 * «Cards Challenge» de Filipe Martins, ambos con licencia MIT).
 * - Juntas, solo con el número, el icono y el título. Con el mouse (o al tocar en celular) se abre una.
 * - La abierta muestra arriba el video (MP4 subido o YouTube) o la foto, y debajo el encabezado, el texto,
 *   las etiquetas y el enlace, que entran escalonados.
 * - Al salir el mouse vuelve a abrirse la tarjeta elegida en el panel («abierta por defecto»).
 * - El diseño cambia a una columna según el ancho de la caja (container query), no de la pantalla:
 *   así la vista previa del panel se ve igual que en el celular.
 */
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from 'react-router'
import logo from '../convenios/img/sigtrasalud.webp'
import { ICONOS_BENEFICIO, ILUSTRACIONES, type TarjetaBeneficio } from './datos'

function Icono({ nombre }: { nombre: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONOS_BENEFICIO[nombre] ?? ICONOS_BENEFICIO.presente} />
    </svg>
  )
}

/** Enlace de la tarjeta: ruta de la web, sección de la portada o dirección externa. En el panel no navega. */
function Enlace({ enlace, inerte }: { enlace: { texto: string; a: string }; inerte: boolean }) {
  const texto = <>{enlace.texto} <span aria-hidden>→</span></>
  if (inerte) return <span className="tb-ver">{texto}</span>
  if (enlace.a.startsWith('/')) return <Link className="tb-ver" to={enlace.a}>{texto}</Link>
  const externo = enlace.a.startsWith('http')
  return <a className="tb-ver" href={enlace.a} {...(externo ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{texto}</a>
}

/** Ícono «map-pin» de Lucide (lucide.dev, licencia ISC). */
function Pin() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  )
}

/** Ubicación de la tarjeta: ícono y nombre del lugar; abre el mapa en otra pestaña. En el panel no navega. */
function Ubicacion({ u, inerte }: { u: { url: string; texto: string | null }; inerte: boolean }) {
  const nombre = u.texto || 'Ver ubicación'
  const contenido = <><Pin /><span>{nombre}</span></>
  if (inerte) return <span className="tb-ubic">{contenido}</span>
  return (
    <a className="tb-ubic" href={u.url} target="_blank" rel="noopener noreferrer" title="Abrir en el mapa"
      aria-label={`Ubicación: ${nombre} (abre el mapa en otra pestaña)`}>{contenido}</a>
  )
}

/** Parte de arriba de la tarjeta abierta: video MP4, video de YouTube o la foto con un acercamiento lento. */
function Reproductor({ t, abierta, quieto }: { t: TarjetaBeneficio; abierta: boolean; quieto: boolean }) {
  const video = useRef<HTMLVideoElement>(null)
  const [pausado, setPausado] = useState(quieto)
  const [avance, setAvance] = useState(0)

  // Solo corre el video de la tarjeta abierta
  useEffect(() => {
    const v = video.current
    if (!v) return
    if (abierta && !quieto) v.play().catch(() => setPausado(true))
    else v.pause()
  }, [abierta, quieto])

  const fondo = t.imagen ?? ILUSTRACIONES[t.icono]
  return (
    <div className={`tb-reproductor ${pausado ? 'pausado' : ''}`}>
      {t.video?.tipo === 'mp4' && abierta ? (
        <>
          <video ref={video} src={t.video.src} muted loop playsInline preload="metadata" poster={t.imagen ?? undefined}
            onPlay={() => setPausado(false)} onPause={() => setPausado(true)}
            onTimeUpdate={(e) => { const v = e.currentTarget; if (v.duration) setAvance(v.currentTime / v.duration) }} />
          <button type="button" className="tb-pausa" aria-label={pausado ? 'Reproducir el video' : 'Pausar el video'}
            onClick={(e) => { e.stopPropagation(); const v = video.current; if (v) { if (v.paused) v.play().catch(() => {}); else v.pause() } }}>
            <span aria-hidden>{pausado ? '▶' : '❚❚'}</span>
          </button>
          <span className="tb-progreso" style={{ width: `${avance * 100}%` }} />
        </>
      ) : t.video?.tipo === 'youtube' && abierta ? (
        <iframe title={`Video: ${t.titulo}`} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin"
          src={`https://www.youtube-nocookie.com/embed/${t.video.id}?${quieto ? '' : 'autoplay=1&'}mute=1&loop=1&playlist=${t.video.id}&controls=1&rel=0&playsinline=1&modestbranding=1`} />
      ) : (
        <img src={fondo} alt="" loading="lazy" decoding="async" className={t.imagen ? 'tb-foto' : 'tb-foto tb-ilustracion'} />
      )}
      {t.video?.tipo !== 'youtube' && (
        <div className="tb-barra">
          <img src={logo} alt="" loading="lazy" />
          <span><b>{t.titulo}</b><small>SIGTRASALUD Lima Norte{t.subtitulo ? ` · ${t.subtitulo}` : ''}</small></span>
        </div>
      )}
    </div>
  )
}

export default function TarjetasBeneficios({ tarjetas, quieto, inerte = false }: {
  tarjetas: TarjetaBeneficio[]
  quieto: boolean
  /** Vista previa del panel: los enlaces no navegan. */
  inerte?: boolean
}) {
  const porDefecto = Math.max(0, tarjetas.findIndex((t) => t.abierta))
  const [abierta, setAbierta] = useState(porDefecto)
  const [previa, setPrevia] = useState(porDefecto)
  // Si cambia la tarjeta por defecto (vista previa del panel), se abre esa
  if (previa !== porDefecto) { setPrevia(porDefecto); setAbierta(porDefecto) }
  const conMouse = () => window.matchMedia('(hover: hover)').matches

  return (
    <div className="tb-caja">
      <div className="tb" onMouseLeave={() => { if (conMouse()) setAbierta(porDefecto) }}>
        {tarjetas.map((t, i) => {
          const esta = i === Math.min(abierta, tarjetas.length - 1)
          return (
            <article key={t.clave} tabIndex={0} aria-expanded={esta} aria-label={t.titulo}
              className={`tb-tarjeta ${esta ? 'abierta' : ''} ${t.nuevo ? 'nueva' : ''}`}
              style={{ '--img': `url("${t.imagen ?? ILUSTRACIONES[t.icono]}")` } as CSSProperties}
              onMouseEnter={() => { if (conMouse()) setAbierta(i) }} onFocus={() => setAbierta(i)} onClick={() => setAbierta(i)}>
              <div className="tb-fondo" aria-hidden />
              <div className="tb-portada" aria-hidden={esta}>
                <span className="tb-num">{String(i + 1).padStart(2, '0')}</span>
                {t.nuevo && <span className="tb-nuevo">Nuevo</span>}
                <div className="tb-cont">
                  <span className="tb-ic"><Icono nombre={t.icono} /></span>
                  <h3>{t.titulo}</h3>
                </div>
              </div>
              <div className="tb-sinopsis" aria-hidden={!esta}>
                <Reproductor t={t} abierta={esta} quieto={quieto} />
                <div className="tb-cuerpo">
                  <h4>{t.encabezado}</h4>
                  <p>{t.texto}</p>
                  {t.etiquetas.length > 0 && <div className="tb-chips">{t.etiquetas.map((e) => <span key={e}>{e}</span>)}</div>}
                  {(t.ubicacion || t.enlace) && (
                    <div className="tb-pie">
                      {t.ubicacion && <Ubicacion u={t.ubicacion} inerte={inerte} />}
                      {t.enlace && <Enlace enlace={t.enlace} inerte={inerte} />}
                    </div>
                  )}
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
