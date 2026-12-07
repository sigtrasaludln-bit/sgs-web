import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { Aviso, Boton, Campo } from '../components/ui'
import { api, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { MarcoAcceso } from './Login'

/** Cambio obligatorio de la contraseña temporal. Luego se vuelve a iniciar sesión con la nueva. */
export default function CambiarClave() {
  const { pendienteCambio, salir } = useAuth()
  const navegar = useNavigate()
  const [actual, setActual] = useState('')
  const [nueva, setNueva] = useState('')
  const [repetir, setRepetir] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  if (!pendienteCambio) return <Navigate to="/ingresar" replace />

  const reglas = [
    { ok: nueva.length >= 10 && nueva.length <= 72, texto: 'Entre 10 y 72 caracteres' },
    { ok: /[A-Za-z]/.test(nueva) && /\d/.test(nueva), texto: 'Letras y números' },
    { ok: nueva.length > 0 && nueva === repetir, texto: 'Las dos nuevas coinciden' },
    { ok: nueva.length > 0 && nueva !== actual, texto: 'Distinta de la temporal' },
  ]
  const valida = reglas.every((r) => r.ok) && actual.length > 0

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!pendienteCambio) return
    setError(null)
    setEnviando(true)
    try {
      await api('/api/auth/cambiar-clave', {
        method: 'POST',
        token: pendienteCambio.token,
        body: { claveActual: actual, claveNueva: nueva },
      })
      salir('Contraseña cambiada. Ingresa con tu nueva contraseña.')
      navegar('/ingresar', { replace: true })
    } catch (err) {
      setError(mensajeDeError(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <MarcoAcceso titulo="Crea tu contraseña">
      <form onSubmit={enviar} className="space-y-4">
        <Aviso tipo="info">
          Hola, {pendienteCambio.nombre}. Antes de continuar, cambia la contraseña temporal que te entregaron.
        </Aviso>
        {error && <Aviso>{error}</Aviso>}
        <Campo etiqueta="Contraseña temporal" name="actual" type="password" autoComplete="current-password" value={actual} onChange={(e) => setActual(e.target.value)} autoFocus />
        <Campo etiqueta="Nueva contraseña" name="nueva" type="password" autoComplete="new-password" value={nueva} onChange={(e) => setNueva(e.target.value)} />
        <Campo etiqueta="Repite la nueva contraseña" name="repetir" type="password" autoComplete="new-password" value={repetir} onChange={(e) => setRepetir(e.target.value)} />
        <ul className="space-y-1 text-xs">
          {reglas.map((r) => (
            <li key={r.texto} className={r.ok ? 'text-emerald-700' : 'text-slate-500'}>
              {r.ok ? '✓' : '○'} {r.texto}
            </li>
          ))}
        </ul>
        <Boton type="submit" className="w-full" cargando={enviando} disabled={!valida}>
          Guardar contraseña
        </Boton>
        <button type="button" onClick={() => salir()} className="w-full text-center text-xs text-slate-500 hover:text-slate-700">
          Cancelar
        </button>
      </form>
    </MarcoAcceso>
  )
}
