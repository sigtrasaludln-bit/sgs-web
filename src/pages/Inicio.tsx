import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import ResumenEntrega from '../components/ResumenEntrega'
import { Aviso, Cargando, Cifra, Encabezado, Tarjeta } from '../components/ui'
import { api, mensajeDeError } from '../lib/api'
import { useAuth } from '../lib/auth'
import { anioActual, CARGOS, enSoles, MESES } from '../lib/formato'
import type { ResumenPresente, ResumenTesoreria } from '../lib/tipos'

export default function Inicio() {
  const { sesion, tiene } = useAuth()
  const anio = anioActual()
  const verAportes = tiene('APORTES:VER')
  const verTesoreria = tiene('TESORERIA:VER')
  const apruebaTesoreria = tiene('TESORERIA:APROBAR')

  const presente = useQuery({
    queryKey: ['presente-resumen', anio],
    queryFn: () => api<ResumenPresente>(`/api/presente/${anio}/resumen`),
    enabled: verAportes,
  })
  const tesoreria = useQuery({
    queryKey: ['tesoreria-resumen', `${anio}-01-01`, null],
    queryFn: () => api<ResumenTesoreria>(`/api/tesoreria/resumen?desde=${anio}-01-01`),
    enabled: verTesoreria,
  })

  return (
    <>
      <Encabezado
        titulo={`Hola, ${sesion?.nombre ?? ''}`}
        descripcion={`${sesion?.cargoNombre ?? CARGOS[sesion?.cargo ?? ''] ?? sesion?.cargo} · Resumen del ${anio}`}
      />

      {!verAportes && !verTesoreria && (
        <Aviso tipo="info">Tu cargo todavía no tiene pantallas disponibles en esta versión.</Aviso>
      )}

      {verAportes && <ResumenEntrega anio={anio} />}

      <div className="space-y-8">
        {verAportes && (
          <Tarjeta titulo={`Presente Navideño ${anio}`} accion={<Link to="/panel/presente" className="text-sm font-medium text-marca-700 hover:underline">Ver detalle →</Link>}>
            {presente.isLoading && <Cargando />}
            {presente.error && <Aviso>{mensajeDeError(presente.error)}</Aviso>}
            {presente.data && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Cifra etiqueta="Afiliados" valor={presente.data.afiliados} detalle={`Período ${MESES[presente.data.mesInicio - 1]}–${MESES[presente.data.mesFin - 1]}`} />
                <Cifra etiqueta="Acreditan" valor={presente.data.acreditan} tono="bien" />
                <Cifra etiqueta="Deben" valor={presente.data.deben} tono={presente.data.deben ? 'alerta' : 'neutro'} />
                <Cifra etiqueta="Por regularizar" valor={enSoles(presente.data.deudaTotal)} tono={presente.data.deudaTotal ? 'alerta' : 'neutro'} />
              </div>
            )}
          </Tarjeta>
        )}

        {verTesoreria && (
          <Tarjeta titulo={`Tesorería ${anio}`} accion={<Link to="/panel/tesoreria" className="text-sm font-medium text-marca-700 hover:underline">Ir a Tesorería →</Link>}>
            {tesoreria.isLoading && <Cargando />}
            {tesoreria.error && <Aviso>{mensajeDeError(tesoreria.error)}</Aviso>}
            {tesoreria.data && (
              <>
                {apruebaTesoreria && tesoreria.data.pendientesDeRevision > 0 && (
                  <div className="mb-4">
                    <Aviso tipo="info">
                      Tienes <strong>{tesoreria.data.pendientesDeRevision}</strong> movimiento(s) por revisar ({enSoles(tesoreria.data.montoPendiente)}).{' '}
                      <Link to="/panel/tesoreria?estado=REGISTRADO" className="font-medium underline">Revisar ahora</Link>
                    </Aviso>
                  </div>
                )}
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  <Cifra etiqueta="Ingresos aprobados" valor={enSoles(tesoreria.data.ingresos)} />
                  <Cifra etiqueta="Egresos aprobados" valor={enSoles(tesoreria.data.egresos)} />
                  <Cifra etiqueta="Saldo" valor={enSoles(tesoreria.data.saldo)} tono={tesoreria.data.saldo < 0 ? 'mal' : 'bien'} />
                  <Cifra
                    etiqueta="En revisión"
                    valor={tesoreria.data.pendientesDeRevision}
                    detalle={tesoreria.data.observados ? `${tesoreria.data.observados} observado(s)` : undefined}
                    tono={tesoreria.data.observados ? 'alerta' : 'neutro'}
                  />
                </div>
              </>
            )}
          </Tarjeta>
        )}
      </div>
    </>
  )
}
