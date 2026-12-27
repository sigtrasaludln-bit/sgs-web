import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { Link, useParams } from 'react-router'
import { claseBrillo } from './brilloClases'
import { TextoEnriquecido } from '../components/TextoEnriquecido'
import { useToast } from '../components/Toasts'
import { SITIO } from './contenido'
import Sello from './sello/Sello'
import { comunicadoPublico, comunicadosPublicos, fechaLarga, fotoDeEmisor, imagenDeComunicado, pdfDeComunicado } from './publico'
import { leerVideo } from '../lib/video'
import VideoComunicado from './adjuntos/VideoComunicado'
import PdfComunicado from './adjuntos/PdfComunicado'
import './adjuntos/adjuntos.css'

export function ListaComunicados() {
  const q = useQuery({ queryKey: ['publico-comunicados'], queryFn: comunicadosPublicos })
  return (
    <main className="mx-auto max-w-3xl px-4 py-14">
      <h1 className="titulo-seccion text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]">Comunicados</h1>
      {q.isLoading && <p className="mt-6 text-sm text-slate-500 noche:text-[#A9BCD6]">Cargando…</p>}
      {q.data?.length === 0 && <p className="mt-6 text-sm text-slate-500 noche:text-[#A9BCD6]">Aún no hay comunicados publicados.</p>}
      <ul className="mt-8 space-y-4">
        {q.data?.map((c) => (
          <li key={c.id}>
            <Link to={`/comunicados/${c.id}`} className="block rounded-2xl p-6 ring-1 ring-slate-200 noche:ring-white/10 transition hover:bg-slate-50 noche:hover:bg-white/5 hover:shadow">
              <p className="text-xs text-slate-500 noche:text-[#A9BCD6]">{c.fijado && <span className="mr-2 rounded-full bg-oro-500 px-2 py-0.5 font-bold text-marca-900">Importante</span>}{fechaLarga(c.publicadoEn)}</p>
              <p className="mt-2 text-lg font-semibold text-marca-900 noche:text-[#E6EEF8]">{c.titulo}</p>
              {c.resumen && <p className="mt-1 text-sm text-slate-600 noche:text-[#A9BCD6]">{c.resumen}</p>}
            </Link>
          </li>
        ))}
      </ul>
    </main>
  )
}

function minutosDeLectura(texto: string) {
  const palabras = texto.trim().split(/\s+/).filter(Boolean).length
  return Math.max(1, Math.round(palabras / 200))
}

/** Barra dorada arriba de la pantalla que muestra cuánto se ha leído. */
function BarraLectura() {
  const barra = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let id = 0
    const actualizar = () => {
      id = 0
      const max = document.documentElement.scrollHeight - window.innerHeight
      if (barra.current) barra.current.style.transform = `scaleX(${max > 0 ? Math.min(1, window.scrollY / max) : 0})`
    }
    const programar = () => { if (!id) id = requestAnimationFrame(actualizar) }
    actualizar()
    addEventListener('scroll', programar, { passive: true })
    addEventListener('resize', programar)
    return () => { removeEventListener('scroll', programar); removeEventListener('resize', programar); cancelAnimationFrame(id) }
  }, [])
  return <div ref={barra} aria-hidden className="fixed inset-x-0 top-0 z-40 h-1 origin-left scale-x-0 bg-oro-500 print:hidden" />
}

function Compartir({ titulo }: { titulo: string }) {
  const avisar = useToast()
  const url = window.location.href
  async function copiar() {
    try {
      await navigator.clipboard.writeText(url)
      avisar({ tipo: 'exito', titulo: 'Enlace copiado' })
    } catch {
      avisar({ tipo: 'info', titulo: 'Copia el enlace desde la barra de direcciones' })
    }
  }
  return (
    <div className="flex flex-wrap gap-2 print:hidden">
      <a href={`https://wa.me/?text=${encodeURIComponent(`${titulo} – SIGTRASALUD Lima Norte\n${url}`)}`} target="_blank" rel="noopener noreferrer"
        className={`${claseBrillo('solido', true)} boton-wa`}>
        <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.1l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.2-.4.6-1.3a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" /></svg>
        Compartir por WhatsApp
      </a>
      <button type="button" onClick={copiar} className={claseBrillo('claro', true)}>Copiar enlace</button>
      <button type="button" onClick={() => window.print()} className={claseBrillo('claro', true)}>Imprimir</button>
    </div>
  )
}

export function DetalleComunicado() {
  const { id = '' } = useParams()
  const q = useQuery({ queryKey: ['publico-comunicado', id], queryFn: () => comunicadoPublico(id), retry: false })
  const todos = useQuery({ queryKey: ['publico-comunicados'], queryFn: comunicadosPublicos })
  const otros = (todos.data ?? []).filter((c) => String(c.id) !== id).slice(0, 3)
  const c = q.data

  return (
    <main>
      <BarraLectura />
      {/* Membrete */}
      <header className="border-b-[3px] border-oro-500 bg-marca-900 text-white print:border-b-2 print:bg-white print:text-marca-900">
        <div className="mx-auto max-w-3xl px-4 pb-10 pt-8">
          <div className="flex items-center justify-between gap-3">
            <Link to="/comunicados" className="text-sm font-semibold text-marca-100 hover:text-white print:hidden"><span className="flecha-mov atras" aria-hidden>←</span> Todos los comunicados</Link>
            <div className="hidden items-center gap-2 text-sm print:flex">
              <Sello variante="mini" className="w-10" /> SIGTRASALUD Lima Norte · Comunicado
            </div>
          </div>
          {q.isLoading && <p className="mt-8 text-marca-100">Cargando…</p>}
          {q.error && <p className="mt-8 text-marca-100">Este comunicado no existe o ya no está publicado.</p>}
          {c && (
            <>
              <div className="mt-8 flex flex-wrap items-center gap-2">
                <Sello variante="mini" tema="oscuro" className="w-9 print:hidden" />
                <span className="text-xs font-semibold uppercase tracking-wider text-marca-100 print:text-marca-700">Comunicado</span>
                {c.fijado && <span className="rounded-full bg-oro-500 px-2.5 py-0.5 text-xs font-bold text-marca-900">Importante</span>}
              </div>
              <h1 className="mt-4 text-3xl font-bold leading-tight tracking-tight text-balance md:text-4xl">{c.titulo}</h1>
              <p className="mt-4 text-sm text-marca-100 print:text-slate-600">
                {fechaLarga(c.publicadoEn)} · Lectura de {minutosDeLectura(c.contenido)} min · {c.emisor ?? 'Junta Directiva'}
              </p>
            </>
          )}
        </div>
      </header>

      {c && (
        <article className="mx-auto max-w-3xl px-4 py-10">
          {c.resumen && (
            <p className="border-l-4 border-oro-500 pl-4 text-lg leading-relaxed text-marca-900 noche:text-[#E6EEF8]">{c.resumen}</p>
          )}
          {/* Con imagen y video, quien lo redactó elige qué va primero */}
          {c.destacar === 'VIDEO' && leerVideo(c.videoUrl) && <VideoComunicado video={leerVideo(c.videoUrl)!} titulo={c.titulo} autoplay />}
          {imagenDeComunicado(c) && (
            <img src={imagenDeComunicado(c)!} alt="" className="mt-8 aspect-[16/9] w-full rounded-2xl object-cover shadow-sm ring-1 ring-slate-200 noche:ring-white/10" />
          )}
          {c.destacar !== 'VIDEO' && leerVideo(c.videoUrl) && <VideoComunicado video={leerVideo(c.videoUrl)!} titulo={c.titulo} />}
          <div className="mt-8 [&_li]:text-base [&_p]:text-base">
            <TextoEnriquecido texto={c.contenido} />
          </div>
          {c.pdf && <PdfComunicado url={pdfDeComunicado(c)!} nombre={c.pdf.nombre} tamanio={c.pdf.tamanio} />}
          <div className="mt-10 flex items-center gap-4 border-t border-slate-200 noche:border-white/10 pt-5">
            {fotoDeEmisor(c) && (
              <img src={fotoDeEmisor(c)!} alt={`Foto de ${c.emisor}`} className="size-14 rounded-full object-cover ring-2 ring-oro-500" />
            )}
            <div>
              <p className="font-semibold text-marca-900 noche:text-[#E6EEF8]">{c.emisor ?? 'Junta Directiva'}</p>
              <p className="text-sm text-slate-500 noche:text-[#A9BCD6]">{SITIO.nombre}</p>
            </div>
          </div>
          <div className="mt-8">
            <Compartir titulo={c.titulo} />
          </div>
        </article>
      )}

      {c && otros.length > 0 && (
        <section className="bg-marca-50 noche:bg-marca-900 print:hidden">
          <div className="mx-auto max-w-3xl px-4 py-12">
            <p className="text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Otros comunicados</p>
            <div className="mt-4 grid gap-4 sm:grid-cols-3">
              {otros.map((o) => (
                <Link key={o.id} to={`/comunicados/${o.id}`} className="group rounded-xl bg-white noche:bg-[#0A2560] p-4 ring-1 ring-slate-200 noche:ring-white/10 transition hover:-translate-y-0.5 hover:shadow-md">
                  <p className="text-xs text-slate-500 noche:text-[#A9BCD6]">{fechaLarga(o.publicadoEn)}</p>
                  <p className="mt-1 font-semibold leading-snug text-marca-900 noche:text-[#E6EEF8] group-hover:text-marca-700 noche:group-hover:text-[#7DB8F2]">{o.titulo}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  )
}
