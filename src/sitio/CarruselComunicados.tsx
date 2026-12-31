import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { fotoDeEmisor, imagenDeComunicado, type ComunicadoPublico } from './publico'
import { leerVideo } from '../lib/video'
import Sello from './sello/Sello'
import VideoComunicado from './adjuntos/VideoComunicado'
import './adjuntos/adjuntos.css'

/*
 * Carrusel de comunicados de la portada. Combina, adaptados a la paleta institucional:
 * «Responsive news card slider» (Muhammed Erdem), «Responsive CSS news card» (Tenzing Gaychey)
 * y «Material cards» (diego valobra), todos con licencia MIT.
 * - Se ven 3 a la vez (2 en tablet, 1 en celular); las flechas avanzan hacia los anteriores.
 * - Sección en blanco. Con mouse: un fondo azul marino se desliza a la tarjeta, el título pasa a dorado,
 *   aparece el resumen y la imagen crece. En pantallas táctiles la tarjeta ya se ve completa.
 */

const fechaPartes = (iso: string) => {
  const f = new Date(iso)
  const dia = new Intl.DateTimeFormat('es-PE', { day: '2-digit', timeZone: 'America/Lima' }).format(f)
  const mes = new Intl.DateTimeFormat('es-PE', { month: 'long', timeZone: 'America/Lima' }).format(f)
  return { dia, mes: mes.charAt(0).toUpperCase() + mes.slice(1) }
}

function Silueta() {
  return (
    <svg viewBox="0 0 72 72" className="size-full" aria-hidden>
      <rect width="72" height="72" fill="#D7E7F7" />
      <circle cx="36" cy="28" r="13" fill="#0B4DA2" />
      <path d="M12 70c2-16 12-24 24-24s22 8 24 24z" fill="#0B4DA2" />
    </svg>
  )
}

function Tarjeta({ c, alActivar }: { c: ComunicadoPublico; alActivar: (el: HTMLElement | null) => void }) {
  const { dia, mes } = fechaPartes(c.publicadoEn)
  const foto = fotoDeEmisor(c)
  const video = leerVideo(c.videoUrl)
  // Todo comunicado con video lo reproduce aquí mismo (sin sonido al estar a la vista, uno a la vez)
  const videoAqui = video
  const imagen = imagenDeComunicado(c)
  // La tarjeta entera lleva al comunicado (enlace estirado sobre el título); el reproductor queda por encima
  return (
    <article className="tarjeta-com"
      onMouseEnter={(e) => alActivar(e.currentTarget)} onFocus={(e) => alActivar(e.currentTarget)}>
      <div className="flex items-start justify-between gap-3">
        <div className="tc-fecha">
          <b>{dia}</b>
          <span>{mes}</span>
        </div>
        <div className="flex-none text-center">
          <div className="tc-foto ml-auto size-[72px] overflow-hidden rounded-full border-[3px] border-oro-500 bg-marca-100">
            {foto ? <img src={foto} alt={c.emisor ? `Foto de ${c.emisor}` : ''} className="size-full object-cover" loading="lazy" /> : <Silueta />}
          </div>
          <small className="mt-1.5 block max-w-28 text-[11px] leading-tight opacity-80">{c.emisor ?? 'Junta Directiva'}</small>
        </div>
      </div>
      {c.fijado && <span className="mt-4 self-start rounded-full bg-oro-500 px-2.5 py-0.5 text-[11px] font-bold text-marca-900">Importante</span>}
      <h3 className="tc-titulo"><Link to={`/comunicados/${c.id}`} className="tc-enlace">{c.titulo}</Link></h3>
      {c.resumen && <div className="tc-resumen"><p>{c.resumen}</p></div>}
      {videoAqui ? <VideoComunicado video={videoAqui} titulo={c.titulo} compacto autoplay /> : (
        <div className="tc-img" aria-hidden>
          {imagen
            ? <img src={imagen} alt="" loading="lazy" />
            : <div className="grid size-full place-items-center bg-[radial-gradient(circle_at_70%_20%,#1D7AD6_0,#0B4DA2_60%)]"><Sello variante="mini" tema="oscuro" className="w-20" /></div>}
        </div>
      )}
      {/* Qué trae el comunicado por dentro: íconos discretos (imagen, video, PDF) */}
      {(imagen || video || c.pdf) && (
        <span className="tc-adjuntos" aria-label={`Contiene: ${[imagen && 'imagen', video && 'video', c.pdf && 'archivo PDF'].filter(Boolean).join(', ')}`}>
          <small aria-hidden>Contiene</small>
          {imagen && <span title="Imagen" aria-hidden><svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="16" rx="2.5" /><circle cx="9" cy="10" r="1.8" /><path d="m4 18 5-5 4 4 3-3 4 4" /></svg>Imagen</span>}
          {video && <span title="Video" aria-hidden><svg viewBox="0 0 24 24"><rect x="2.5" y="5" width="19" height="14" rx="3" /><path d="M10 9.2v5.6l4.8-2.8z" className="lleno" /></svg>Video</span>}
          {c.pdf && <span title="Archivo PDF" aria-hidden><svg viewBox="0 0 24 24"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" /><path d="M14 3v5h5M9 13h6M9 17h4" /></svg>PDF</span>}
        </span>
      )}
      <span className="tc-mas" aria-hidden>Leer más <i className="flecha-mov not-italic">→</i></span>
    </article>
  )
}

export default function CarruselComunicados({ comunicados }: { comunicados: ComunicadoPublico[] }) {
  const pista = useRef<HTMLDivElement>(null)
  const fondo = useRef<HTMLDivElement>(null)
  const activa = useRef<HTMLElement | null>(null)
  const [pagina, setPagina] = useState(0)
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
    // Cuando la tarjeta activa crece (aparece el resumen), el fondo la acompaña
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
          {comunicados.map((c) => <Tarjeta key={c.id} c={c} alActivar={activar} />)}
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
    </div>
  )
}
