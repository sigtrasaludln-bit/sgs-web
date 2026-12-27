import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Aviso, Cargando, Encabezado, Tarjeta } from '../components/ui'
import { useMensaje } from '../components/Toasts'
import { EditorFicha } from '../components/EditorFicha'
import { RUTAS_MI_FICHA, type Ficha } from '../lib/fichas'
import { api, mensajeDeError } from '../lib/api'

/**
 * «Mi ficha web»: la persona de la Junta cambia su propia foto, profesión y celular, y decide qué se publica
 * en «Nuestro equipo». Solo si quien administra la web vinculó su cuenta al cargo (Web: Junta Directiva).
 */
export default function MiFicha() {
  const qc = useQueryClient()
  const setMensaje = useMensaje()
  const consulta = useQuery({ queryKey: ['mi-ficha'], queryFn: () => api<Ficha | undefined>('/api/mi-ficha').then((f) => f ?? null) })

  return (
    <div className="space-y-6">
      <Encabezado titulo="Mi ficha en la web"
        descripcion="Tu foto y tus datos en «Nuestro equipo» de la página Nosotros. Tu profesión y tu WhatsApp solo se muestran si tú lo autorizas." />
      {consulta.isPending ? <Cargando />
        : consulta.isError ? <Aviso>{mensajeDeError(consulta.error)}</Aviso>
          : !consulta.data ? (
            <Tarjeta>
              <p className="text-sm text-slate-700">Tu cuenta todavía no está vinculada a un cargo de la Junta Directiva.</p>
              <p className="mt-1 text-sm text-slate-500">Pide a quien administra la web que la vincule en «Junta Directiva» → «Fotos y datos de Nuestro equipo».</p>
            </Tarjeta>
          ) : (
            <Tarjeta titulo={`${consulta.data.cargo}`}>
              <EditorFicha key={consulta.data.actualizadoEn ?? 'nueva'} ficha={consulta.data} rutas={RUTAS_MI_FICHA} propia
                alGuardar={(f) => {
                  qc.setQueryData(['mi-ficha'], f)
                  qc.invalidateQueries({ queryKey: ['publico-junta'] })
                  setMensaje({ tipo: 'exito', texto: 'Guardado: tu ficha ya está actualizada en la web.' })
                }} />
            </Tarjeta>
          )}
    </div>
  )
}
