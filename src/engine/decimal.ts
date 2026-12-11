import Decimal from 'decimal.js';

// Configuración global del motor: precisión alta y redondeo financiero estándar.
Decimal.set({ precision: 40, rounding: Decimal.ROUND_HALF_UP });

export { Decimal };
export type Dec = Decimal;
export type Valor = Decimal.Value;

export const d = (v: Decimal.Value): Decimal => new Decimal(v);
export const CERO = new Decimal(0);

/** Redondeo financiero estándar a 2 decimales (ROUND_HALF_UP). */
export const r2 = (v: Decimal.Value): Decimal =>
  new Decimal(v).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

/** Redondeo a 4 decimales para tarifas unitarias (valor día / valor hora). */
export const r4 = (v: Decimal.Value): Decimal =>
  new Decimal(v).toDecimalPlaces(4, Decimal.ROUND_HALF_UP);

export const max0 = (v: Decimal): Decimal => (v.isNegative() ? CERO : v);

/** Formato monetario dominicano: RD$X,XXX.XX (negativos: -RD$X,XXX.XX). */
export function formatRD(v: Decimal.Value): string {
  const x = r2(v);
  const negativo = x.isNegative() && !x.isZero();
  const [entero, decimales] = x.abs().toFixed(2).split('.');
  const conMiles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return `${negativo ? '-' : ''}RD$${conMiles}.${decimales}`;
}

/** Número con separador de miles y decimales fijos (sin símbolo de moneda). */
export function formatNum(v: Decimal.Value, decimales = 2): string {
  const x = new Decimal(v).toDecimalPlaces(decimales, Decimal.ROUND_HALF_UP);
  const [entero, dec] = x.abs().toFixed(decimales).split('.');
  const conMiles = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const signo = x.isNegative() && !x.isZero() ? '-' : '';
  return `${signo}${conMiles}${dec ? '.' + dec : ''}`;
}

/** Porcentaje legible: 0.0287 -> "2.87%". */
export function formatPct(v: Decimal.Value): string {
  const p = new Decimal(v).times(100).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
  return `${p.toFixed(2).replace(/\.?0+$/, '')}%`;
}
