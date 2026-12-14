/**
 * Ingreso del afiliado: 1) escribe su documento y le llega un código de 6 dígitos a su correo; 2) escribe el código.
 * La pantalla dice lo mismo exista o no el afiliado: así nadie puede averiguar quién está afiliado.
 */
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router'
import { Aviso, Campo } from '../../components/ui'
import { ApiError, mensajeDeError } from '../../lib/api'
import BotonBrillo from '../BotonBrillo'
import { solicitarCodigo, verificarCodigo, type Solicitud } from './api'

const error = (e: unknown) => (e instanceof ApiError && e.status === 0 ? 'No pudimos conectarnos. Intenta en unos minutos.' : mensajeDeError(e))

export default function IngresoAfiliado() {
  const navegar = useNavigate()
  const [documento, setDocumento] = useState('')
  const [solicitud, setSolicitud] = useState<Solicitud | null>(null)
  const [codigo, setCodigo] = useState('')
  const [recordar, setRecordar] = useState(false)
  const [espera, setEspera] = useState(0)
  const [aviso, setAviso] = useState<string | null>(null)
  const [fallo, setFallo] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const campoCodigo = useRef<HTMLInputElement>(null)

  // Cuenta regresiva para poder pedir otro código
  useEffect(() => {
    if (espera <= 0) return
    const t = setTimeout(() => setEspera((s) => s - 1), 1000)
    return () => clearTimeout(t)
  }, [espera])

  const doc = documento.replace(/\D/g, '')

  async function pedir(e?: FormEvent) {
    e?.preventDefault()
    setFallo(null); setAviso(null)
    if (doc.length < 8 || doc.length > 12) { setFallo('Escribe tu DNI (8 dígitos) o tu Carnet de Extranjería.'); return }
    setEnviando(true)
    try {
      const s = await solicitarCodigo(doc)
      setSolicitud(s); setCodigo(''); setEspera(s.reenviarEnSegundos)
      if (e === undefined) setAviso('Te enviamos un código nuevo. El anterior ya no sirve.')
      setTimeout(() => campoCodigo.current?.focus(), 50)
    } catch (err) {
      setFallo(error(err))
    } finally {
      setEnviando(false)
    }
  }

  async function ingresar(e: FormEvent) {
    e.preventDefault()
    if (!solicitud) return
    setFallo(null); setAviso(null)
    if (!/^\d{6}$/.test(codigo)) { setFallo('El código tiene 6 dígitos.'); return }
    setEnviando(true)
    try {
      await verificarCodigo({ documento: doc, desafio: solicitud.desafio, codigo, recordar })
      navegar('/mi-cuenta', { replace: true })
    } catch (err) {
      setFallo(error(err)); setCodigo('')
      campoCodigo.current?.focus()
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="bg-marca-50 noche:bg-marca-900">
      <div className="mx-auto grid max-w-5xl gap-10 px-4 py-14 md:grid-cols-[1fr_1.1fr] md:py-20">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Afiliados</p>
          <h1 className="titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 noche:text-[#E6EEF8]">Ingresa a tu cuenta</h1>
          <p className="mt-5 text-slate-700 noche:text-[#E6EEF8]">
            Sin contraseñas: escribe tu documento y te enviamos un código de 6 dígitos al correo que registraste en el sindicato.
          </p>
          <ul className="mt-5 space-y-2 text-sm text-slate-600 noche:text-[#A9BCD6]">
            <li>• El código vence en 10 minutos y sirve una sola vez.</li>
            <li>• Nunca te lo pediremos por teléfono ni por WhatsApp: no lo compartas.</li>
            <li>• ¿Cambiaste de correo o no tienes uno registrado? Pide a tu delegado que lo actualice.</li>
          </ul>
          <p className="mt-6 text-sm text-slate-600 noche:text-[#A9BCD6]">
            ¿Solo quieres ver tu Presente Navideño? <Link to="/consulta" className="font-semibold text-marca-700 noche:text-[#7DB8F2] hover:underline">Usa Mi consulta</Link>.
          </p>
        </div>

        <div className="rounded-2xl border-t-4 border-oro-500 bg-white p-6 shadow-sm ring-1 ring-slate-200 noche:bg-[#0A2560] noche:ring-white/10">
          {!solicitud ? (
            <form onSubmit={pedir} className="space-y-4" noValidate>
              {fallo && <Aviso>{fallo}</Aviso>}
              <Campo etiqueta="DNI o Carnet de Extranjería" name="documento" inputMode="numeric" autoComplete="username"
                maxLength={12} value={documento} onChange={(e) => setDocumento(e.target.value.replace(/\D/g, ''))} />
              <BotonBrillo type="submit" tono="solido" cargando={enviando} className="w-full">Enviarme el código</BotonBrillo>
            </form>
          ) : (
            <form onSubmit={ingresar} className="space-y-4" noValidate>
              <div className="rounded-xl bg-marca-50 p-4 text-sm text-slate-700 ring-1 ring-marca-600/15 noche:bg-white/5 noche:text-[#E6EEF8] noche:ring-white/10" role="status">
                <b className="block text-marca-900 noche:text-white">Revisa tu correo</b>
                Si el documento <b>{doc.replace(/\d(?=\d{4})/g, '•')}</b> está registrado con un correo, te llegará un código de 6 dígitos
                en unos segundos. Mira también en «Spam» o «Promociones».
              </div>
              {aviso && <Aviso tipo="exito">{aviso}</Aviso>}
              {fallo && <Aviso>{fallo}</Aviso>}
              <div>
                <label htmlFor="codigo" className="mb-1 block text-sm font-medium text-slate-700 noche:text-[#E6EEF8]">Código de 6 dígitos</label>
                <input ref={campoCodigo} id="codigo" name="codigo" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                  value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 6))} placeholder="••••••"
                  className="block w-full rounded-xl border-0 bg-white py-3 text-center font-mono text-3xl font-bold tracking-[.5em] text-marca-900 shadow-sm ring-1 ring-inset ring-slate-300 placeholder:text-slate-300 focus:ring-2 focus:ring-inset focus:ring-marca-600 noche:bg-[#061E54] noche:text-white noche:ring-white/20" />
              </div>
              <label className="flex items-start gap-2 text-sm text-slate-700 noche:text-[#E6EEF8]">
                <input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} className="mt-0.5 rounded border-slate-300" />
                <span>Mantener la sesión en este dispositivo (30 días). <span className="text-slate-500 noche:text-[#A9BCD6]">No lo marques en una computadora compartida.</span></span>
              </label>
              <BotonBrillo type="submit" tono="solido" cargando={enviando} disabled={codigo.length !== 6} className="w-full">Ingresar</BotonBrillo>
              <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <button type="button" onClick={() => { setSolicitud(null); setFallo(null); setAviso(null) }}
                  className="font-semibold text-marca-700 hover:underline noche:text-[#7DB8F2]">← Usar otro documento</button>
                <button type="button" disabled={espera > 0 || enviando} onClick={() => pedir()}
                  className="font-semibold text-marca-700 hover:underline disabled:cursor-not-allowed disabled:text-slate-400 disabled:no-underline noche:text-[#7DB8F2]">
                  {espera > 0 ? `Reenviar código en ${espera} s` : 'Reenviar código'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </main>
  )
}
