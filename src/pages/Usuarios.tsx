import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Aviso, Boton, Campo, Cargando, Dialogo, Encabezado, Insignia, Selector, Tarjeta } from '../components/ui'
import { ImagenProtegida, type ValorImagen } from '../components/ImagenSubida'
import { SubidorImagen } from '../components/SubidorImagen'
import { FORMATO_FOTO_USUARIO } from '../components/formatosImagen'
import { VistasFotoUsuario } from '../components/VistasImagen'
import { useMensaje } from '../components/Toasts'
import { api, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { fechaHora } from '../lib/formato'
import type { Cargo, ClaveTemporal, Usuario } from '../lib/tipos'
import NuevoCargo from './NuevoCargo'

const NUEVO_CARGO = '__nuevo__'

/** Cuentas de acceso de la directiva. Solo la SG (y la SSG) las crea; cada cargo tiene sus permisos según la matriz aprobada. */
export default function Usuarios() {
  const { tiene } = useAuth()
  const qc = useQueryClient()
  const puedeEditar = tiene('USUARIOS:EDITAR')
  const [formulario, setFormulario] = useState<Usuario | 'nuevo' | null>(null)
  const [clave, setClave] = useState<{ titulo: string; datos: ClaveTemporal } | null>(null)
  const setMensaje = useMensaje()
  const [verDesactivadas, setVerDesactivadas] = useState(false)

  const usuarios = useQuery({ queryKey: ['usuarios'], queryFn: () => api<Usuario[]>('/api/usuarios') })
  const fotos = useQuery({ queryKey: ['usuarios-fotos'], queryFn: () => api<number[]>('/api/usuarios/fotos') })
  const conFoto = new Set(fotos.data ?? [])
  const cargos = useQuery({ queryKey: ['cargos'], queryFn: () => api<Cargo[]>('/api/usuarios/cargos'), staleTime: Infinity })
  const nombreCargo = (c: string) => cargos.data?.find((x) => x.codigo === c)?.nombre ?? c
  const { sesion } = useAuth()
  const esSG = sesion?.cargo === 'SG'
  const [verCargos, setVerCargos] = useState(false)
  const cuentasDe = (c: string) => (usuarios.data ?? []).filter((u) => u.activo && u.cargo === c).length

  const refrescar = () => { qc.invalidateQueries({ queryKey: ['usuarios'] }); qc.invalidateQueries({ queryKey: ['usuarios-fotos'] }) }
  const fallo = (e: unknown) => setMensaje({ tipo: 'error', texto: mensajeDeError(e) })

  const restablecer = useMutation({
    mutationFn: (u: Usuario) => api<ClaveTemporal>(`/api/usuarios/${u.id}/restablecer-clave`, { method: 'POST' }),
    onSuccess: (r) => { setClave({ titulo: 'Contraseña restablecida', datos: r }); setMensaje(null); refrescar() },
    onError: fallo,
  })
  const desactivar = useMutation({
    mutationFn: (u: Usuario) => api(`/api/usuarios/${u.id}`, { method: 'DELETE' }),
    onSuccess: () => { setMensaje({ tipo: 'exito', texto: 'Cuenta desactivada: ya no puede iniciar sesión.' }); refrescar() },
    onError: fallo,
  })
  const activar = useMutation({
    mutationFn: (u: Usuario) => api(`/api/usuarios/${u.id}/activar`, { method: 'PATCH' }),
    onSuccess: () => { setMensaje({ tipo: 'exito', texto: 'Cuenta reactivada.' }); refrescar() },
    onError: fallo,
  })

  return (
    <>
      <Encabezado
        titulo="Usuarios"
        descripcion="Cuentas de la directiva. Cada cargo tiene los permisos de la matriz aprobada. Las cuentas no se borran: se desactivan."
        acciones={puedeEditar && (
          <>
            {esSG && <Boton variante="secundario" onClick={() => setVerCargos(true)}>Cargos y permisos</Boton>}
            <Boton onClick={() => setFormulario('nuevo')}>+ Nueva cuenta</Boton>
          </>
        )}
      />

      <Tarjeta
        titulo={usuarios.data ? `${usuarios.data.filter((u) => u.activo).length} cuenta(s) activa(s)` : 'Cuentas'}
        accion={
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={verDesactivadas} onChange={(e) => setVerDesactivadas(e.target.checked)} className="rounded border-slate-300" />
            Ver desactivadas ({usuarios.data?.filter((u) => !u.activo).length ?? 0})
          </label>
        }
      >
        {usuarios.isLoading && <Cargando />}
        {usuarios.error && <Aviso>{mensajeDeError(usuarios.error)}</Aviso>}
        {usuarios.data && (
          <div className="-mx-5 overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="text-left text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Persona</th>
                  <th className="px-2 py-3">Cargo</th>
                  <th className="px-2 py-3">Estado</th>
                  <th className="px-2 py-3">Último ingreso</th>
                  <th className="px-5 py-3"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usuarios.data.filter((u) => verDesactivadas || u.activo).map((u) => (
                  <tr key={u.id} className={u.activo ? '' : 'text-slate-400'}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {conFoto.has(u.id)
                          ? <ImagenProtegida ruta={`/api/usuarios/${u.id}/foto`} alt="" className="size-10 flex-none rounded-full object-cover ring-2 ring-oro-500" />
                          : <span className="grid size-10 flex-none place-items-center rounded-full bg-marca-50 text-xs font-semibold text-marca-700 ring-1 ring-marca-600/20" aria-hidden>
                              {u.nombreCompleto.split(/\s+/).slice(0, 2).map((p) => p[0]).join('')}
                            </span>}
                        <div>
                          <span className="block font-medium text-slate-800">{u.nombreCompleto}</span>
                          <span className="block text-xs text-slate-500">DNI {u.dni}{u.email ? ` · ${u.email}` : ''}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-3">{nombreCargo(u.cargo)}</td>
                    <td className="space-x-1 px-2 py-3">
                      <Insignia valor={u.activo ? 'ACTIVO' : 'DESACTIVADA'} />
                      {u.bloqueado && <Insignia valor="BLOQUEADA" />}
                      {u.activo && u.debeCambiarClave && <span className="text-xs text-amber-700">Clave temporal</span>}
                    </td>
                    <td className="tabular px-2 py-3 text-slate-500">{u.ultimoIngreso ? fechaHora(u.ultimoIngreso) : 'Nunca'}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right">
                      {puedeEditar && (
                        <div className="flex justify-end gap-1">
                          {u.activo ? (
                            <>
                              <Boton variante="fantasma" onClick={() => setFormulario(u)}>Editar</Boton>
                              <Boton variante="fantasma" cargando={restablecer.isPending && restablecer.variables?.id === u.id}
                                onClick={() => confirm(`¿Generar una contraseña temporal nueva para ${u.nombreCompleto}? La actual dejará de funcionar.`) && restablecer.mutate(u)}>
                                Restablecer clave
                              </Boton>
                              <Boton variante="fantasma" className="text-red-700 hover:bg-red-50"
                                onClick={() => confirm(`¿Desactivar la cuenta de ${u.nombreCompleto}? No podrá iniciar sesión.`) && desactivar.mutate(u)}>
                                Desactivar
                              </Boton>
                            </>
                          ) : (
                            <Boton variante="fantasma" onClick={() => activar.mutate(u)}>Reactivar</Boton>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Tarjeta>

      <Dialogo abierto={formulario !== null} titulo={formulario && formulario !== 'nuevo' ? 'Editar cuenta' : 'Nueva cuenta'} alCerrar={() => setFormulario(null)}>
        <FormularioUsuario
          key={formulario && formulario !== 'nuevo' ? formulario.id : 'nuevo'}
          existente={formulario && formulario !== 'nuevo' ? formulario : null}
          cargos={cargos.data ?? []}
          cuentasDe={cuentasDe}
          tieneFoto={formulario && formulario !== 'nuevo' ? conFoto.has(formulario.id) : false}
          alCerrar={() => setFormulario(null)}
          alCrear={(r) => { setClave({ titulo: 'Cuenta creada', datos: r }); refrescar() }}
          alEditar={() => { setMensaje({ tipo: 'exito', texto: 'Cuenta actualizada. Los cambios de cargo valen desde su próximo inicio de sesión.' }); refrescar() }}
        />
      </Dialogo>

      <Dialogo abierto={verCargos} titulo="Cargos y permisos" ancho="amplio" alCerrar={() => setVerCargos(false)}>
        {verCargos && <ListaCargos cargos={cargos.data ?? []} cuentasDe={cuentasDe} />}
      </Dialogo>

      <Dialogo abierto={clave !== null} titulo={clave?.titulo ?? ''} alCerrar={() => setClave(null)}>
        {clave && <ClaveUnaVez datos={clave.datos} alCerrar={() => setClave(null)} />}
      </Dialogo>
    </>
  )
}

/** Todos los cargos con cuántas cuentas tienen; cada uno se puede editar (solo la SG). */
function ListaCargos({ cargos, cuentasDe }: { cargos: Cargo[]; cuentasDe: (c: string) => number }) {
  const [editando, setEditando] = useState<Cargo | null>(null)
  const [creando, setCreando] = useState(false)
  const alGuardar = useAlGuardarCargo()
  if (editando || creando) {
    return (
      <NuevoCargo key={editando?.codigo ?? 'nuevo'} cargos={cargos} existente={editando ?? undefined} cuentas={editando ? cuentasDe(editando.codigo) : 0}
        alCancelar={() => { setEditando(null); setCreando(false) }}
        alCrear={(c) => { alGuardar(c, !!editando); setEditando(null); setCreando(false) }} />
    )
  }
  return (
    <div className="space-y-3">
      <p className="text-sm text-slate-600">Cambia el nombre de un cargo o lo que puede hacer en cada módulo. El código no cambia.</p>
      <ul className="divide-y divide-slate-100 rounded-xl ring-1 ring-slate-200">
        {cargos.map((c) => (
          <li key={c.codigo} className="flex items-center gap-3 px-3 py-2.5">
            <span className="w-14 shrink-0 font-mono text-xs text-slate-500">{c.codigo}</span>
            <span className="min-w-0 flex-1 text-sm font-medium text-slate-800">{c.nombre}</span>
            <span className="text-xs text-slate-500">{cuentasDe(c.codigo)} cuenta{cuentasDe(c.codigo) === 1 ? '' : 's'}</span>
            <Boton variante="fantasma" onClick={() => setEditando(c)}>Editar</Boton>
          </li>
        ))}
      </ul>
      <div className="flex justify-end"><Boton variante="secundario" onClick={() => setCreando(true)}>+ Nuevo cargo</Boton></div>
    </div>
  )
}

/** Después de crear o editar un cargo: refresca las listas y avisa. */
function useAlGuardarCargo() {
  const qc = useQueryClient()
  const setMensaje = useMensaje()
  return (c: Cargo, editado: boolean) => {
    for (const k of ['cargos', 'matriz-permisos', 'cargos-nombres', 'usuarios']) qc.invalidateQueries({ queryKey: [k] })
    setMensaje({ tipo: 'exito', texto: editado
      ? `Cargo «${c.nombre}» actualizado. Los permisos nuevos valen desde el próximo inicio de sesión de sus cuentas.`
      : `Cargo «${c.nombre}» creado.` })
  }
}

function FormularioUsuario({ existente, cargos, cuentasDe, tieneFoto, alCerrar, alCrear, alEditar }: {
  existente: Usuario | null
  cargos: Cargo[]
  cuentasDe: (c: string) => number
  tieneFoto: boolean
  alCerrar: () => void
  alCrear: (r: ClaveTemporal) => void
  alEditar: () => void
}) {
  const [dni, setDni] = useState(existente?.dni ?? '')
  const [nombre, setNombre] = useState(existente?.nombreCompleto ?? '')
  const [email, setEmail] = useState(existente?.email ?? '')
  const [cargo, setCargo] = useState(existente?.cargo ?? '')
  const [creandoCargo, setCreandoCargo] = useState(false)
  const [editandoCargo, setEditandoCargo] = useState(false)
  const alGuardarCargo = useAlGuardarCargo()
  const { sesion } = useAuth()
  const qc = useQueryClient()
  const setMensaje = useMensaje()
  // Solo la Secretaría General crea cargos (el servidor también lo comprueba)
  const puedeCrearCargo = sesion?.cargo === 'SG'
  const [foto, setFoto] = useState<ValorImagen>({ archivo: null, quitar: false })
  const [error, setError] = useState<string | null>(null)

  const guardar = useMutation({
    mutationFn: async () => {
      const datos = { nombreCompleto: nombre.trim(), email: email.trim() || null, cargo }
      const r = existente
        ? await api(`/api/usuarios/${existente.id}`, { method: 'PUT', body: datos })
        : await api<ClaveTemporal>('/api/usuarios', { method: 'POST', body: { ...datos, dni } })
      const id = existente?.id ?? (r as ClaveTemporal).usuario.id
      if (foto.archivo) {
        const fd = new FormData()
        fd.append('foto', foto.archivo)
        await api(`/api/usuarios/${id}/foto`, { method: 'POST', body: fd })
      } else if (foto.quitar) {
        await api(`/api/usuarios/${id}/foto`, { method: 'DELETE' })
      }
      if (foto.archivo || foto.quitar) dispatchEvent(new Event('foto-actualizada'))
      return r
    },
    onSuccess: (r) => {
      alCerrar()
      if (existente) alEditar()
      else alCrear(r as ClaveTemporal)
    },
    onError: (e) => setError(mensajeDeError(e)),
  })

  function enviar(e: FormEvent) {
    e.preventDefault()
    setError(null)
    guardar.mutate()
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      {error && <Aviso>{error}</Aviso>}
      <Campo etiqueta="DNI" name="dni" inputMode="numeric" maxLength={8} value={dni} disabled={!!existente}
        onChange={(e) => setDni(e.target.value.replace(/\D/g, ''))}
        ayuda={existente ? 'El DNI no se cambia. Si se registró mal, desactiva la cuenta y crea otra.' : undefined} />
      <Campo etiqueta="Apellidos y nombres" name="nombre" maxLength={150} value={nombre} onChange={(e) => setNombre(e.target.value)} />
      <Campo etiqueta="Correo (opcional)" name="email" type="email" maxLength={150} value={email} onChange={(e) => setEmail(e.target.value)} />
      <Selector etiqueta="Cargo" name="cargo" value={cargo}
        onChange={(e) => (e.target.value === NUEVO_CARGO ? setCreandoCargo(true) : setCargo(e.target.value))}>
        <option value="">Elige…</option>
        {cargos.map((c) => <option key={c.codigo} value={c.codigo}>{c.nombre}</option>)}
        {puedeCrearCargo && <option value={NUEVO_CARGO}>+ Nuevo cargo…</option>}
      </Selector>
      {puedeCrearCargo && cargo && (
        <button type="button" onClick={() => setEditandoCargo(true)} className="-mt-2 text-sm font-medium text-marca-700 hover:underline">
          ✎ Editar el cargo «{cargos.find((c) => c.codigo === cargo)?.nombre ?? cargo}» y sus permisos
        </button>
      )}
      <Dialogo abierto={editandoCargo} titulo="Editar cargo y permisos" ancho="amplio" alCerrar={() => setEditandoCargo(false)}>
        {editandoCargo && cargos.find((c) => c.codigo === cargo) && (
          <NuevoCargo cargos={cargos} existente={cargos.find((c) => c.codigo === cargo)} cuentas={cuentasDe(cargo)}
            alCancelar={() => setEditandoCargo(false)}
            alCrear={(c) => { setEditandoCargo(false); alGuardarCargo(c, true) }} />
        )}
      </Dialogo>
      <Dialogo abierto={creandoCargo} titulo="Nuevo cargo" ancho="amplio" alCerrar={() => setCreandoCargo(false)}>
        <NuevoCargo cargos={cargos} alCancelar={() => setCreandoCargo(false)}
          alCrear={(c) => {
            setCreandoCargo(false)
            setCargo(c.codigo)
            qc.invalidateQueries({ queryKey: ['cargos'] })
            qc.invalidateQueries({ queryKey: ['matriz-permisos'] })
            qc.invalidateQueries({ queryKey: ['cargos-nombres'] })
            setMensaje({ tipo: 'exito', texto: `Cargo «${c.nombre}» creado. Ya está elegido en esta cuenta.` })
          }} />
      </Dialogo>
      <SubidorImagen etiqueta="Foto de perfil (opcional)" formato={FORMATO_FOTO_USUARIO}
        nombreArchivo={`usuario_${existente?.id ?? 'nuevo'}`} valor={foto} alCambiar={setFoto}
        rutaActual={existente && tieneFoto ? `/api/usuarios/${existente.id}/foto` : null}
        ayuda="JPG, PNG o WebP de hasta 5 MB, de frente. Se guarda en 400 × 400 px y se muestra en la página pública junto a los comunicados de su cargo."
        vistas={(url) => <VistasFotoUsuario url={url} nombre={nombre} cargo={cargos.find((c) => c.codigo === cargo)?.nombre ?? ''} />} />
      <div className="flex justify-end gap-2">
        <Boton type="button" variante="secundario" onClick={alCerrar}>Cancelar</Boton>
        <Boton type="submit" cargando={guardar.isPending} disabled={(!existente && dni.length !== 8) || !nombre.trim() || !cargo}>
          {existente ? 'Guardar' : 'Crear cuenta'}
        </Boton>
      </div>
    </form>
  )
}

/** La contraseña temporal solo se muestra una vez: no se guarda en ningún lado. */
function ClaveUnaVez({ datos, alCerrar }: { datos: ClaveTemporal; alCerrar: () => void }) {
  const [copiada, setCopiada] = useState(false)
  async function copiar() {
    await navigator.clipboard.writeText(datos.claveTemporal)
    setCopiada(true)
  }
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-600">
        Contraseña temporal de <strong>{datos.usuario.nombreCompleto}</strong> (DNI {datos.usuario.dni}).
        Entrégasela <strong>en persona</strong>; al ingresar por primera vez deberá cambiarla.
      </p>
      <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-4 py-3 ring-1 ring-slate-200">
        <code className="flex-1 text-lg font-semibold tracking-wider text-slate-900">{datos.claveTemporal}</code>
        <Boton variante="secundario" onClick={copiar}>{copiada ? 'Copiada ✓' : 'Copiar'}</Boton>
      </div>
      <Aviso tipo="info">Esta contraseña no se volverá a mostrar. Si se pierde, usa «Restablecer clave».</Aviso>
      <div className="flex justify-end"><Boton onClick={alCerrar}>Entendido</Boton></div>
    </div>
  )
}
