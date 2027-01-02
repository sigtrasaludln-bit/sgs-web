/*
 * Planilla de descuentos de la DIRIS («Relación de descuentos de la P.U.P.», PDF con texto, no escaneado).
 * Se lee aquí, en el navegador: el PDF no se sube. Al servidor solo van sus filas (código DIRIS, nombre, monto) para
 * cruzarlas con el padrón, y la huella sha256 del archivo para la auditoría.
 * Concepto 2153 = CAS (DL 1057) · concepto 2511 = nombrados (DL 276; grupos Personal 1153, Contratados, Nombrados).
 * Se comprueba que lo leído coincida con los totales que imprime la DIRIS: si falta una página, la planilla queda incompleta.
 * Probado con las planillas de febrero a noviembre de 2026 (CAS y nombrados).
 */
export type FilaPlanilla = { codigo: string; nombre: string; monto: number; grupo: string }
export type GrupoPlanilla = { tipo: string; personas: number; total: number; leidas: number; sumaLeida: number }
export type Planilla = {
  archivo: string
  /** Huella del archivo (para la auditoría y para no cargarlo dos veces). */
  sha256: string
  anio: number | null
  mes: number | null
  concepto: '2153' | '2511' | null
  regimen: 'DL 1057' | 'DL 276' | null
  filas: FilaPlanilla[]
  grupos: GrupoPlanilla[]
  /** Lo leído coincide con los totales impresos por la DIRIS, grupo por grupo. */
  completa: boolean
  problemas: string[]
}

const MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SETIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE']

/** Los PDF de nombrados traen la Ñ como «¥». */
export const arreglarTexto = (s: string) => s.replace(/¥/g, 'Ñ').replace(/\s+/g, ' ').trim()
const monto = (s: string) => Number(s.replace(/\s/g, '').replace(/\./g, '').replace(',', '.'))

type Item = { str: string; x: number; y: number }

/** Las líneas de estos PDF empiezan con un carácter de control (ESC) que hay que quitar. */
// eslint-disable-next-line no-control-regex -- es justo lo que se quiere quitar
const SIN_CONTROL = /[\u0000-\u001f]/g

/** Reconstruye las líneas de una página a partir de los trozos de texto y su posición. */
export function lineasDePagina(items: Item[]): string[] {
  const filas: { y: number; items: Item[] }[] = []
  for (const it of items.filter((i) => i.str.trim())) {
    const f = filas.find((r) => Math.abs(r.y - it.y) < 2.5)
    if (f) f.items.push(it)
    else filas.push({ y: it.y, items: [it] })
  }
  return filas.sort((a, b) => b.y - a.y).map((f) => f.items.sort((a, b) => a.x - b.x).map((i) => i.str).join('  ').replace(SIN_CONTROL, ''))
}

/** Interpreta las líneas de todo el documento. */
export function interpretar(archivo: string, lineas: string[]): Omit<Planilla, 'sha256'> {
  const problemas: string[] = []
  const texto = lineas.join('\n')
  const m = /P\.U\.P\.\s+DE\s+([A-ZÑ]+)\s+(\d{4})/.exec(texto)
  const mesNombre = m?.[1] === 'SEPTIEMBRE' ? 'SETIEMBRE' : m?.[1]
  const mes = mesNombre ? MESES.indexOf(mesNombre) + 1 || null : null
  const anio = m ? Number(m[2]) : null
  const conceptos = [...new Set([...texto.matchAll(/CONCEPTO\s*:\s*(\d{4})/g)].map((x) => x[1]))]
  const concepto = conceptos.length === 1 && (conceptos[0] === '2153' || conceptos[0] === '2511') ? conceptos[0] : null
  if (!mes || !anio) problemas.push('No se encontró el mes de la planilla («Relación de descuentos de la P.U.P. de …»).')
  if (!concepto) problemas.push(conceptos.length > 1 ? 'El PDF mezcla conceptos: sube por separado la planilla CAS (2153) y la de nombrados (2511).' : 'No es una planilla del sindicato: no trae el concepto 2153 (CAS) ni 2511 (nombrados).')

  const filas: FilaPlanilla[] = []
  const grupos: GrupoPlanilla[] = []
  let grupo = ''
  for (const l of lineas) {
    const t = /TIPO\s*:\s*(.+?)(?:\s{2,}|$)/.exec(l)
    if (t) { grupo = arreglarTexto(t[1]); continue }
    const tot = /TOTAL\s+DESCUENTO\s+\d{4}\s+(\d+)\s+DESC\.\s+S\/\.\s*([\d .]*\d,\d\d)/.exec(l)
    if (tot) {
      const propias = filas.filter((f) => f.grupo === grupo && !grupos.some((g) => g.tipo === grupo))
      grupos.push({ tipo: grupo || 'Único', personas: Number(tot[1]), total: monto(tot[2]), leidas: propias.length, sumaLeida: Math.round(propias.reduce((s, f) => s + f.monto, 0) * 100) / 100 })
      continue
    }
    // Código de 7 caracteres (a veces con una letra), nombre y el primer monto de la línea (a la derecha puede venir la firma digital)
    const f = /^\s*([0-9A-Z]{7})\s+(.+?)\s{2,}(\d{1,4},\d\d)(?:\s|$)/.exec(l)
    if (f && /\d/.test(f[1])) filas.push({ codigo: f[1], nombre: arreglarTexto(f[2]), monto: monto(f[3]), grupo: grupo || 'Único' })
  }
  if (!grupos.length) problemas.push('No se encontró el «TOTAL DESCUENTO» de la DIRIS: no se puede comprobar que la planilla esté completa.')
  for (const g of grupos) {
    if (g.leidas !== g.personas) problemas.push(`En «${g.tipo}» la DIRIS indica ${g.personas} descuentos y se leyeron ${g.leidas}: falta alguna página del PDF.`)
    else if (Math.abs(g.sumaLeida - g.total) > 0.005) problemas.push(`En «${g.tipo}» la suma leída (S/ ${g.sumaLeida.toFixed(2)}) no coincide con el total de la DIRIS (S/ ${g.total.toFixed(2)}).`)
  }
  const codigos = filas.map((x) => x.codigo)
  const repetidos = [...new Set(codigos.filter((c, i) => codigos.indexOf(c) !== i))]
  if (repetidos.length) problemas.push(`Códigos repetidos en la planilla: ${repetidos.join(', ')}.`)
  return {
    archivo, anio, mes, concepto, regimen: concepto === '2153' ? 'DL 1057' : concepto === '2511' ? 'DL 276' : null,
    filas, grupos, completa: !problemas.length, problemas,
  }
}

/** Lee el PDF de la planilla en el navegador. pdf.js se descarga solo la primera vez que hace falta. */
export async function leerPlanilla(archivo: File): Promise<Planilla> {
  const datos = new Uint8Array(await archivo.arrayBuffer())
  const huella = await crypto.subtle.digest('SHA-256', datos.slice())
  const sha256 = [...new Uint8Array(huella)].map((b) => b.toString(16).padStart(2, '0')).join('')
  const pdfjs = await import('pdfjs-dist')
  const { default: worker } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker
  const tarea = pdfjs.getDocument({ data: datos })
  const doc = await tarea.promise
  try {
    const lineas: string[] = []
    for (let p = 1; p <= doc.numPages; p++) {
      const contenido = await (await doc.getPage(p)).getTextContent()
      const items = contenido.items.flatMap((i) => ('str' in i ? [{ str: i.str, x: i.transform[4] as number, y: i.transform[5] as number }] : []))
      lineas.push(...lineasDePagina(items))
    }
    const r = interpretar(archivo.name, lineas)
    if (!lineas.length) r.problemas.unshift('El PDF no tiene texto (¿es una foto o un escaneo?). Sube el PDF original que envía la DIRIS.')
    return { ...r, sha256, completa: r.completa && lineas.length > 0 }
  } finally {
    await tarea.destroy()
  }
}
