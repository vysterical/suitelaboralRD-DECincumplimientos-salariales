/**
 * Suite Laboral RD · Capa de DOMINIO
 * ---------------------------------------------------------------------------
 * ÚNICA fuente de verdad de constantes legales usadas por el motor de cálculo.
 * Todos los montos/tasas son cadenas decimales (se convierten a Decimal.js en
 * el motor) para evitar errores de punto flotante.
 *
 * ACTUALIZACIÓN ANUAL: cuando cambien el salario mínimo cotizable (TSS), los
 * topes o la escala del ISR (DGII), edite SOLO este archivo, incremente
 * `version`/`anoReferencia` y marque `verificado` según corresponda.
 *
 * Los campos `verificado` indican si el valor fue contrastado con la fuente
 * primaria (true) o proviene de una fuente secundaria / de la especificación
 * del producto y debe confirmarse (false). La UI y el PDF muestran esta nota.
 */

export type TipoJornada = 'ordinaria' | 'intermitente' | 'nocturna_mixta';
export type FrecuenciaPago = 'mensual' | 'quincenal' | 'semanal' | 'diaria';
export type Sector =
  | 'privado'
  | 'publico'
  | 'zona_franca'
  | 'domestico'
  | 'campo'
  | 'otro';

export interface TramoISR {
  /** Límite superior anual inclusive (null = sin límite). */
  hasta: string | null;
  /** Monto anual a partir del cual se aplica la tasa del tramo. */
  excedenteDe: string;
  /** Cuota fija acumulada de los tramos anteriores. */
  cuotaFija: string;
  /** Tasa marginal del tramo. */
  tasa: string;
}

export interface ParametroJornada {
  /** Divisor de días por mes para obtener el salario diario. */
  diasMes: string;
  /** Horas de la jornada diaria para obtener el valor hora. */
  horasDia: string;
  /** Días de salario que equivale un período de pago de cada frecuencia. */
  diasPorPeriodo: Record<FrecuenciaPago, string>;
  articulo: string;
}

export const REGLAS_LABORALES_RD = {
  version: '2026.1',
  anoReferencia: 2026,
  moneda: 'RD$',

  /** Tolerancia de redondeo para considerar que hay una diferencia real (RD$). */
  toleranciaRedondeo: '1.00',

  jornadas: {
    // Art. 147 CT: 23.83 días/mes; 44 h semanales (5.5 días de 8 h).
    ordinaria: {
      diasMes: '23.83',
      horasDia: '8',
      diasPorPeriodo: { mensual: '23.83', quincenal: '11.915', semanal: '5.5', diaria: '1' },
      articulo: 'Art. 147 CT',
    },
    // Art. 148 CT (según especificación): 26 días/mes; jornada intermitente de 10 h.
    // Quincenal (13) y semanal (6) se derivan de 26 días/mes: SUPUESTO del producto.
    intermitente: {
      diasMes: '26',
      horasDia: '10',
      diasPorPeriodo: { mensual: '26', quincenal: '13', semanal: '6', diaria: '1' },
      articulo: 'Art. 148 CT',
    },
  } satisfies Record<'ordinaria' | 'intermitente', ParametroJornada>,

  /** Recargos Arts. 203-205 CT (porcentaje adicional sobre el valor hora normal). */
  recargos: {
    horaExtra: { recargo: '0.35', factor: '1.35', topeSemanalHoras: 68, articulo: 'Arts. 203-205 CT' },
    horaExtraordinaria: { recargo: '1.00', factor: '2.00', articulo: 'Arts. 203-205 CT' },
    descansoOFeriado: { recargo: '1.00', factor: '2.00', articulo: 'Arts. 203-205 CT' },
    nocturno: { recargo: '0.15', factor: '1.15', articulo: 'Art. 204 CT' },
  },

  /**
   * Seguridad Social (Ley 87-01). Tasas a cargo del TRABAJADOR.
   * Topes mensuales = N × salario mínimo cotizable de referencia.
   */
  tss: {
    salarioMinimoCotizable: '23223.00',
    vigenteDesde: '2026-02-01',
    afp: { tasaTrabajador: '0.0287', salariosTope: 20, topeMensual: '464460.00' },
    sfs: { tasaTrabajador: '0.0304', salariosTope: 10, topeMensual: '232230.00' },
    srl: { tasaTrabajador: '0.00', salariosTope: 4, topeMensual: '92892.00' },
    verificado: false,
    fuente:
      'Resolución TSS/CNSS 01-2025 reportada por Acento (4-feb-2026): mínimo cotizable RD$23,223.00; topes SRL 4x, SFS 10x, AFP 20x. Fuente secundaria: confirmar en tss.gob.do.',
  },

  /**
   * ISR personas físicas / asalariados (Art. 296 Código Tributario).
   * Escala anual vigente 2026. Los tramos de 15 % y 25 % y el exento
   * (RD$416,220.00 / RD$867,123.00) coinciden con fuentes secundarias de la
   * DGII; las cuotas fijas siguen la tabla publicada por la DGII.
   * La Ley 30-26 anuncia una nueva escala desde 2027 (NO aplicada aquí).
   */
  isr: {
    exentoAnual: '416220.00',
    tramos: [
      { hasta: '416220.00', excedenteDe: '0.00', cuotaFija: '0.00', tasa: '0' },
      { hasta: '624329.00', excedenteDe: '416220.00', cuotaFija: '0.00', tasa: '0.15' },
      { hasta: '867123.00', excedenteDe: '624329.00', cuotaFija: '31216.00', tasa: '0.20' },
      { hasta: null, excedenteDe: '867123.00', cuotaFija: '79776.00', tasa: '0.25' },
    ] satisfies TramoISR[],
    mesesAnualizacion: 12,
    verificado: false,
    fuente:
      'Escala DGII 2026 (resolución DDG-AR1-2026-00001 citada por fuentes secundarias). Confirmar cuotas fijas en dgii.gov.do. Reforma Ley 30-26 desde 2027: actualizar este bloque.',
  },

  basesLegales: {
    jornada: 'Código de Trabajo (Ley 16-92), Art. 147',
    jornadaIntermitente: 'Código de Trabajo (Ley 16-92), Art. 148',
    recargos: 'Código de Trabajo (Ley 16-92), Arts. 203-205',
    nocturno: 'Código de Trabajo (Ley 16-92), Art. 204',
    proteccionSalario: 'Código de Trabajo (Ley 16-92), Arts. 200-201',
    seguridadSocial: 'Ley 87-01 sobre el Sistema Dominicano de Seguridad Social',
    isr: 'Código Tributario (Ley 11-92), Art. 296',
  },
} as const;

export type ReglasLaborales = typeof REGLAS_LABORALES_RD;

/** La jornada Nocturna/Mixta usa los divisores de la jornada ordinaria (Art. 147). */
export function jornadaBase(j: TipoJornada): 'ordinaria' | 'intermitente' {
  return j === 'intermitente' ? 'intermitente' : 'ordinaria';
}
