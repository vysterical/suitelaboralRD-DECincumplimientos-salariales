import {
  REGLAS_LABORALES_RD as R,
  jornadaBase,
  type FrecuenciaPago,
  type TipoJornada,
} from '../domain/labor-rules-rd';
import { d, r4, type Dec, type Valor } from './decimal';

export interface Normalizacion {
  jornadaBase: 'ordinaria' | 'intermitente';
  articuloJornada: string;
  diasMes: Dec;
  horasDia: Dec;
  diasPorPeriodo: Dec;
  /** Cuántos períodos de pago de esta frecuencia caben en un mes (p. ej. quincenal = 2). */
  periodosPorMes: Dec;
  salarioPeriodo: Dec;
  /** Salario diario, redondeado a 4 decimales (reproducible con calculadora). */
  salarioDiario: Dec;
  /** Valor hora normal (VHN), redondeado a 4 decimales. */
  valorHora: Dec;
  /** Salario mensual equivalente (referencia). */
  salarioMensualEquivalente: Dec;
  /** Divisor mensual de horas (p. ej. 23.83 × 8 = 190.64). */
  divisorHoraMensual: Dec;
}

/**
 * Normaliza el salario del período a salario diario y valor hora (Arts. 147/148 CT).
 *  - Ordinaria:    SD = mensual / 23.83 (quincenal / 11.915, semanal / 5.5); VHN = SD / 8
 *  - Intermitente: SD = mensual / 26;                                        VHN = SD / 10
 *  - Diaria: el salario del período es el salario diario.
 */
export function normalizarSalario(
  jornada: TipoJornada,
  frecuencia: FrecuenciaPago,
  salarioPeriodo: Valor,
): Normalizacion {
  const base = jornadaBase(jornada);
  const p = R.jornadas[base];
  const salario = d(salarioPeriodo);
  if (!salario.isFinite() || salario.lte(0)) {
    throw new Error('El salario base debe ser mayor que cero.');
  }
  const diasMes = d(p.diasMes);
  const horasDia = d(p.horasDia);
  const diasPorPeriodo = d(p.diasPorPeriodo[frecuencia]);

  const salarioDiario = r4(salario.div(diasPorPeriodo));
  const valorHora = r4(salarioDiario.div(horasDia));
  const periodosPorMes = diasMes.div(diasPorPeriodo);

  return {
    jornadaBase: base,
    articuloJornada: p.articulo,
    diasMes,
    horasDia,
    diasPorPeriodo,
    periodosPorMes,
    salarioPeriodo: salario,
    salarioDiario,
    valorHora,
    salarioMensualEquivalente: salario.times(periodosPorMes),
    divisorHoraMensual: diasMes.times(horasDia),
  };
}
