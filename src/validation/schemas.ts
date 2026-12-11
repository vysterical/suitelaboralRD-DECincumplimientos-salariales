import { z } from 'zod';
import Decimal from 'decimal.js';
import type { EntradaDiagnostico } from '../engine/tipos';

/** Estado crudo del formulario: todo texto, tal como lo escribe la persona. */
export interface FormularioState {
  jornada: string;
  frecuencia: string;
  sector: string;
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

export const FORMULARIO_VACIO: FormularioState = {
  jornada: 'ordinaria',
  frecuencia: 'mensual',
  sector: 'privado',
  periodo: '',
  salarioBase: '',
  embarazoOFuero: false,
  conflictoActivo: false,
  brutoReportado: '',
  horasExtraRegulares: '',
  horasExtraExceso68: '',
  horasFeriadoDescanso: '',
  horasNocturnas: '',
  comisionesPactadas: '',
  comisionesPagadas: '',
  netoRecibido: '',
  afp: '',
  sfs: '',
  isr: '',
  srl: '',
  prestamosAutorizados: '',
  descuentosSinSoporte: '',
};

const MAX_MONTO = new Decimal('100000000');
const MAX_HORAS = new Decimal('744');

interface OpcionesNumero {
  /** Nombre del campo para los mensajes (ej. "El salario base"). */
  nombre: string;
  /** Si true, vacío se interpreta como 0. */
  vacioEsCero?: boolean;
  /** Si true, exige > 0 (no solo >= 0). */
  estrictamentePositivo?: boolean;
  max?: Decimal;
  unidad?: 'RD$' | 'horas';
}

/** Normaliza "RD$ 1,234.50" -> "1234.50"; devuelve null si no es un número válido. */
export function normalizarNumero(texto: string): string | null {
  const t = texto.trim().replace(/^RD\$\s*/i, '').replace(/[,\s]/g, '');
  if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
  return t;
}

function numeroEs(op: OpcionesNumero) {
  return z.string().transform((valor, ctx): string => {
    const bruto = valor.trim();
    if (bruto === '') {
      if (op.vacioEsCero) return '0';
      ctx.addIssue({ code: 'custom', message: `${op.nombre} es obligatorio.` });
      return z.NEVER;
    }
    const t = normalizarNumero(bruto);
    if (t === null) {
      ctx.addIssue({ code: 'custom', message: `${op.nombre} debe ser un número válido (ej. 35000.00).` });
      return z.NEVER;
    }
    const n = new Decimal(t);
    if (n.isNegative()) {
      ctx.addIssue({ code: 'custom', message: `${op.nombre} no puede ser negativo.` });
      return z.NEVER;
    }
    if (op.estrictamentePositivo && n.lte(0)) {
      ctx.addIssue({ code: 'custom', message: `${op.nombre} debe ser mayor que cero.` });
      return z.NEVER;
    }
    if (op.max && n.gt(op.max)) {
      ctx.addIssue({ code: 'custom', message: `${op.nombre} parece demasiado alto. Revisa el valor.` });
      return z.NEVER;
    }
    return n.toString();
  });
}

const monto = (nombre: string, extra: Partial<OpcionesNumero> = {}) =>
  numeroEs({ nombre, max: MAX_MONTO, unidad: 'RD$', ...extra });
const horas = (nombre: string) =>
  numeroEs({ nombre, vacioEsCero: true, max: MAX_HORAS, unidad: 'horas' });

/* ---------------------------- Paso 1 ---------------------------- */
export const perfilSchema = z.object({
  jornada: z.enum(['ordinaria', 'intermitente', 'nocturna_mixta'], {
    error: 'Selecciona el tipo de jornada.',
  }),
  frecuencia: z.enum(['mensual', 'quincenal', 'semanal', 'diaria'], {
    error: 'Selecciona la frecuencia de pago.',
  }),
  sector: z.enum(['privado', 'publico', 'zona_franca', 'domestico', 'campo', 'otro'], {
    error: 'Selecciona el sector.',
  }),
  periodo: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Indica el mes y año del período analizado.')
    .refine((p) => Number(p.slice(0, 4)) >= 2000 && Number(p.slice(0, 4)) <= 2100, 'El año del período no es válido.'),
  salarioBase: monto('El salario base pactado', { estrictamentePositivo: true }),
  embarazoOFuero: z.boolean(),
  conflictoActivo: z.boolean(),
});

/* ---------------------------- Paso 2 ---------------------------- */
export const ingresosSchema = z.object({
  brutoReportado: monto('El salario bruto reportado'),
  horasExtraRegulares: horas('Las horas extras regulares'),
  horasExtraExceso68: horas('Las horas extras en exceso de 68 h'),
  horasFeriadoDescanso: horas('Las horas en feriado o descanso'),
  horasNocturnas: horas('Las horas nocturnas'),
  comisionesPactadas: monto('Las comisiones pactadas', { vacioEsCero: true }),
  comisionesPagadas: monto('Las comisiones pagadas', { vacioEsCero: true }),
  netoRecibido: monto('El neto recibido'),
});

/* ---------------------------- Paso 3 ---------------------------- */
export const deduccionesSchema = z.object({
  afp: monto('El descuento de AFP', { vacioEsCero: true }),
  sfs: monto('El descuento de SFS', { vacioEsCero: true }),
  isr: monto('La retención de ISR', { vacioEsCero: true }),
  srl: monto('El descuento de SRL', { vacioEsCero: true }),
  prestamosAutorizados: monto('Los préstamos/adelantos autorizados', { vacioEsCero: true }),
  descuentosSinSoporte: monto('Los descuentos sin justificación', { vacioEsCero: true }),
});

/** Esquema completo con reglas entre campos (bloqueos estrictos). */
export const casoCompletoSchema = z
  .object({
    ...perfilSchema.shape,
    ...ingresosSchema.shape,
    ...deduccionesSchema.shape,
  })
  .superRefine((v, ctx) => {
    const neto = new Decimal(v.netoRecibido);
    const bruto = new Decimal(v.brutoReportado);
    if (neto.gt(bruto)) {
      ctx.addIssue({
        code: 'custom',
        path: ['netoRecibido'],
        message:
          'El neto recibido no puede ser mayor que el bruto reportado. Si recibiste otros pagos (bonos, regalía, devoluciones), no los incluyas aquí.',
      });
    }
    const comPag = new Decimal(v.comisionesPagadas);
    if (comPag.gt(bruto)) {
      ctx.addIssue({
        code: 'custom',
        path: ['comisionesPagadas'],
        message: 'Las comisiones pagadas no pueden superar el bruto reportado.',
      });
    }
  });

export type ErroresFormulario = Partial<Record<keyof FormularioState, string>>;

export interface ResultadoValidacion {
  ok: boolean;
  errores: ErroresFormulario;
}

function recolectar(issues: { path: PropertyKey[]; message: string }[]): ErroresFormulario {
  const errores: ErroresFormulario = {};
  for (const i of issues) {
    const campo = String(i.path[0]) as keyof FormularioState;
    if (!errores[campo]) errores[campo] = i.message;
  }
  return errores;
}

const CAMPOS_PASO: Record<1 | 2 | 3, (keyof FormularioState)[]> = {
  1: Object.keys(perfilSchema.shape) as (keyof FormularioState)[],
  2: Object.keys(ingresosSchema.shape) as (keyof FormularioState)[],
  3: Object.keys(deduccionesSchema.shape) as (keyof FormularioState)[],
};

/** Valida un paso del formulario. El paso 2 incluye la regla neto <= bruto. */
export function validarPaso(paso: 1 | 2 | 3, form: FormularioState): ResultadoValidacion {
  const esquema = paso === 1 ? perfilSchema : paso === 2 ? ingresosSchema : deduccionesSchema;
  const parcial = esquema.safeParse(form);
  const errores = parcial.success ? {} : recolectar(parcial.error.issues);

  if (paso === 2 && parcial.success) {
    const completo = casoCompletoSchema.safeParse({
      ...FORMULARIO_BASE_VALIDO,
      ...form,
    });
    if (!completo.success) {
      const soloPaso = recolectar(completo.error.issues);
      for (const campo of CAMPOS_PASO[2]) {
        if (soloPaso[campo] && !errores[campo]) errores[campo] = soloPaso[campo];
      }
    }
  }
  return { ok: Object.keys(errores).length === 0, errores };
}

/** Base neutra para validar reglas entre campos del paso 2 sin depender del 1 y 3. */
const FORMULARIO_BASE_VALIDO: FormularioState = {
  ...FORMULARIO_VACIO,
  periodo: '2026-01',
  salarioBase: '1',
  afp: '0',
  sfs: '0',
  isr: '0',
  srl: '0',
  prestamosAutorizados: '0',
  descuentosSinSoporte: '0',
};

/** Valida el formulario completo (todos los pasos y reglas cruzadas). */
export function validarTodo(
  form: FormularioState,
): { ok: true; entrada: EntradaDiagnostico } | { ok: false; errores: ErroresFormulario; primerPasoInvalido: 1 | 2 | 3 } {
  const r = casoCompletoSchema.safeParse(form);
  if (r.success) {
    return { ok: true, entrada: r.data as EntradaDiagnostico };
  }
  const errores = recolectar(r.error.issues);
  const primerPasoInvalido = ([1, 2, 3] as const).find((p) => CAMPOS_PASO[p].some((c) => errores[c])) ?? 1;
  return { ok: false, errores, primerPasoInvalido };
}
