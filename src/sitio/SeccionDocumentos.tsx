import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import type { ArteDocumento } from './artesDocumentos'
import { SITIO } from './contenido'
import ConstanciaJunta from './junta/ConstanciaJunta'
import { ANCLA_CONSTANCIA, useJunta } from './junta/datos'
import VisorDocumento from './VisorDocumento'
import { fechaLarga, TIPOS_DOC, type DocumentoPublico, type TarjetaDocumento } from './publico'

/** Las tarjetas que traía el código: se muestran mientras cargan las de la base (o si no responde). */
const PREDETERMINADAS: TarjetaDocumento[] = SITIO.documentosInstitucionales.map((t) => ({ ...t, numero: t.numero || null, copiar: t.copiar ?? null, documentoId: null, activo: true }))

/** Compara números de documento sin importar mayúsculas, espacios, «N.°» ni guiones. */
const clave = (s: string | null | undefined) =>
  (s ?? '').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/N\.?\s*°|Nº|[^A-Z0-9]/g, '')

/** «Fundado el *23 de febrero* de 2024»: lo que va entre asteriscos, en dorado; «\n», salto de línea. */
function Titulo({ texto }: { texto: string }) {
  return (
    <>
      {texto.split('\n').map((linea, i) => (
        <span key={i}>
          {i > 0 && <br />}
          {linea.split('*').map((parte, j) => (j % 2 ? <em key={j} className="not-italic text-oro-300">{parte}</em> : parte))}
        </span>
      ))}
    </>
  )
}

function Copiar({ valor }: { valor: string }) {
  const [hecho, setHecho] = useState(false)
  return (
    <button type="button" className="doc-btn text-xs" onClick={async () => {
      try { await navigator.clipboard.writeText(valor); setHecho(true); window.setTimeout(() => setHecho(false), 1600) } catch { /* sin portapapeles */ }
    }}>
      {hecho ? '¡Copiado!' : /^\d{11}$/.test(valor) ? 'Copiar RUC' : 'Copiar'}
    </button>
  )
}

/**
 * Documentos institucionales en tarjetas que se expanden al pasar el mouse (filas de dos, mitades iguales).
 * Cada tarjeta enlaza su PDF si en el panel hay un documento público con el mismo número; los demás documentos
 * publicados se listan debajo.
 */
export default function SeccionDocumentos({ documentos, tarjetas: lista, d, previa = false }: {
  documentos: DocumentoPublico[] | undefined
  /** Las tarjetas de la base (undefined mientras cargan: se usan las predeterminadas) */
  tarjetas?: TarjetaDocumento[]
  d: (n: number) => CSSProperties
  /** Vista previa del panel: sin animación de aparición */
  previa?: boolean
}) {
  const items = (lista ?? PREDETERMINADAS).filter((t) => t.activo)
  const rv = previa ? '' : 'revela'
  const usados = new Set<number>()
  const tarjetas = items.map((it) => {
    const buscado = clave(it.numero)
    // 1) el documento elegido en el panel; 2) uno público con el mismo número (aunque tenga prefijo «ROSSP N.°…»)
    const elegido = it.documentoId ? documentos?.find((x) => x.id === it.documentoId && x.tieneArchivo) : undefined
    const doc = elegido ?? (buscado ? documentos?.find((x) => x.tieneArchivo && !usados.has(x.id) && clave(x.numero).endsWith(buscado)) : undefined)
    if (doc) usados.add(doc.id)
    return { ...it, doc }
  })
  const filas = Array.from({ length: Math.ceil(tarjetas.length / 2) }, (_, i) => tarjetas.slice(i * 2, i * 2 + 2))
  const otros = (documentos ?? []).filter((x) => !usados.has(x.id))

  // Popup de la constancia ROSSP con la Junta Directiva: botón en la tarjeta del ROSSP o enlace …/#constancia-rossp
  const junta = useJunta()
  // Documento abierto en la ventana emergente
  const [verDoc, setVerDoc] = useState<DocumentoPublico | null>(null)
  const cerrarDoc = useCallback(() => setVerDoc(null), [])
  const [verJunta, setVerJunta] = useState(() => location.hash === `#${ANCLA_CONSTANCIA}`)
  useEffect(() => {
    const alCambiar = () => { if (location.hash === `#${ANCLA_CONSTANCIA}`) setVerJunta(true) }
    addEventListener('hashchange', alCambiar)
    return () => removeEventListener('hashchange', alCambiar)
  }, [])
  const cerrarJunta = useCallback(() => {
    setVerJunta(false)
    if (location.hash === `#${ANCLA_CONSTANCIA}`) history.replaceState(history.state, '', location.pathname + location.search)
  }, [])
  // Las ilustraciones (unos 180 KB de SVG) se descargan aparte, cuando la sección se acerca a la pantalla.
  const seccion = useRef<HTMLElement>(null)
  const [artes, setArtes] = useState<Record<ArteDocumento, string> | null>(null)
  useEffect(() => {
    const el = seccion.current
    if (!el) return
    const cargar = () => { import('./artesDocumentos').then((m) => setArtes(m.ARTES_DOCUMENTOS)).catch(() => {}) }
    if (!('IntersectionObserver' in window)) { cargar(); return }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); cargar() } }, { rootMargin: '800px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])
  const esRossp = (numero: string | null | undefined) => !!junta.data && !!numero && clave(numero) === clave(junta.data.rossp)

  return (
    <section ref={seccion} id="documentos" className="scroll-mt-20 bg-[#04123A] text-[#C9D7EA]">
      <div className="mx-auto max-w-6xl px-4 py-20">
        <p className={`${rv} text-sm font-semibold uppercase tracking-wider text-oro-300`}>Transparencia</p>
        <h2 className={`${rv} titulo-seccion mt-1 text-3xl font-bold tracking-tight text-white`} style={d(1)}>Documentos institucionales</h2>
        <p className={`${rv} mt-4 max-w-2xl text-[#A9BCD6]`} style={d(2)}>
          El respaldo legal de SIGTRASALUD Lima Norte: nuestra constitución, registros y resoluciones de reconocimiento.
        </p>

        <div className="mt-10 space-y-5">
          {filas.map((fila, i) => (
            <div key={i} className={`${rv} doc-fila`} style={d(3 + i)}>
              {fila.map((t, j) => {
                const der = j === 1
                return (
                  <article key={`${t.id ?? ''}-${t.etiqueta}-${i}-${j}`} className={`doc-tarjeta ${der ? 'doc-der' : ''}`}>
                    <div className="doc-arte" dangerouslySetInnerHTML={{ __html: artes?.[t.arte] ?? '' }} />
                    <p className="mb-2 text-[12px] font-bold uppercase tracking-[.12em] text-[#7DB8F2]">{t.etiqueta}</p>
                    <h3 className="doc-titulo"><Titulo texto={t.titulo} /></h3>
                    <p className="doc-texto">{t.texto}</p>
                    <div className="doc-acciones">
                      {t.copiar && <Copiar valor={t.copiar} />}
                      {esRossp(t.numero) && (
                        <button type="button" className="doc-btn" onClick={() => setVerJunta(true)}>
                          Junta Directiva <span className="doc-flecha" aria-hidden>➜</span>
                        </button>
                      )}
                      {t.mostrarBoton === false ? null : t.doc ? (
                        <button type="button" className="doc-btn" onClick={() => setVerDoc(t.doc ?? null)}>
                          {t.boton} <span className="doc-flecha" aria-hidden>➜</span>
                        </button>
                      ) : (
                        <span className="doc-btn doc-pronto">{t.boton} · próximamente</span>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          ))}
        </div>

        {otros.length > 0 && !previa && (
          <div className={`${rv} mt-14`}>
            <h3 className="text-lg font-bold text-white">Otros documentos</h3>
            <ul className="mt-4 divide-y divide-white/10 rounded-2xl bg-white/[.04] ring-1 ring-white/10">
              {otros.map((x) => (
                <li key={x.id} className="flex flex-wrap items-center justify-between gap-3 px-6 py-4">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#A9BCD6]">{TIPOS_DOC[x.tipo] ?? x.tipo}{x.numero ? ` N.° ${x.numero}` : ''} · {fechaLarga(x.fechaDocumento)}</p>
                    <p className="font-medium text-white">{x.titulo}</p>
                    {x.descripcion && <p className="text-sm text-[#A9BCD6]">{x.descripcion}</p>}
                  </div>
                  {x.tieneArchivo && (
                    <button type="button" className="doc-btn" onClick={() => setVerDoc(x)}>Ver documento</button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {junta.data && <ConstanciaJunta junta={junta.data} abierto={verJunta} alCerrar={cerrarJunta} />}
      {verDoc && <VisorDocumento doc={verDoc} alCerrar={cerrarDoc} />}
    </section>
  )
}
