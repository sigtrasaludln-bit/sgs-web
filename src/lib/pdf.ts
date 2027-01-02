/** Abre un PDF con pdf.js, que se descarga solo la primera vez que hace falta. Al terminar hay que llamar a destroy(). */
export async function abrirPdf(url: string) {
  const pdfjs = await import('pdfjs-dist')
  const { default: worker } = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker
  return pdfjs.getDocument({ url, disableAutoFetch: true, disableStream: false })
}
