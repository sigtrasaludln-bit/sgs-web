import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { OrigenVideo, Portada, Silueta } from './PiezasComunicado'
import { fechaLarga, fotoDeEmisor, portadaDeComunicado, type ComunicadoPublico } from './publico'
import { leerVideo, NOMBRE_RED } from '../lib/video'
import VentanaVideo from './adjuntos/VentanaVideo'

/*
 * Carrusel de comunicados de la portada. Combina, adaptados a la paleta institucional:
 * «Responsive news card slider» (Muhammed Erdem), «Responsive CSS news card» (Tenzing Gaychey)
 * y «Material cards» (diego valobra), todos con licencia MIT.
 * - Se ven 3 a la vez (2 en tablet, 1 en celular); las flechas avanzan hacia los anteriores.
 * - Todas las tarjetas miden lo mismo: imagen 16:9 de borde a borde, la foto de quien publica montada
 *   sobre ella, resumen de 2 líneas y pie al fondo.
 * - Con mouse: un fondo azul marino se desliza a la tarjeta, el título pasa a dorado y la imagen crece.
 * - El video no arranca solo: la imagen lleva un ▶ de vidrio y la red de origen, y se abre en grande (VentanaVideo).
 */

function Tarjeta({ c, alActivar, alVerVideo }: { c: ComunicadoPublico; alActivar: (el: HTMLElement | null) => void; alVerVideo: () => void }) {
  const foto = fotoDeEmisor(c)
  const video = leerVideo(c.videoUrl)
  const portada = portadaDeComunicado(c)
  // La tarjeta entera lleva al comunicado (enlace estirado sobre el título); el botón del video queda por encima
  return (
    <article className="tarjeta-com"
      onMouseEnter={(e) => alActivar(e.currentTarget)} onFocus={(e) => alActivar(e.currentTarget)}>
      {video ? (
        <button type="button" className="tc-img tc-video" onClick={alVerVideo} aria-haspopup="dialog" aria-label={`Ver el video de ${NOMBRE_RED[video.tipo]}: ${c.titulo}`}>
          <Portada src={portada} />
          <span className="tc-play" aria-hidden><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg></span>
          <OrigenVideo tipo={video.tipo} />
        </button>
      ) : <div className="tc-img" aria-hidden><Portada src={portada} /></div>}
      {c.fijado && <span className="tc-importante">Importante</span>}
      <div className="tc-firma">
        <span className="tc-foto">{foto ? <img src={foto} alt="" loading="lazy" /> : <Silueta />}</span>
        <p><b>{c.emisor ?? 'Junta Directiva'}</b><time dateTime={c.publicadoEn}>{fechaLarga(c.publicadoEn)}</time></p>
      </div>
      <div className="tc-cuerpo">
        <h3 className="tc-titulo"><Link to={`/comunicados/${c.id}`} className="tc-enlace">{c.titulo}</Link></h3>
        {c.resumen && <p className="tc-resumen">{c.resumen}</p>}
        <div className="tc-pie">
          <span>{c.pdf && 'Incluye PDF'}</span>
          <span className="tc-mas" aria-hidden>Leer más <i className="flecha-mov not-italic">→</i></span>
        </div>
      </div>
    </article>
  )
}

export default function CarruselComunicados({ comunicados }: { comunicados: ComunicadoPublico[] }) {
  const pista = useRef<HTMLDivElement>(null)
  const fondo = useRef<HTMLDivElement>(null)
  const activa = useRef<HTMLElement | null>(null)
  const [pagina, setPagina] = useState(0)
  const [viendo, setViendo] = useState<ComunicadoPublico | null>(null)
  const [paginas, setPaginas] = useState(1)
  const [bordes, setBordes] = useState({ inicio: true, fin: false })

  const paso = () => {
    const t = pista.current?.querySelector<HTMLElement>('.tarjeta-com')
    return t ? t.offsetWidth + 24 : 1
  }

  // Fondo blanco que se desliza a la tarjeta bajo el mouse
  function activar(el: HTMLElement | null) {
    activa.current?.classList.remove('activa')
    activa.current = el
    const f = fondo.current
    if (!f) return
    if (!el || !matchMedia('(hover: hover)').matches) { f.classList.remove('on'); return }
    el.classList.add('activa')
    f.style.width = `${el.offsetWidth}px`
    f.style.height = `${el.offsetHeight}px`
    f.style.transform = `translateX(${el.offsetLeft}px)`
    f.classList.add('on')
  }

  useEffect(() => {
    const p = pista.current
    if (!p) return
    const medir = () => {
      const visibles = Math.max(1, Math.round(p.clientWidth / paso()))
      setPaginas(Math.max(1, comunicados.length - visibles + 1))
      setPagina(Math.round(p.scrollLeft / paso()))
      setBordes({ inicio: p.scrollLeft < 5, fin: p.scrollLeft > p.scrollWidth - p.clientWidth - 5 })
    }
    // Si la tarjeta activa cambia de alto, el fondo la acompaña
    const ro = new ResizeObserver(() => {
      medir()
      if (activa.current && fondo.current) fondo.current.style.height = `${activa.current.offsetHeight}px`
    })
    ro.observe(p)
    p.querySelectorAll('.tarjeta-com').forEach((t) => ro.observe(t))
    const alDesplazar = () => { activar(null); medir() }
    p.addEventListener('scroll', alDesplazar, { passive: true })
    return () => { ro.disconnect(); p.removeEventListener('scroll', alDesplazar) }
  }, [comunicados])

  const videoAbierto = leerVideo(viendo?.videoUrl)
  const mover = (n: number) => pista.current?.scrollBy({ left: n * paso() })

  return (
    <div>
      <div className="relative mt-9 md:px-16">
        <button type="button" className="flecha-com left-0" aria-label="Comunicados más recientes" disabled={bordes.inicio} onClick={() => mover(-1)}>
          <svg viewBox="0 0 24 24" className="size-[22px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
        </button>
        <div ref={pista} className="pista-com" tabIndex={0} aria-label="Comunicados, del más reciente al más antiguo"
          onMouseLeave={() => activar(null)}
          onKeyDown={(e) => { if (e.key === 'ArrowRight') { e.preventDefault(); mover(1) } if (e.key === 'ArrowLeft') { e.preventDefault(); mover(-1) } }}>
          <div ref={fondo} className="fondo-com" aria-hidden />
          {comunicados.map((c) => <Tarjeta key={c.id} c={c} alActivar={activar} alVerVideo={() => setViendo(c)} />)}
        </div>
        <button type="button" className="flecha-com right-0" aria-label="Comunicados anteriores" disabled={bordes.fin} onClick={() => mover(1)}>
          <svg viewBox="0 0 24 24" className="size-[22px]" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14M12 5l7 7-7 7" /></svg>
        </button>
      </div>
      {paginas > 1 && (
        <div className="mt-6 flex justify-center gap-2.5">
          {Array.from({ length: paginas }, (_, i) => (
            <button key={i} type="button" aria-label={`Ir al grupo ${i + 1}`} aria-current={i === pagina}
              onClick={() => pista.current?.scrollTo({ left: i * paso() })}
              className={`h-2.5 rounded-full bg-marca-700 noche:bg-[#7DB8F2] transition-all duration-500 ${i === pagina ? 'w-20 opacity-100' : 'w-3 opacity-25 hover:opacity-50'}`} />
          ))}
        </div>
      )}
      {viendo && videoAbierto && (
        <VentanaVideo video={videoAbierto} titulo={viendo.titulo} enlace={`/comunicados/${viendo.id}`} alCerrar={() => setViendo(null)} />
      )}
    </div>
  )
}
