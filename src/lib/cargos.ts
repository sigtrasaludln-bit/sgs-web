/*
 * Cargos de la base de datos (solo código y nombre: GET /api/cargos), para las listas del panel.
 * Si todavía no cargó o falla, se usa la lista fija de CARGOS como respaldo.
 */
import { useQuery } from '@tanstack/react-query'
import { api } from './api'
import { CARGOS } from './formato'
import type { Cargo } from './tipos'

const RESPALDO: Cargo[] = Object.entries(CARGOS).map(([codigo, nombre]) => ({ codigo, nombre }))

export const CLAVE_CARGOS = ['cargos-nombres']

export function useCargos(): Cargo[] {
  const q = useQuery({ queryKey: CLAVE_CARGOS, queryFn: () => api<Cargo[]>('/api/cargos'), staleTime: 10 * 60_000 })
  return q.data?.length ? q.data : RESPALDO
}

/** «SPP» → «Secretaría de Prensa y Propaganda». */
export const nombreDeCargo = (lista: Cargo[], codigo: string) => lista.find((c) => c.codigo === codigo)?.nombre ?? CARGOS[codigo] ?? codigo
