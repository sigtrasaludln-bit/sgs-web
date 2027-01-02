/* Quién revisa los gastos de la Secretaría General (permiso GASTOS_SG, V40). */
import { useQuery } from '@tanstack/react-query'
import { api } from './api'

/** Cargos que revisan los gastos de la SG, para «Lo revisa: …». */
export function useRevisoresGastosSg(activo = true) {
  const q = useQuery({ queryKey: ['revisores-gastos-sg'], queryFn: () => api<string[]>('/api/tesoreria/revisores-gastos-sg'), staleTime: 300_000, enabled: activo })
  return q.data ?? []
}

/** «Lo revisa: Sub Secretaría General» (o el aviso si nadie tiene el permiso). */
export const textoLoRevisa = (revisores: string[]) =>
  revisores.length ? `Lo revisa: ${revisores.join(' o ')}` : 'Nadie tiene el permiso para revisarlo: asígnalo en Usuarios › Cargos y permisos.'
