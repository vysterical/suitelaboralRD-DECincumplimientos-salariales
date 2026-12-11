import { REGLAS_LABORALES_RD as R } from '../domain/labor-rules-rd';
import { d, formatNum, formatRD, r2, type Dec, type Valor } from './decimal';
import type { Normalizacion } from './normalizacion';

export interface HorasTrabajadas {
  /** Horas extras regulares (hasta 68 h semanales): recargo 35 %. */
  extraRegulares: Valor;
  /** Horas extras en exceso de 68 h semanales: recargo 100 %. */
  extraExceso68: Valor;
  /** Horas trabajadas en día de descanso semanal o feriado: recargo 100 %. */
  feriadoDescanso: Valor;
  /** Horas de la jornada ordinaria trabajadas en horario nocturno: recargo 15 %. */
  nocturnas: Valor;
}

export type ClaveIngreso =
  | 'salarioBase'
  | 'extraRegulares'
  | 'extraExceso68'
  | 'feriadoDescanso'
  | 'nocturnas'
  | 'comisiones';

export interface LineaIngreso {
  clave: ClaveIngreso;
  etiqueta: string;
  horas?: Dec;
  factor?: Dec;
  monto: Dec;
  /** Fórmula con los números sustituidos, reproducible con calculadora. */
  formula: string;
  baseLegal: string;
}

export interface IngresosLegales {
  lineas: LineaIngreso[];
  salarioBase: Dec;
  extraRegulares: Dec;
  extraExceso68: Dec;
  feriadoDescanso: Dec;
  nocturnas: Dec;
  comisiones: Dec;
  /** Suma de horas extras + feriados + recargo nocturno. */
  totalRecargos: Dec;
  brutoLegal: Dec;
}

function lineaPorHoras(
  clave: ClaveIngreso,
  etiqueta: string,
  horasRaw: Valor,
  norm: Normalizacion,
  factor: string,
  baseLegal: string,
  descripcionFactor: string,
): LineaIngreso {
  const horas = d(horasRaw);
  const f = d(factor);
  const monto = r2(horas.times(norm.valorHora).times(f));
  return {
    clave,
    etiqueta,
    horas,
    factor: f,
    monto,
    formula: `${formatNum(horas, 2)} h × ${formatNum(norm.valorHora, 4)} (valor hora normal) × ${f.toFixed(2)} ${descripcionFactor} = ${formatRD(monto)}`,
    baseLegal,
  };
}

/**
 * Calcula lo que el trabajador debió devengar según la ley (bruto legal).
 *
 * Supuestos documentados:
 *  - Horas extras y horas de feriado/descanso NO están incluidas en el salario base: se pagan
 *    completas (VHN × 1.35 ó × 2.00).
 *  - Horas nocturnas ordinarias YA están en el salario base al valor normal: solo se calcula el
 *    recargo adicional de 15 % (VHN × 0.15), para no duplicar el pago de la hora.
 */
export function calcularIngresosLegales(
  norm: Normalizacion,
  horas: HorasTrabajadas,
  comisionesPactadas: Valor,
): IngresosLegales {
  const rec = R.recargos;
  const salarioBase = r2(norm.salarioPeriodo);
  const comisiones = r2(comisionesPactadas);

  const extraReg = lineaPorHoras(
    'extraRegulares',
    'Horas extras regulares (recargo 35 %)',
    horas.extraRegulares,
    norm,
    rec.horaExtra.factor,
    R.basesLegales.recargos,
    '(1 + 35 %)',
  );
  const extraExc = lineaPorHoras(
    'extraExceso68',
    'Horas extras en exceso de 68 h semanales (recargo 100 %)',
    horas.extraExceso68,
    norm,
    rec.horaExtraordinaria.factor,
    R.basesLegales.recargos,
    '(1 + 100 %)',
  );
  const feriado = lineaPorHoras(
    'feriadoDescanso',
    'Horas en feriado o día de descanso (recargo 100 %)',
    horas.feriadoDescanso,
    norm,
    rec.descansoOFeriado.factor,
    R.basesLegales.recargos,
    '(1 + 100 %)',
  );
  const nocturnas = lineaPorHoras(
    'nocturnas',
    'Recargo por horas nocturnas (15 %)',
    horas.nocturnas,
    norm,
    rec.nocturno.recargo,
    R.basesLegales.nocturno,
    '(recargo adicional de 15 %)',
  );

  const lineas: LineaIngreso[] = [
    {
      clave: 'salarioBase',
      etiqueta: 'Salario base pactado del período',
      monto: salarioBase,
      formula: `Salario pactado del período = ${formatRD(salarioBase)}`,
      baseLegal: `${norm.articuloJornada} · Contrato de trabajo`,
    },
    extraReg,
    extraExc,
    feriado,
    nocturnas,
    {
      clave: 'comisiones',
      etiqueta: 'Comisiones ordinarias pactadas',
      monto: comisiones,
      formula: `Comisiones pactadas = ${formatRD(comisiones)}`,
      baseLegal: 'Contrato de trabajo · Código de Trabajo (definición de salario)',
    },
  ];

  const totalRecargos = extraReg.monto.plus(extraExc.monto).plus(feriado.monto).plus(nocturnas.monto);
  const brutoLegal = salarioBase.plus(totalRecargos).plus(comisiones);

  return {
    lineas,
    salarioBase,
    extraRegulares: extraReg.monto,
    extraExceso68: extraExc.monto,
    feriadoDescanso: feriado.monto,
    nocturnas: nocturnas.monto,
    comisiones,
    totalRecargos,
    brutoLegal,
  };
}
