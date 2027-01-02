import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { leerVideo } from '../lib/video'
import { Portada, Silueta } from './PiezasComunicado'
import { comunicadosPublicos, fechaPartes, fotoDeEmisor, portadaDeComunicado, type ComunicadoPublico } from './publico'
import './lista-comunicados.css'

/**
 * Un comunicado de la lista: a la izquierda el día y quién lo publicó, al centro el texto y a la derecha su imagen.
 * En celular el bloque de la fecha pasa arriba, como una franja. Toda la tarjeta lleva al comunicado.
 */
function Fila({ c }: { c: ComunicadoPublico }) {
  const { dia, mes, anio } = fechaPartes(c.publicadoEn)
  const foto = fotoDeEmisor(c)
  const contiene = [leerVideo(c.videoUrl) && 'video', c.pdf && 'PDF'].filter(Boolean)
  return (
    <article className={`lc ${c.fijado ? 'lc-importante' : ''}`}>
      <div className="lc-lado">
        <time className="lc-fecha" dateTime={c.publicadoEn}><b>{dia}</b> <span>{mes} {anio}</span></time>
        <div className="lc-autor">
          <span className="lc-foto">{foto ? <img src={foto} alt="" loading="lazy" /> : <Silueta />}</span>
          <p><small>Publicado por</small> {c.emisor ?? 'Junta Directiva'}</p>
        </div>
      </div>
      <div className="lc-texto">
        {c.fijado && <span className="lc-etiqueta">Importante</span>}
        <h2><Link to={`/comunicados/${c.id}`}>{c.titulo}</Link></h2>
        {c.resumen && <p className="lc-resumen">{c.resumen}</p>}
        {contiene.length > 0 && <p className="lc-contiene">Incluye {contiene.join(' y ')}</p>}
      </div>
      <div className="lc-imagen" aria-hidden><Portada src={portadaDeComunicado(c)} /></div>
    </article>
  )
}

export default function ListaComunicados() {
  const q = useQuery({ queryKey: ['publico-comunicados'], queryFn: comunicadosPublicos })
  return (
    <main className="mx-auto max-w-4xl px-4 py-14">
      <h1 className="titulo-seccion text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]">Comunicados</h1>
      {q.isLoading && <p className="mt-6 text-sm text-slate-500 noche:text-[#A9BCD6]">Cargando…</p>}
      {q.error && <p className="mt-6 text-sm text-slate-500 noche:text-[#A9BCD6]">No pudimos cargar los comunicados. Intenta más tarde.</p>}
      {q.data?.length === 0 && <p className="mt-6 text-sm text-slate-500 noche:text-[#A9BCD6]">Aún no hay comunicados publicados.</p>}
      <ul className="mt-8 space-y-5">
        {q.data?.map((c) => <li key={c.id}><Fila c={c} /></li>)}
      </ul>
    </main>
  )
}
