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
