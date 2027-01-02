import { NOMBRE_RED, type Video } from '../lib/video'
import { TODAS_LAS_REDES } from './redes'
import Sello from './sello/Sello'

/** Figura de quien publica cuando no tiene foto. */
export function Silueta() {
  return (
    <svg viewBox="0 0 72 72" className="size-full" aria-hidden>
      <rect width="72" height="72" fill="#D7E7F7" />
      <circle cx="36" cy="28" r="13" fill="#0B4DA2" />
      <path d="M12 70c2-16 12-24 24-24s22 8 24 24z" fill="#0B4DA2" />
    </svg>
  )
}

/** Portada de un comunicado: su imagen, la miniatura de YouTube o el sello del sindicato. */
export function Portada({ src }: { src: string | null }) {
  return src
    ? <img src={src} alt="" loading="lazy" />
    : <span className="tc-sin-foto"><Sello variante="mini" tema="oscuro" className="w-20" /></span>
}

/** De dónde viene el video: ícono y nombre de la red. */
export function OrigenVideo({ tipo }: { tipo: Video['tipo'] }) {
  const nombre = NOMBRE_RED[tipo]
  return (
    <span className={`tc-origen tc-origen-${tipo}`}>
      <svg viewBox="0 0 24 24" aria-hidden>
        {tipo === 'youtube' && <path d="M8 7h9v10H8z" fill="#fff" />}
        <path d={TODAS_LAS_REDES.find((r) => r.nombre === nombre)?.d} fill="currentColor" />
      </svg>
      {nombre}
    </span>
  )
}
