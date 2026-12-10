import type { ReactNode } from 'react'

/**
 * Muestra el texto de un comunicado sin usar HTML (seguro ante texto malicioso).
 * Admite: párrafos separados por una línea en blanco, listas con "- ", **negrita**, *cursiva* y [texto](https://enlace).
 */
export function TextoEnriquecido({ texto }: { texto: string }) {
  const bloques = texto.replace(/\r\n/g, '\n').split(/\n{2,}/)
  return (
    <div className="space-y-3 text-sm leading-relaxed text-slate-700 noche:text-[#E6EEF8]">
      {bloques.map((b, i) => {
        const lineas = b.split('\n')
        if (lineas.every((l) => /^\s*[-•]\s+/.test(l))) {
          return (
            <ul key={i} className="list-disc space-y-1 pl-5">
              {lineas.map((l, j) => <li key={j}>{enLinea(l.replace(/^\s*[-•]\s+/, ''))}</li>)}
            </ul>
          )
        }
        return (
          <p key={i}>
            {lineas.map((l, j) => <span key={j}>{j > 0 && <br />}{enLinea(l)}</span>)}
          </p>
        )
      })}
    </div>
  )
}

function enLinea(texto: string): ReactNode[] {
  const partes: ReactNode[] = []
  const patron = /\*\*(.+?)\*\*|\*(.+?)\*|\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g
  let ultimo = 0
  let m: RegExpExecArray | null
  let n = 0
  while ((m = patron.exec(texto)) !== null) {
    if (m.index > ultimo) partes.push(texto.slice(ultimo, m.index))
    if (m[1]) partes.push(<strong key={n++}>{m[1]}</strong>)
    else if (m[2]) partes.push(<em key={n++}>{m[2]}</em>)
    else partes.push(<a key={n++} href={m[4]} target="_blank" rel="noopener noreferrer" className="font-medium text-marca-700 noche:text-[#7DB8F2] underline">{m[3]}</a>)
    ultimo = patron.lastIndex
  }
  if (ultimo < texto.length) partes.push(texto.slice(ultimo))
  return partes
}
