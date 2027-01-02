/**
 * Página /agenda: la agenda completa del sindicato.
 * Sin sesión se ven los eventos públicos (y un aviso de cuántos hay para afiliados); con la sesión de «Mi cuenta»
 * también los de afiliados. Lo decide el servidor con la cookie del portal; esta página no filtra nada.
 */
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { Aviso } from '../../components/ui'
import { mensajeDeError } from '../../lib/api'
import AgendaFlujo from './AgendaFlujo'
import { agendaSegunSesion, hoyLima, mesActual } from './datos'

export default function PaginaAgenda() {
  const [mes, setMes] = useState(mesActual)
  const datos = useQuery({ queryKey: ['agenda', mes], queryFn: () => agendaSegunSesion(mes), placeholderData: keepPreviousData, staleTime: 60_000 })

  useEffect(() => {
    const previo = document.title
    document.title = 'Agenda · SIGTRASALUD Lima Norte'
    return () => { document.title = previo }
  }, [])

  const d = datos.data
  return (
    <main className="bg-marca-50/60 noche:bg-marca-900">
      <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
        <p className="text-sm text-slate-500 noche:text-[#A9BCD6]"><Link to="/" className="text-marca-700 hover:underline noche:text-[#7DB8F2]">Inicio</Link> › Agenda</p>
        <p className="mt-6 text-sm font-semibold uppercase tracking-wider text-marca-700 noche:text-[#7DB8F2]">Agenda sindical</p>
        <h1 className="titulo-seccion mt-1 text-3xl font-bold tracking-tight text-marca-900 md:text-4xl noche:text-[#E6EEF8]">Actividades del sindicato</h1>
        <p className="mt-3 max-w-2xl text-base text-slate-600 noche:text-[#A9BCD6]">
          Asambleas, capacitaciones y actividades de SIGTRASALUD Lima Norte. Toca un evento para ver la hora y el lugar,
          agregarlo a tu calendario o compartirlo.
        </p>
        {d?.rol === 'AFI' && (
          <p className="mt-4 inline-flex items-center gap-2 rounded-full bg-green-50 px-3 py-1 text-sm font-semibold text-green-800 ring-1 ring-green-600/20 noche:bg-green-900/30 noche:text-green-200">
            Con tu sesión de Mi cuenta ves también los eventos para afiliados.
          </p>
        )}

        <div className="mt-8">
          {datos.error && !d ? <Aviso>{mensajeDeError(datos.error)}</Aviso> : (
            <AgendaFlujo mes={mes} hoy={d?.hoy ?? hoyLima()} eventos={d?.mes === mes ? d.eventos : []}
              rol={d?.rol ?? 'PUB'} reservados={d?.mes === mes ? d.reservados : 0} cargando={datos.isFetching && d?.mes !== mes} alCambiarMes={setMes} />
          )}
        </div>
      </div>
    </main>
  )
}
