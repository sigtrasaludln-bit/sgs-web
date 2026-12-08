import { useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router'
import { Aviso, Boton, Campo } from '../components/ui'
import { mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'

export function MarcoAcceso({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-gradient-to-br from-marca-900 via-marca-800 to-slate-900 px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center text-white">
          <span className="mx-auto grid size-12 place-items-center rounded-xl bg-white/15 text-sm font-bold">SGS</span>
          <p className="mt-3 text-lg font-semibold">SIGTRASALUD Lima Norte</p>
          <p className="text-sm text-marca-100">Sistema de Gestión Sindical</p>
        </div>
        <div className="rounded-2xl bg-white p-6 shadow-xl">
          <h1 className="mb-5 text-base font-semibold text-slate-900">{titulo}</h1>
          {children}
        </div>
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
