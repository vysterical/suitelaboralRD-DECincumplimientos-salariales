import { describe, expect, it } from 'vitest';
import { CASOS_EJEMPLO } from '../ui/presets';
import {
  FORMULARIO_VACIO,
  normalizarNumero,
  validarPaso,
  validarTodo,
  type FormularioState,
} from './schemas';

const valido: FormularioState = CASOS_EJEMPLO.find((c) => c.id === 'C')!.datos;

describe('normalizarNumero', () => {
  it('acepta separadores de miles y prefijo RD$', () => {
    expect(normalizarNumero('RD$ 1,234.50')).toBe('1234.50');
    expect(normalizarNumero(' 35000 ')).toBe('35000');
  });
  it('rechaza texto y formatos inválidos', () => {
    expect(normalizarNumero('abc')).toBeNull();
    expect(normalizarNumero('12.3.4')).toBeNull();
    expect(normalizarNumero('1e5')).toBeNull();
  });
});

describe('bloqueos estrictos del paso 1', () => {
  it('bloquea salario base vacío', () => {
    const r = validarPaso(1, { ...valido, salarioBase: '' });
    expect(r.ok).toBe(false);
    expect(r.errores.salarioBase).toMatch(/obligatorio/);
  });
  it('bloquea salario base cero', () => {
    expect(validarPaso(1, { ...valido, salarioBase: '0' }).errores.salarioBase).toMatch(/mayor que cero/);
  });
  it('bloquea salario base negativo', () => {
    expect(validarPaso(1, { ...valido, salarioBase: '-5000' }).errores.salarioBase).toMatch(/negativo/);
  });
  it('bloquea datos no numéricos', () => {
    expect(validarPaso(1, { ...valido, salarioBase: 'mucho' }).errores.salarioBase).toMatch(/número válido/);
  });
  it('exige período analizado', () => {
    expect(validarPaso(1, { ...valido, periodo: '' }).errores.periodo).toBeDefined();
  });
  it('acepta un perfil válido', () => {
    expect(validarPaso(1, valido).ok).toBe(true);
  });
});

describe('bloqueos estrictos del paso 2', () => {
  it('bloquea neto recibido mayor que el bruto reportado', () => {
    const r = validarPaso(2, { ...valido, brutoReportado: '30000', netoRecibido: '31000' });
    expect(r.ok).toBe(false);
    expect(r.errores.netoRecibido).toMatch(/no puede ser mayor/);
  });
  it('bloquea horas negativas y no numéricas', () => {
    expect(validarPaso(2, { ...valido, horasExtraRegulares: '-3' }).errores.horasExtraRegulares).toMatch(/negativo/);
    expect(validarPaso(2, { ...valido, horasNocturnas: 'x' }).errores.horasNocturnas).toMatch(/número válido/);
  });
  it('bloquea montos negativos', () => {
    expect(validarPaso(2, { ...valido, brutoReportado: '-1' }).errores.brutoReportado).toMatch(/negativo/);
  });
  it('horas y comisiones vacías se toman como cero', () => {
    const r = validarPaso(2, { ...valido, horasExtraRegulares: '', comisionesPactadas: '' });
    expect(r.ok).toBe(true);
  });
  it('bruto y neto son obligatorios', () => {
    const r = validarPaso(2, { ...valido, brutoReportado: '', netoRecibido: '' });
    expect(r.errores.brutoReportado).toBeDefined();
    expect(r.errores.netoRecibido).toBeDefined();
  });
});

describe('paso 3 y validación completa', () => {
  it('bloquea descuentos negativos', () => {
    expect(validarPaso(3, { ...valido, afp: '-100' }).errores.afp).toMatch(/negativo/);
  });
  it('descuentos vacíos valen cero', () => {
    expect(validarPaso(3, { ...valido, afp: '', sfs: '', isr: '' }).ok).toBe(true);
  });
  it('el formulario vacío no valida y señala el primer paso inválido', () => {
    const r = validarTodo(FORMULARIO_VACIO);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.primerPasoInvalido).toBe(1);
  });
  it('un caso válido produce una entrada normalizada', () => {
    const r = validarTodo({ ...valido, salarioBase: 'RD$ 45,000.00' });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.entrada.salarioBase).toBe('45000');
  });
});
