import type { FrecuenciaPago, Sector, TipoJornada } from '../domain/labor-rules-rd';
import type { Dec } from './decimal';
import type { Normalizacion } from './normalizacion';
import type { IngresosLegales } from './ingresos';
import type { DeduccionesLegales } from './deducciones';

/** Entrada ya validada: los montos son cadenas numéricas decimales (ej. "35000.50"). */
export interface EntradaDiagnostico {
  jornada: TipoJornada;
  frecuencia: FrecuenciaPago;
  sector: Sector;
  /** Período analizado, formato YYYY-MM. */
  periodo: string;
  salarioBase: string;
  embarazoOFuero: boolean;
  conflictoActivo: boolean;

  brutoReportado: string;
  horasExtraRegulares: string;
  horasExtraExceso68: string;
  horasFeriadoDescanso: string;
  horasNocturnas: string;
  comisionesPactadas: string;
  comisionesPagadas: string;
  netoRecibido: string;

  afp: string;
  sfs: string;
  isr: string;
  srl: string;
  prestamosAutorizados: string;
  descuentosSinSoporte: string;
}

export type Nivel = 'rojo' | 'ambar' | 'verde' | 'info';

export type ClaveEvidencia =
  | 'volantes'
  | 'ponche'
  | 'contrato'
  | 'estadoCuenta'
  | 'historialTSS'
  | 'autorizacionEscrita'
  | 'comunicaciones'
  | 'comisiones'
  | 'calendario';

export interface Hallazgo {
  id: string;
  nivel: Nivel;
  /** Etiqueta de alerta normativa (ej. "Alerta de Retención Indebida de ISR"). */
  etiqueta?: string;
  titulo: string;
  resumen: string;
  /** Monto en juego a favor del trabajador (null si es informativo). */
  monto: Dec | null;
  /** Pasos del cálculo con los números del usuario sustituidos. */
  calculo: string[];
  baseLegal: string[];
  evidencias: ClaveEvidencia[];
}

export interface Aviso {
  nivel: 'prioritario' | 'advertencia' | 'info';
  titulo: string;
  texto: string;
}

export interface FilaComparativo {
  clave: string;
  etiqueta: string;
  tipo: 'ingreso' | 'detalle' | 'deduccion' | 'neto';
  /** null = el volante no desglosa este concepto. */
  tuVolante: Dec | null;
  ley: Dec;
  /** true si falta dinero o sobra un descuento en esta línea. */
  alerta: boolean;
}

export interface Resumen {
  brechaBruta: Dec;
  excesoDeducciones: Dec;
  netoEsperado: Dec;
  netoRecibido: Dec;
  diferenciaNeta: Dec;
  /** Suma de los montos de hallazgos rojos/ámbar con monto (indicador de lo señalado). */
  totalSenalado: Dec;
}

export interface Diagnostico {
  reglasVersion: string;
  entrada: EntradaDiagnostico;
  normalizacion: Normalizacion;
  ingresos: IngresosLegales;
  /** Deducciones legales calculadas sobre el bruto que debió devengarse. */
  deduccionesLegales: DeduccionesLegales;
  /** Deducciones legales calculadas sobre el bruto que reportó el empleador. */
  deduccionesLegalesSobreReportado: DeduccionesLegales;
  aplicadas: {
    afp: Dec;
    sfs: Dec;
    isr: Dec;
    srl: Dec;
    prestamosAutorizados: Dec;
    descuentosSinSoporte: Dec;
    total: Dec;
  };
  brutoReportado: Dec;
  resumen: Resumen;
  semaforo: Exclude<Nivel, 'info'>;
  hallazgos: Hallazgo[];
  avisos: Aviso[];
  comparativo: FilaComparativo[];
  evidencias: ClaveEvidencia[];
  /** Se puede generar carta de aclaración (hay diferencia a favor del trabajador). */
  requiereCarta: boolean;
}

export type { FrecuenciaPago, Sector, TipoJornada };
