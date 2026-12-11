import { REGLAS_LABORALES_RD as R } from '../domain/labor-rules-rd';
import { CERO, Decimal, d, formatNum, formatPct, formatRD, max0, r2, type Dec, type Valor } from './decimal';

/* ------------------------------------------------------------------ TSS */

export interface ResultadoTSS {
  topeAfpPeriodo: Dec;
  topeSfsPeriodo: Dec;
  cotizableAfp: Dec;
  cotizableSfs: Dec;
  afpTopeAplicado: boolean;
  sfsTopeAplicado: boolean;
  afp: Dec;
  sfs: Dec;
  formulaAfp: string;
  formulaSfs: string;
}

/**
 * AFP (2.87 %, tope 20 salarios mínimos cotizables) y SFS (3.04 %, tope 10).
 * Los topes legales son mensuales; se llevan al período dividiendo entre `periodosPorMes`.
 * SRL: 0 % para el trabajador (100 % del empleador).
 */
export function calcularTSS(brutoPeriodo: Valor, periodosPorMes: Dec): ResultadoTSS {
  const bruto = max0(d(brutoPeriodo));
  const tasaAfp = d(R.tss.afp.tasaTrabajador);
  const tasaSfs = d(R.tss.sfs.tasaTrabajador);
  const topeAfpPeriodo = d(R.tss.afp.topeMensual).div(periodosPorMes);
  const topeSfsPeriodo = d(R.tss.sfs.topeMensual).div(periodosPorMes);

  const cotizableAfp = Decimal.min(bruto, topeAfpPeriodo);
  const cotizableSfs = Decimal.min(bruto, topeSfsPeriodo);
  const afp = r2(cotizableAfp.times(tasaAfp));
  const sfs = r2(cotizableSfs.times(tasaSfs));

  const nota = (aplicado: boolean, tope: Dec) =>
    aplicado ? ` (salario limitado al tope de ${formatRD(tope)} por período)` : '';

  return {
    topeAfpPeriodo,
    topeSfsPeriodo,
    cotizableAfp,
    cotizableSfs,
    afpTopeAplicado: bruto.gt(topeAfpPeriodo),
    sfsTopeAplicado: bruto.gt(topeSfsPeriodo),
    afp,
    sfs,
    formulaAfp: `${formatRD(cotizableAfp)} × ${formatPct(tasaAfp)} = ${formatRD(afp)}${nota(bruto.gt(topeAfpPeriodo), topeAfpPeriodo)}`,
    formulaSfs: `${formatRD(cotizableSfs)} × ${formatPct(tasaSfs)} = ${formatRD(sfs)}${nota(bruto.gt(topeSfsPeriodo), topeSfsPeriodo)}`,
  };
}

/* ------------------------------------------------------------------ ISR */

export interface ResultadoISR {
  baseImponiblePeriodo: Dec;
  baseAnual: Dec;
  isrAnual: Dec;
  isr: Dec;
  /** true si la base anualizada cae dentro del tramo exento. */
  exento: boolean;
  tasaMarginal: Dec;
  formula: string;
}

/**
 * ISR asalariados (Art. 296 Código Tributario):
 * base = bruto − AFP − SFS; se anualiza (× períodos por año), se aplica la escala
 * progresiva y se divide entre los períodos por año.
 */
export function calcularISR(
  brutoPeriodo: Valor,
  afp: Valor,
  sfs: Valor,
  periodosPorMes: Dec,
): ResultadoISR {
  const baseImponiblePeriodo = max0(d(brutoPeriodo).minus(afp).minus(sfs));
  const periodosAnio = periodosPorMes.times(R.isr.mesesAnualizacion);
  const baseAnual = baseImponiblePeriodo.times(periodosAnio);

  let isrAnual = CERO;
  let tasaMarginal = CERO;
  for (const t of R.isr.tramos) {
    const hasta = t.hasta === null ? null : d(t.hasta);
    if (hasta === null || baseAnual.lte(hasta)) {
      const excedente = max0(baseAnual.minus(t.excedenteDe));
      isrAnual = d(t.cuotaFija).plus(excedente.times(t.tasa));
      tasaMarginal = d(t.tasa);
      break;
    }
  }
  const isr = r2(isrAnual.div(periodosAnio));
  const exento = baseAnual.lte(R.isr.exentoAnual);

  const formula = exento
    ? `Base imponible anualizada ${formatRD(baseAnual)} ≤ tramo exento ${formatRD(R.isr.exentoAnual)} → ISR = ${formatRD(0)}`
    : `Base anualizada ${formatRD(baseAnual)} → ISR anual ${formatRD(isrAnual)} (tasa marginal ${formatPct(tasaMarginal)}); ÷ ${formatNum(periodosAnio, 2)} períodos = ${formatRD(isr)}`;

  return { baseImponiblePeriodo, baseAnual, isrAnual, isr, exento, tasaMarginal, formula };
}

/* ----------------------------------------------------- Conjunto legal */

export interface DeduccionesLegales {
  bruto: Dec;
  tss: ResultadoTSS;
  isr: ResultadoISR;
  totalLegal: Dec;
}

/** AFP + SFS + ISR legales sobre un bruto dado. */
export function calcularDeduccionesLegales(brutoPeriodo: Valor, periodosPorMes: Dec): DeduccionesLegales {
  const bruto = r2(brutoPeriodo);
  const tss = calcularTSS(bruto, periodosPorMes);
  const isr = calcularISR(bruto, tss.afp, tss.sfs, periodosPorMes);
  return { bruto, tss, isr, totalLegal: tss.afp.plus(tss.sfs).plus(isr.isr) };
}
