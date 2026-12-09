import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import { Aviso, Boton, Campo } from '../components/ui'
import { mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import Sello from '../sitio/sello/Sello'

export function MarcoAcceso({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-[radial-gradient(circle_at_50%_30%,#0B4DA2_0,#061E54_65%)] px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center text-white">
          <Link to="/" aria-label="Ir a la página principal" title="Ir a la página principal"
            className="mx-auto block w-40 rounded-full transition hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-oro-300">
            <Sello tema="oscuro" className="sello-aparece w-full" />
          </Link>
          <p className="mt-2 text-lg font-semibold">SIGTRASALUD Lima Norte</p>
          <p className="text-sm text-marca-100">Sistema de Gestión Sindical</p>
        </div>
        <div className="rounded-2xl border-t-4 border-oro-500 bg-white p-6 shadow-xl">
          <h1 className="mb-5 text-base font-semibold text-slate-900">{titulo}</h1>
          {children}
        </div>
        <Link to="/" aria-label="Volver a la página principal" title="Volver a la página principal"
          className="mx-auto mt-8 grid size-16 place-items-center rounded-full bg-marca-600 text-white shadow-lg ring-2 ring-oro-500 transition hover:scale-105 hover:bg-marca-700 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-oro-300">
          <svg viewBox="0 0 24 24" className="size-8" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M19 12H5M12 19l-7-7 7-7" />
          </svg>
        </Link>
      </div>
    </div>
  )
}

export default function Login() {
  const { ingresar, aviso, limpiarAviso } = useAuth()
  const navegar = useNavigate()
  const [dni, setDni] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    limpiarAviso()
    setEnviando(true)
    try {
      const s = await ingresar(dni.trim(), clave)
      navegar(s.debeCambiarClave ? '/cambiar-clave' : '/panel', { replace: true })
    } catch (err) {
      setError(mensajeDeError(err))
      setClave('')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <MarcoAcceso titulo="Iniciar sesión">
      <form onSubmit={enviar} className="space-y-4" noValidate>
        {aviso && <Aviso tipo="info">{aviso}</Aviso>}
        {error && <Aviso>{error}</Aviso>}
        <Campo
          etiqueta="DNI"
          name="dni"
          inputMode="numeric"
          autoComplete="username"
          maxLength={8}
          value={dni}
          onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))}
          required
          autoFocus
        />
        <Campo
          etiqueta="Contraseña"
          name="clave"
          type="password"
          autoComplete="current-password"
          value={clave}
          onChange={(e) => setClave(e.target.value)}
          required
        />
        <Boton type="submit" className="w-full" cargando={enviando} disabled={dni.length !== 8 || !clave}>
          Ingresar
        </Boton>
        <p className="text-center text-xs text-slate-500">
          ¿Olvidaste tu contraseña? Pide a la Secretaría General que la restablezca.
        </p>
      </form>
    </MarcoAcceso>
  )
}
