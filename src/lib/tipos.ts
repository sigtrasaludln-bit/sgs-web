// Tipos de las respuestas del backend (records de Java).

export type Sesion = {
  token: string
  expiraEn: string
  nombre: string
  cargo: string
  debeCambiarClave: boolean
  permisos: string[]
}

export type Referencia = { id: number; nombre: string }

export type Afiliado = {
  id: number
  dni: string
  nombreCompleto: string
  establecimiento: Referencia
  ocupacion: Referencia
  fechaAfiliacion: string
  estado: 'ACTIVO' | 'DESAFILIADO'
}

export type CodigoAporte = {
  codigo: string
  descripcion: string
  monto: number
  cumplePresente: boolean
  deudaPresente: number
}

export type AporteMes = { mes: number; codigo: string | null; descripcion: string | null; monto: number | null }

export type EstadoPresente = 'ACREDITA' | 'DEBE' | 'NO_RECIBE'
export type SituacionMes = 'CUMPLIDO' | 'EXONERADO' | 'PENDIENTE' | 'SIN_REGISTRO'

export type MesPresente = { mes: number; codigo: string | null; situacion: SituacionMes; deuda: number }

export type Presente = {
  afiliadoId: number
  dni: string
  nombreCompleto: string
  establecimiento: string
  estado: EstadoPresente
  deuda: number
  meses: MesPresente[]
}

export type ResumenPresente = {
  anio: number
  mesInicio: number
  mesFin: number
  afiliados: number
  acreditan: number
  deben: number
  noReciben: number
  deudaTotal: number
}

export type Incidencia = { fila: number; dni: string; detalle: string }

export type ImportacionAportes = {
  simulacion: boolean
  anio: number
  filasLeidas: number
  afiliadosEncontrados: number
  aportesNuevos: number
  aportesActualizados: number
  sinCambios: number
  incidencias: Incidencia[]
}

export type TipoMovimiento = 'INGRESO' | 'EGRESO'
export type EstadoMovimiento = 'REGISTRADO' | 'APROBADO' | 'OBSERVADO' | 'ANULADO'

export type Categoria = { id: number; tipo: TipoMovimiento; nombre: string; esCuotaPlanilla: boolean; activo: boolean }

export type Movimiento = {
  id: number
  tipo: TipoMovimiento
  categoriaId: number
  categoria: string
  fecha: string
  monto: number
  descripcion: string
  numeroComprobante: string | null
  periodoAnio: number | null
  periodoMes: number | null
  estado: EstadoMovimiento
  observacion: string | null
  tieneComprobante: boolean
  registradoPor: number | null
  registradoEn: string
  revisadoPor: number | null
  revisadoEn: string | null
}

export type MovimientoRequest = {
  categoriaId: number
  fecha: string
  monto: number
  descripcion: string
  numeroComprobante: string | null
  periodoAnio: number | null
  periodoMes: number | null
}

export type ResumenTesoreria = {
  desde: string
  hasta: string
  ingresos: number
  egresos: number
  saldo: number
  pendientesDeRevision: number
  montoPendiente: number
  observados: number
  porCategoria: { tipo: TipoMovimiento; categoria: string; total: number }[]
}

export type Conciliacion = {
  anio: number
  mes: number
  aportesRegistrados: number
  esperado: number
  depositado: number
  diferencia: number
  situacion: 'CUADRA' | 'FALTA' | 'SOBRA' | 'SIN_DEPOSITO'
  movimientos: number[]
}
