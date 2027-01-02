// Tipos de las respuestas del backend (records de Java).

export type Sesion = {
  token: string
  expiraEn: string
  nombre: string
  cargo: string
  /** Nombre del cargo («Secretaría General»); falta en sesiones iniciadas antes de este cambio. */
  cargoNombre?: string
  debeCambiarClave: boolean
  permisos: string[]
}

export type Referencia = { id: number; nombre: string }

export type TipoDocumento = 'DNI' | 'CE'

export type Afiliado = {
  id: number
  tipoDocumento: TipoDocumento
  /** Número del documento: DNI de 8 dígitos o Carnet de Extranjería de 9 a 12. */
  dni: string
  apellidoPaterno: string
  apellidoMaterno: string
  nombres: string
  nombreCompleto: string
  sexo: 'F' | 'M'
  celular: string | null
  email: string | null
  establecimiento: Referencia
  ocupacion: Referencia
  fechaAfiliacion: string
  cargoSindical: string | null
  estado: 'ACTIVO' | 'DESAFILIADO'
  fechaDesafiliacion: string | null
  motivoDesafiliacion: string | null
  /** null cuando el cargo no puede ver datos laborales (por ejemplo, Economía). */
  laboral: { condicionLaboral: 'DL 276' | 'DL 1057'; observacion: string | null } | null
}

export type FichaRequest = {
  tipoDocumento: TipoDocumento
  dni: string
  apellidoPaterno: string
  apellidoMaterno: string
  nombres: string
  sexo: string
  celular: string | null
  email: string | null
  establecimientoId: number
  ocupacionId: number
  fechaAfiliacion: string
  cargoSindical: string | null
}

export type LaboralRequest = { condicionLaboral: string; observacion: string | null }

export type HistorialLaboral = { fecha: string; condicionAnterior: string | null; condicionNueva: string }

export type Catalogo = { id: number; nombre: string; activo: boolean; ris?: string | null }

export type ImportacionNomina = {
  simulacion: boolean
  filasLeidas: number
  listasParaImportar: number
  importadas: number
  yaRegistradas: number
  conErrores: number
  errores: Incidencia[]
  advertencias: Incidencia[]
  establecimientosNoReconocidos: Record<string, number>
  ocupacionesNoReconocidas: Record<string, number>
}

export type Usuario = {
  id: number
  dni: string
  nombreCompleto: string
  email: string | null
  cargo: string
  activo: boolean
  debeCambiarClave: boolean
  bloqueado: boolean
  ultimoIngreso: string | null
}

export type Cargo = { codigo: string; nombre: string }

export type ClaveTemporal = { usuario: Usuario; claveTemporal: string }

export type CodigoAporte = {
  codigo: string
  descripcion: string
  monto: number
  cumplePresente: boolean
  deudaPresente: number
  activo: boolean
  orden: number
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
  /** null: todavía no recibió su presente de ese año. */
  entrega: { fecha: string; entregadoPor: string | null; recibidoPor: string | null; observacion: string | null } | null
  /** Solo con NO_RECIBE */
  motivoNoRecibe: MotivoNoRecibe | null
  /** El motivo explicado en una frase (p. ej. «No pagó S/ 4.60 hasta el 10/12/2026.») */
  detalleNoRecibe: string | null
}

export type MotivoNoRecibe = 'DESAFILIADO' | 'AFILIACION_TARDIA' | 'SIN_APORTES' | 'DEUDA_VENCIDA'

/** fechaLimitePago y corteAfiliacion: null = esa regla no se aplica. existe: false si el año aún no se configuró. */
export type ReglaPresente = {
  anio: number
  existe: boolean
  mesInicio: number
  mesFin: number
  montoRegularizacion: number
  fechaLimitePago: string | null
  corteAfiliacion: string | null
}

export type ResumenPresente = {
  anio: number
  mesInicio: number
  mesFin: number
  afiliados: number
  acreditan: number
  deben: number
  noReciben: number
  /** Solo de quienes DEBEN (aún pueden pagar) */
  deudaTotal: number
  entregados: number
  porEntregar: number
  noRecibenPor: Record<MotivoNoRecibe, number>
  fechaLimitePago: string | null
  corteAfiliacion: string | null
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
/** Régimen laboral: DL 276 = nombrado, DL 1057 = CAS. */
export type Regimen = 'DL 276' | 'DL 1057'
export type EstadoMovimiento = 'REGISTRADO' | 'APROBADO' | 'OBSERVADO' | 'ANULADO'

export type Categoria = {
  id: number; tipo: TipoMovimiento; nombre: string; esCuotaPlanilla: boolean; activo: boolean
  /** Egreso que toda la directiva puede registrar como gasto operativo (movilidad, alimentación…) */
  gastoPersonal: boolean
  /** «¿Para qué sirve?» */
  descripcion: string | null
  /** Cuántos movimientos la usan (con alguno, su nombre ya no se cambia) */
  movimientos: number
}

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
  /** Solo en el depósito DIRIS (null en los registrados antes de separar por régimen). */
  regimen: Regimen | null
  estado: EstadoMovimiento
  observacion: string | null
  tieneComprobante: boolean
  registradoPor: number | null
  registradoEn: string
  revisadoPor: number | null
  revisadoEn: string | null
  /** Lo registró el usuario de la sesión: no puede aprobarlo ni observarlo. */
  propio: boolean
  /** Depósito DIRIS confirmado como adicional (ya había otro para ese mes y régimen), con su motivo. */
  depositoAdicional?: boolean
  motivoAdicional?: string | null
  /** Nombre y cargo (actual) de quien lo registró y de quien lo revisó (aprobó, observó o anuló). */
  registradoPorNombre?: string | null
  registradoPorCargo?: string | null
  revisadoPorNombre?: string | null
  revisadoPorCargo?: string | null
}

export type MovimientoRequest = {
  categoriaId: number
  fecha: string
  monto: number
  descripcion: string
  numeroComprobante: string | null
  periodoAnio: number | null
  periodoMes: number | null
  regimen: Regimen | null
  /** Solo si ya hay un depósito DIRIS para ese mes y régimen: confirma que este es otro, con motivo. */
  depositoAdicional?: boolean | null
  motivoAdicional?: string | null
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
  saldoInicial: number | null
  fechaSaldoInicial: string | null
  /** Saldo inicial + todo lo aprobado hasta 'hasta'. null si 'hasta' es anterior al saldo inicial. */
  saldoCaja: number | null
}

export type SaldoInicial = { fecha: string; monto: number; descripcion: string | null; registradoEn: string }

export type SituacionConciliacion = 'CUADRA' | 'FALTA' | 'SOBRA' | 'SIN_DEPOSITO'

export type ConciliacionRegimen = {
  regimen: Regimen
  aportes: number
  esperado: number
  depositado: number
  diferencia: number
  situacion: SituacionConciliacion
}

export type Conciliacion = {
  anio: number
  mes: number
  aportesRegistrados: number
  esperado: number
  depositado: number
  diferencia: number
  situacion: SituacionConciliacion
  movimientos: number[]
  /** Nombrados (DL 276) y CAS (DL 1057), en ese orden */
  porRegimen: ConciliacionRegimen[]
  /** Depósitos antiguos sin régimen: solo cuentan en el total */
  depositoSinRegimen: number
}
