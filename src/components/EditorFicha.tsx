import { useEffect, useMemo, useState } from 'react'
import { Aviso, Boton } from './ui'
import { SubidorImagen } from './SubidorImagen'
import { ImagenProtegida, type ValorImagen } from './ImagenSubida'
import { FORMATO_FOTO_EQUIPO } from './formatosImagen'
import { api, mensajeDeError, urlDeImagen } from '../lib/api'
import { fechaHora } from '../lib/formato'
import { iniciales, nombrePropio } from '../sitio/junta/datos'
import type { Autorizacion, Cuenta, Ficha } from '../lib/fichas'

const autorizadoTexto = (a: Autorizacion | null) =>
  a ? `Autorización registrada el ${fechaHora(a.en)}${a.por ? ` por ${nombrePropio(a.por)}` : ' (dato que ya se publicaba)'}` : null

/**
 * Editor de la ficha: foto (recorte 4:5), profesión, celular y qué se publica, con la vista previa de la tarjeta.
 * La profesión y el WhatsApp empiezan ocultos: solo se publican si la persona lo autoriza (queda quién y cuándo).
 * propia = la persona edita su propia ficha (los textos hablan en primera persona y no se vincula cuenta).
 */
export function EditorFicha({ ficha, rutas, propia = false, cuentas, alGuardar, alCancelar }: {
  ficha: Ficha
  rutas: { datos: string; foto: string }
  propia?: boolean
  cuentas?: Cuenta[]
  alGuardar: (f: Ficha) => void
  alCancelar?: () => void
}) {
  const [profesion, setProfesion] = useState(ficha.profesion ?? '')
  const [celular, setCelular] = useState(ficha.celular ?? '')
  const [mostrarFoto, setMostrarFoto] = useState(ficha.mostrarFoto)
  const [mostrarProfesion, setMostrarProfesion] = useState(ficha.mostrarProfesion)
  const [mostrarWhatsapp, setMostrarWhatsapp] = useState(ficha.mostrarWhatsapp)
  const [usuarioId, setUsuarioId] = useState<number | null>(ficha.usuarioId)
  const [foto, setFoto] = useState<ValorImagen>({ archivo: null, quitar: false })
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const prof = profesion.trim().replace(/\s+/g, ' ')
  const cel = celular.replace(/\D/g, '')
  const celValido = cel === '' || /^9\d{8}$/.test(cel)
  // Un dato ya autorizado que se cambia necesita una nueva autorización
  const profCambio = ficha.mostrarProfesion && prof !== (ficha.profesion ?? '')
  const celCambio = ficha.mostrarWhatsapp && cel !== (ficha.celular ?? '')
  const problema = !celValido ? 'El celular debe tener 9 cifras y empezar con 9.'
    : mostrarProfesion && !prof ? 'Escribe la profesión para poder mostrarla.'
      : mostrarWhatsapp && !cel ? 'Escribe el celular para poder mostrar el WhatsApp.'
        : null

  const rutaActual = ficha.tieneFoto ? `${rutas.foto}${rutas.foto.includes('?') ? '&' : '?'}v=${ficha.fotoSha256?.slice(0, 8) ?? ''}` : null
  // Foto para la vista previa: la nueva recortada o la guardada
  const nueva = useMemo(() => (foto.archivo ? URL.createObjectURL(foto.archivo) : null), [foto.archivo])
  useEffect(() => () => { if (nueva) URL.revokeObjectURL(nueva) }, [nueva])
  const [guardada, setGuardada] = useState<string | null>(null)
  useEffect(() => {
    if (!rutaActual) return
    let vivo = true
    let creada: string | null = null
    urlDeImagen(rutaActual).then((u) => { creada = u; if (vivo) setGuardada(u); else URL.revokeObjectURL(u) }).catch(() => {})
    return () => { vivo = false; if (creada) URL.revokeObjectURL(creada); setGuardada(null) }
  }, [rutaActual])
  const fotoVista = nueva ?? (foto.quitar ? null : guardada)

  const sugerida = cuentas?.find((c) => c.cargo.trim().toLowerCase() === ficha.cargo.trim().toLowerCase())

  async function guardar() {
    if (problema) { setError(problema); return }
    setGuardando(true)
    setError(null)
    try {
      if (foto.archivo) {
        const fd = new FormData()
        fd.append('foto', foto.archivo)
        await api(rutas.foto, { method: 'POST', body: fd })
      } else if (foto.quitar) {
        await api(rutas.foto, { method: 'DELETE' })
      }
      const r = await api<Ficha>(rutas.datos, {
        method: 'PUT',
        body: { profesion: prof || null, celular: cel || null, mostrarFoto, mostrarProfesion: mostrarProfesion && !!prof, mostrarWhatsapp: mostrarWhatsapp && !!cel, usuarioId },
      })
      alGuardar(r)
    } catch (e) {
      setError(mensajeDeError(e))
    } finally {
      setGuardando(false)
    }
  }

  const campo = 'w-full rounded-lg border-0 px-3 py-2 text-sm text-slate-900 ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-marca-600'
  const etiqueta = 'block text-xs font-semibold uppercase tracking-wide text-slate-500'
  const nombre = nombrePropio(ficha.nombre ?? '') || 'Por designar'

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
      <div className="space-y-4">
        <SubidorImagen etiqueta={propia ? 'Mi foto' : 'Foto'} formato={FORMATO_FOTO_EQUIPO} nombreArchivo={`equipo_${ficha.orden}`}
          rutaActual={rutaActual} valor={foto} alCambiar={setFoto}
          ayuda="JPG, PNG o WebP de hasta 5 MB, de frente y con buena luz. Se recorta vertical (4:5) en 480 × 600 px."
          vistas={(url) => <TarjetaPrevia foto={url} cargo={ficha.cargo} nombre={nombre} />} />

        <label className="block space-y-1"><span className={etiqueta}>Profesión (opcional)</span>
          <input className={campo} value={profesion} maxLength={120} placeholder="Por ejemplo: Licenciada en Enfermería" onChange={(e) => setProfesion(e.target.value)} />
        </label>
        <label className="block space-y-1"><span className={etiqueta}>Celular (WhatsApp)</span>
          <input className={campo} value={celular} inputMode="numeric" maxLength={11} placeholder="9 cifras" aria-invalid={!celValido}
            onChange={(e) => setCelular(e.target.value.replace(/[^\d ]/g, ''))} />
          {!celValido && <span className="text-xs text-red-600">Debe tener 9 cifras y empezar con 9.</span>}
          {!propia && !mostrarWhatsapp && <span className="block text-xs text-slate-500">Mientras no se autorice, el número solo lo ve la directiva en el panel.</span>}
        </label>

        <fieldset className="space-y-2 rounded-xl bg-slate-50 p-3 ring-1 ring-slate-200">
          <legend className="px-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Qué se muestra en la web</legend>
          <Casilla marcada={mostrarFoto} alCambiar={setMostrarFoto} texto={propia ? 'Mostrar mi foto' : 'Mostrar la foto'}
            nota={!ficha.tieneFoto && !foto.archivo ? 'Sin foto se ven las iniciales.' : undefined} />
          <Casilla marcada={mostrarProfesion} alCambiar={setMostrarProfesion}
            texto={propia ? 'Autorizo mostrar mi profesión' : 'La persona autorizó mostrar su profesión'}
            nota={mostrarProfesion && (!ficha.mostrarProfesion || profCambio) ? 'Al guardar se registra la autorización con tu nombre y la fecha.' : autorizadoTexto(mostrarProfesion ? ficha.profesionAutorizada : null) ?? undefined} />
          <Casilla marcada={mostrarWhatsapp} alCambiar={setMostrarWhatsapp}
            texto={propia ? 'Autorizo mostrar mi WhatsApp' : 'La persona autorizó mostrar su WhatsApp'}
            nota={mostrarWhatsapp && (!ficha.mostrarWhatsapp || celCambio) ? 'Al guardar se registra la autorización con tu nombre y la fecha.' : autorizadoTexto(mostrarWhatsapp ? ficha.whatsappAutorizado : null) ?? undefined} />
          {(ficha.mostrarProfesion || ficha.mostrarWhatsapp) && (
            <p className="text-xs text-slate-500">Si se desmarca, deja de verse en la web al guardar y se borra la autorización.</p>
          )}
        </fieldset>

        {cuentas && (
          <label className="block space-y-1"><span className={etiqueta}>Cuenta del sistema (para que la persona edite su ficha)</span>
            <select className={campo} value={usuarioId ?? ''} onChange={(e) => setUsuarioId(e.target.value ? Number(e.target.value) : null)}>
              <option value="">Sin vincular: solo la edita quien administra la web</option>
              {cuentas.map((c) => <option key={c.id} value={c.id}>{nombrePropio(c.nombre)} · {c.cargo}{c.id === sugerida?.id ? ' (sugerida)' : ''}</option>)}
            </select>
            <span className="block text-xs text-slate-500">La persona vinculada ve «Mi ficha web» en Herramientas y puede cambiar su foto y lo que autoriza.</span>
          </label>
        )}

        {error && <Aviso>{error}</Aviso>}
        <div className="flex flex-wrap justify-end gap-2 border-t border-slate-100 pt-4">
          {alCancelar && <Boton variante="secundario" onClick={alCancelar} disabled={guardando}>Cancelar</Boton>}
          <Boton onClick={guardar} cargando={guardando}>Guardar y publicar</Boton>
        </div>
      </div>

      <div className="space-y-2 md:sticky md:top-4 md:self-start">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
          <span className="size-2 rounded-full bg-emerald-500" aria-hidden />Así se verá en «Nuestro equipo»
        </p>
        <TarjetaPrevia foto={mostrarFoto ? fotoVista : null} cargo={ficha.cargo} nombre={nombre}
          profesion={mostrarProfesion && prof ? prof : null} whatsapp={mostrarWhatsapp && celValido && cel ? cel : null} />
      </div>
    </div>
  )
}

function Casilla({ marcada, alCambiar, texto, nota }: { marcada: boolean; alCambiar: (v: boolean) => void; texto: string; nota?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5 text-sm text-slate-800">
      <input type="checkbox" className="mt-0.5 size-4 flex-none accent-marca-700" checked={marcada} onChange={(e) => alCambiar(e.target.checked)} />
      <span>{texto}{nota && <span className="block text-xs text-slate-500">{nota}</span>}</span>
    </label>
  )
}

/** Vista previa con los colores de la tarjeta pública. */
export function TarjetaPrevia({ foto, cargo, nombre, profesion, whatsapp }: { foto: string | null; cargo: string; nombre: string; profesion?: string | null; whatsapp?: string | null }) {
  return (
    <div className="rounded-2xl bg-[#0b1d4a] p-5 text-center text-white">
      <div className="mx-auto mb-3 grid aspect-[4/5] w-28 place-items-center overflow-hidden rounded-xl bg-[#1f3b7a] text-2xl font-bold text-[#f7d154] ring-2 ring-[#f7d154]/60">
        {foto ? <img src={foto} alt="" className="size-full object-cover" /> : iniciales(nombre)}
      </div>
      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#f7d154]">{cargo}</p>
      <p className="mt-1 font-semibold">{nombre}</p>
      {profesion && <p className="mt-0.5 text-xs text-[#c9d3ea]">{profesion}</p>}
      {whatsapp && (
        <span className="boton-wa mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
          WhatsApp {whatsapp.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3')}
        </span>
      )}
    </div>
  )
}

/** Miniatura para listas del panel (con la huella en la ruta para ver al instante una foto nueva). */
export function MiniaturaFicha({ ficha, rutaFoto }: { ficha: Ficha; rutaFoto: string }) {
  return ficha.tieneFoto
    ? <ImagenProtegida ruta={`${rutaFoto}${rutaFoto.includes('?') ? '&' : '?'}v=${ficha.fotoSha256?.slice(0, 8) ?? ''}`} alt="" className="aspect-[4/5] w-11 flex-none rounded-lg object-cover ring-1 ring-slate-200" />
    : <span className="grid aspect-[4/5] w-11 flex-none place-items-center rounded-lg bg-marca-50 text-xs font-bold text-marca-700" aria-hidden>{iniciales(ficha.nombre)}</span>
}
