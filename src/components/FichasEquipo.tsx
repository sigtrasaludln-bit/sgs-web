import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Aviso, Cargando, Dialogo, Tarjeta } from './ui'
import { useMensaje } from './Toasts'
import { EditorFicha, MiniaturaFicha } from './EditorFicha'
import { rutasPanel, type Cuenta, type Ficha } from '../lib/fichas'
import { api, mensajeDeError } from '../lib/api'
import { nombrePropio } from '../sitio/junta/datos'

type FichasPanel = { fichas: Ficha[]; cuentas: Cuenta[] }

/**
 * «Fotos y datos de Nuestro equipo» en Web: Junta Directiva: una fila por cargo publicado, con lo que se muestra
 * en la web y un botón para editar su ficha. hayCambios: hay nombres sin publicar (la lista es la de la Junta publicada).
 */
export default function FichasEquipo({ puedeEditar, hayCambios }: { puedeEditar: boolean; hayCambios: boolean }) {
  const qc = useQueryClient()
  const setMensaje = useMensaje()
  const consulta = useQuery({ queryKey: ['junta-fichas'], queryFn: () => api<FichasPanel>('/api/junta/fichas') })
  const [editando, setEditando] = useState<Ficha | null>(null)

  return (
    <Tarjeta titulo="Fotos y datos de «Nuestro equipo»" accion={<span className="text-xs text-slate-500">Página Nosotros</span>}>
      <p className="mb-3 text-sm text-slate-600">
        La profesión y el WhatsApp de cada persona están ocultos hasta que ella lo autorice. Al cambiar la persona de un cargo,
        su ficha se oculta sola para revisarla.
      </p>
      {hayCambios && <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800 ring-1 ring-amber-200">Hay cambios de cargos sin publicar: esta lista es la de la Junta publicada.</p>}
      {consulta.isPending ? <Cargando />
        : consulta.isError ? <Aviso>{mensajeDeError(consulta.error)}</Aviso>
          : (
            <ul className="divide-y divide-slate-100">
              {consulta.data.fichas.map((f) => (
                <li key={f.cargo} className="flex items-center gap-3 py-2.5">
                  <MiniaturaFicha ficha={f} rutaFoto={rutasPanel(f.cargo).foto} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold uppercase tracking-wide text-slate-500">{f.cargo}</p>
                    <p className="truncate text-sm font-medium text-slate-900">{f.nombre ? nombrePropio(f.nombre) : 'Por designar'}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <Estado si={f.tieneFoto && f.mostrarFoto} texto="Foto" no={f.tieneFoto ? 'Foto oculta' : 'Sin foto'} />
                      <Estado si={f.mostrarProfesion} texto="Profesión" no={f.profesion ? 'Profesión sin autorizar' : 'Sin profesión'} />
                      <Estado si={f.mostrarWhatsapp} texto="WhatsApp" no={f.celular ? 'WhatsApp sin autorizar' : 'Sin celular'} />
                      {f.usuarioNombre && <span className="rounded-full bg-marca-50 px-2 py-0.5 text-[11px] font-medium text-marca-700">Cuenta: {nombrePropio(f.usuarioNombre)}</span>}
                    </div>
                  </div>
                  {puedeEditar && f.nombre && (
                    <button type="button" onClick={() => setEditando(f)}
                      className="flex-none rounded-lg px-3 py-1.5 text-sm font-medium text-marca-700 ring-1 ring-inset ring-marca-600/30 hover:bg-marca-50">Editar</button>
                  )}
                </li>
              ))}
            </ul>
          )}

      <Dialogo abierto={!!editando} titulo={editando ? `${editando.cargo} · ${nombrePropio(editando.nombre ?? '')}` : ''} ancho="amplio" alCerrar={() => setEditando(null)}>
        {editando && consulta.data && (
          <EditorFicha key={editando.cargo} ficha={editando} rutas={rutasPanel(editando.cargo)} cuentas={consulta.data.cuentas}
            alCancelar={() => setEditando(null)}
            alGuardar={() => {
              setEditando(null)
              qc.invalidateQueries({ queryKey: ['junta-fichas'] })
              qc.invalidateQueries({ queryKey: ['publico-junta'] })
              setMensaje({ tipo: 'exito', texto: 'Guardado: «Nuestro equipo» ya muestra la ficha actualizada.' })
            }} />
        )}
      </Dialogo>
    </Tarjeta>
  )
}

function Estado({ si, texto, no }: { si: boolean; texto: string; no: string }) {
  return si
    ? <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">✓ {texto} visible</span>
    : <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-500">{no}</span>
}
