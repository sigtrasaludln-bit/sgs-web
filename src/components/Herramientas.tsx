/*
 * Cuadro de herramientas del panel: un botón «Herramientas» abre todas las secciones agrupadas, con buscador
 * (Ctrl K o /), teclado (flechas, Enter, Esc), «Más usadas» y estrella para fijar hasta 3 accesos en la barra.
 * Las preferencias (fijadas y conteo de uso) se guardan solo en este navegador, por cargo.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useNavigate } from 'react-router'
import { GRUPOS, ICONOS, MAX_FIJADAS, sinTildes, type Herramienta } from './herramientasDatos'

export function Icono({ h, className = 'size-6' }: { h: Herramienta; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {ICONOS[h.icono]}
    </svg>
  )
}

type Props = {
  cerrar: () => void
  lista: Herramienta[]
  actual: string
  fijadas: string[]
  usos: Record<string, number>
  alternarFijada: (a: string) => boolean
  enVivo: boolean
}

/** Se monta solo mientras está abierto, así cada vez empieza con el buscador vacío. */
export function Lanzador({ cerrar, lista, actual, fijadas, usos, alternarFijada, enVivo }: Props) {
  const navegar = useNavigate()
  const [texto, setTexto] = useState('')
  const [foco, setFoco] = useState(0)
  const [aviso, setAviso] = useState('')
  const entrada = useRef<HTMLInputElement>(null)

  useEffect(() => { entrada.current?.focus() }, [])

  const q = sinTildes(texto.trim())
  const visibles = useMemo(
    () => lista.filter((h) => !q || sinTildes(`${h.texto} ${h.desc} ${h.palabras}`).includes(q)),
    [lista, q],
  )
  const masUsadas = useMemo(
    () => lista.filter((h) => (usos[h.a] ?? 0) > 0).sort((x, y) => (usos[y.a] ?? 0) - (usos[x.a] ?? 0)).slice(0, 4),
    [lista, usos],
  )

  const ir = (h: Herramienta) => { cerrar(); navegar(h.a) }
  const teclas = (e: React.KeyboardEvent) => {
    const max = visibles.length - 1
    if (e.key === 'Escape') { e.preventDefault(); cerrar() }
    else if (e.key === 'ArrowRight') { e.preventDefault(); setFoco((f) => Math.min(f + 1, max)) }
    else if (e.key === 'ArrowLeft') { e.preventDefault(); setFoco((f) => Math.max(f - 1, 0)) }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setFoco((f) => Math.min(f + 3, max)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setFoco((f) => Math.max(f - 3, 0)) }
    else if (e.key === 'Enter' && visibles[foco]) { e.preventDefault(); ir(visibles[foco]) }
  }
  const fijar = (h: Herramienta) => {
    const quitando = fijadas.includes(h.a)
    if (!alternarFijada(h.a)) setAviso(`Máximo ${MAX_FIJADAS} accesos en la barra: quita uno primero.`)
    else setAviso(quitando ? `${h.texto} ya no está en la barra.` : `${h.texto} quedó fijado en la barra.`)
  }

  return (
    <div className="lz-velo" onMouseDown={(e) => { if (e.target === e.currentTarget) cerrar() }}>
      <div className="lz-caja" role="dialog" aria-modal="true" aria-label="Herramientas" onKeyDown={teclas}>
        <div className="lz-busca">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5 flex-none text-slate-400" aria-hidden>
            <circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" />
          </svg>
          <input ref={entrada} value={texto} onChange={(e) => { setTexto(e.target.value); setFoco(0) }}
            placeholder="Buscar herramienta…" aria-label="Buscar herramienta" autoComplete="off" />
          <button type="button" onClick={cerrar} className="lz-tecla" aria-label="Cerrar">Esc</button>
        </div>

        <div className="lz-cuerpo">
          {!q && masUsadas.length > 0 && (
            <section className="mb-3">
              <h3 className="lz-titulo">Más usadas</h3>
              <div className="flex flex-wrap gap-2">
                {masUsadas.map((h) => (
                  <button key={h.a} type="button" onClick={() => ir(h)} className="lz-chip" style={{ '--c': h.color } as CSSProperties}>
                    <span className="lz-ico lz-ico-mini" style={{ color: h.color, background: h.fondo }}><Icono h={h} className="size-4" /></span>
                    {h.texto}
                  </button>
                ))}
              </div>
            </section>
          )}

          {visibles.length === 0
            ? <p className="py-8 text-center text-slate-500">No hay herramientas para «{texto}».</p>
            : (
              <div className="lz-grupos">
                {GRUPOS.filter((g) => visibles.some((h) => h.grupo === g)).map((g) => (
                  <section key={g}>
                    <h3 className="lz-titulo">{g}</h3>
                    <div className="grid grid-cols-3 gap-0.5">
                      {visibles.filter((h) => h.grupo === g).map((h) => {
                        const i = visibles.indexOf(h)
                        const fijada = fijadas.includes(h.a)
                        return (
                          <div key={h.a} className={`lz-losa ${i === foco ? 'foco' : ''} ${actual === h.a ? 'actual' : ''}`}
                            style={{ '--c': h.color } as CSSProperties} onMouseEnter={() => setFoco(i)}>
                            <button type="button" className="lz-abrir" onClick={() => ir(h)}>
                              {h.icono === 'envivo' && enVivo && <span className="lz-insignia">EN VIVO</span>}
                              <span className="lz-ico" style={{ color: h.color, background: h.fondo }}><Icono h={h} className="size-7" /></span>
                              <b>{h.texto}</b>
                              <span className="lz-desc">{h.desc}</span>
                            </button>
                            <button type="button" onClick={() => fijar(h)} className={`lz-fijar ${fijada ? 'si' : ''}`}
                              aria-pressed={fijada} aria-label={fijada ? `Quitar ${h.texto} de la barra` : `Fijar ${h.texto} en la barra`}
                              title={fijada ? 'Quitar de la barra' : 'Fijar en la barra'}>
                              <svg viewBox="0 0 24 24" fill="currentColor" className="size-4" aria-hidden><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" /></svg>
                            </button>
                          </div>
                        )
                      })}
                    </div>
                  </section>
                ))}
              </div>
            )}
        </div>

        <div className="lz-pie">
          {aviso
            ? <span role="status" className="font-semibold text-marca-700">{aviso}</span>
            : <><span><kbd>↑</kbd> <kbd>↓</kbd> <kbd>←</kbd> <kbd>→</kbd> moverse</span><span><kbd>Enter</kbd> abrir</span><span><kbd>Esc</kbd> cerrar</span><span>★ fijar en la barra (máx. {MAX_FIJADAS})</span></>}
        </div>
      </div>
    </div>
  )
}
