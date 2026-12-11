import { describe, expect, it } from 'vitest';
import { REGLAS_LABORALES_RD as R } from '../domain/labor-rules-rd';
import { CASOS_EJEMPLO } from '../ui/presets';
import { validarTodo } from '../validation/schemas';
import { calcularDeduccionesLegales, calcularISR, calcularTSS } from './deducciones';
import { d, formatPct, formatRD, r2 } from './decimal';
import { diagnosticar, generarAvisos } from './diagnostico';
import { calcularIngresosLegales } from './ingresos';
import { normalizarSalario } from './normalizacion';
import { generarCarta, generarResumenEjecutivo } from './textos';
import type { EntradaDiagnostico } from './tipos';

const SIN_HORAS = { extraRegulares: 0, extraExceso68: 0, feriadoDescanso: 0, nocturnas: 0 };

function entradaDeCaso(id: 'A' | 'B' | 'C'): EntradaDiagnostico {
  const caso = CASOS_EJEMPLO.find((c) => c.id === id)!;
  const r = validarTodo(caso.datos);
  if (!r.ok) throw new Error(`El preset ${id} no valida: ${JSON.stringify(r.errores)}`);
  return r.entrada;
}

describe('formato y redondeo', () => {
  it('formatea RD$X,XXX.XX', () => {
    expect(formatRD(1234.5)).toBe('RD$1,234.50');
    expect(formatRD(0)).toBe('RD$0.00');
    expect(formatRD('1234567.891')).toBe('RD$1,234,567.89');
    expect(formatRD(-1500)).toBe('-RD$1,500.00');
  });
  it('redondea ROUND_HALF_UP a 2 decimales', () => {
    expect(r2('1.005').toString()).toBe('1.01');
    expect(r2('2.675').toString()).toBe('2.68');
    expect(r2('0.004').toString()).toBe('0');
  });
  it('formatea porcentajes', () => {
    expect(formatPct('0.0287')).toBe('2.87%');
    expect(formatPct('0.35')).toBe('35%');
  });
});

describe('normalización de salario (Arts. 147 y 148 CT)', () => {
  it('jornada ordinaria mensual usa divisor 23.83 y 8 horas', () => {
    const n = normalizarSalario('ordinaria', 'mensual', '23830');
    expect(n.salarioDiario.toString()).toBe('1000');
    expect(n.valorHora.toString()).toBe('125');
    expect(n.divisorHoraMensual.toString()).toBe('190.64');
  });
  it('equivale a salario mensual / 190.64 por hora', () => {
    const n = normalizarSalario('ordinaria', 'mensual', '19064');
    expect(n.valorHora.toString()).toBe('100');
  });
  it('quincenal usa 11.915 y semanal usa 5.5', () => {
    expect(normalizarSalario('ordinaria', 'quincenal', '11915').salarioDiario.toString()).toBe('1000');
    expect(normalizarSalario('ordinaria', 'semanal', '5500').salarioDiario.toString()).toBe('1000');
  });
  it('diaria: el salario del período es el diario', () => {
    const n = normalizarSalario('ordinaria', 'diaria', '1200');
    expect(n.salarioDiario.toString()).toBe('1200');
    expect(n.valorHora.toString()).toBe('150');
  });
  it('jornada intermitente usa divisor 26 y 10 horas', () => {
    const n = normalizarSalario('intermitente', 'mensual', '26000');
    expect(n.salarioDiario.toString()).toBe('1000');
    expect(n.valorHora.toString()).toBe('100');
  });
  it('nocturna/mixta usa los divisores de la jornada ordinaria', () => {
    const n = normalizarSalario('nocturna_mixta', 'mensual', '23830');
    expect(n.salarioDiario.toString()).toBe('1000');
  });
  it('periodos por mes: quincenal = 2', () => {
    expect(normalizarSalario('ordinaria', 'quincenal', '10000').periodosPorMes.toString()).toBe('2');
    expect(normalizarSalario('ordinaria', 'mensual', '10000').periodosPorMes.toString()).toBe('1');
  });
  it('rechaza salario cero o negativo', () => {
    expect(() => normalizarSalario('ordinaria', 'mensual', '0')).toThrow();
    expect(() => normalizarSalario('ordinaria', 'mensual', '-100')).toThrow();
  });
});

describe('recargos por horas extras, feriados y nocturnidad (Arts. 203-205 CT)', () => {
  const norm = normalizarSalario('ordinaria', 'mensual', '23830'); // VHN = 125.00

  it('horas extras regulares a 1.35x', () => {
    const r = calcularIngresosLegales(norm, { ...SIN_HORAS, extraRegulares: 10 }, 0);
    expect(r.extraRegulares.toString()).toBe('1687.5'); // 10 × 125 × 1.35
  });
  it('horas extras en exceso de 68 h a 2.00x', () => {
    const r = calcularIngresosLegales(norm, { ...SIN_HORAS, extraExceso68: 10 }, 0);
    expect(r.extraExceso68.toString()).toBe('2500'); // 10 × 125 × 2
  });
  it('feriado / descanso semanal a 2.00x', () => {
    const r = calcularIngresosLegales(norm, { ...SIN_HORAS, feriadoDescanso: 4 }, 0);
    expect(r.feriadoDescanso.toString()).toBe('1000');
  });
  it('recargo nocturno de 15 % (solo el adicional)', () => {
    const r = calcularIngresosLegales(norm, { ...SIN_HORAS, nocturnas: 8 }, 0);
    expect(r.nocturnas.toString()).toBe('150'); // 8 × 125 × 0.15
  });
  it('bruto legal = base + recargos + comisiones', () => {
    const r = calcularIngresosLegales(
      norm,
      { extraRegulares: 10, extraExceso68: 10, feriadoDescanso: 4, nocturnas: 8 },
      '500.50',
    );
    expect(r.brutoLegal.toString()).toBe(String(23830 + 1687.5 + 2500 + 1000 + 150 + 500.5));
  });
  it('en jornada intermitente el valor hora es salario/26/10', () => {
    const ni = normalizarSalario('intermitente', 'mensual', '26000');
    const r = calcularIngresosLegales(ni, { ...SIN_HORAS, extraRegulares: 5 }, 0);
    expect(r.extraRegulares.toString()).toBe('675'); // 5 × 100 × 1.35
  });
});

describe('TSS: AFP 2.87 % y SFS 3.04 % con topes', () => {
  it('calcula AFP y SFS sobre salario bajo el tope', () => {
    const t = calcularTSS('100000', d(1));
    expect(t.afp.toString()).toBe('2870');
    expect(t.sfs.toString()).toBe('3040');
    expect(t.afpTopeAplicado).toBe(false);
  });
  it('limita AFP al tope de 20 salarios mínimos cotizables', () => {
    const t = calcularTSS('600000', d(1));
    expect(t.cotizableAfp.toString()).toBe(d(R.tss.afp.topeMensual).toString());
    expect(t.afp.toString()).toBe('13330'); // 464,460 × 2.87 %
    expect(t.afpTopeAplicado).toBe(true);
  });
  it('limita SFS al tope de 10 salarios mínimos cotizables', () => {
    const t = calcularTSS('600000', d(1));
    expect(t.cotizableSfs.toString()).toBe(d(R.tss.sfs.topeMensual).toString());
    expect(t.sfs.toString()).toBe('7059.79'); // 232,230 × 3.04 %
    expect(t.sfsTopeAplicado).toBe(true);
  });
  it('los topes mensuales son 20 y 10 veces el mínimo cotizable', () => {
    const minimo = d(R.tss.salarioMinimoCotizable);
    expect(minimo.times(R.tss.afp.salariosTope).toString()).toBe(d(R.tss.afp.topeMensual).toString());
    expect(minimo.times(R.tss.sfs.salariosTope).toString()).toBe(d(R.tss.sfs.topeMensual).toString());
  });
  it('en pago quincenal el tope se reparte entre 2 períodos', () => {
    const t = calcularTSS('500000', d(2));
    expect(t.topeAfpPeriodo.toString()).toBe('232230');
  });
  it('el trabajador no paga SRL', () => {
    expect(R.tss.srl.tasaTrabajador).toBe('0.00');
  });
});

describe('ISR: tramo exento y gravado (Art. 296 Código Tributario)', () => {
  it('salario dentro del tramo exento no paga ISR', () => {
    const t = calcularTSS('30000', d(1));
    const isr = calcularISR('30000', t.afp, t.sfs, d(1));
    expect(isr.exento).toBe(true);
    expect(isr.isr.toString()).toBe('0');
  });
  it('base anualizada exactamente en el límite exento (416,220 / 12 = 34,685) no paga', () => {
    const isr = calcularISR('34685', 0, 0, d(1));
    expect(isr.exento).toBe(true);
    expect(isr.isr.toString()).toBe('0');
  });
  it('tramo del 15 %', () => {
    // base mensual 40,000 → anual 480,000 → (480,000 − 416,220) × 15 % = 9,567 → /12 = 797.25
    const isr = calcularISR('40000', 0, 0, d(1));
    expect(isr.exento).toBe(false);
    expect(isr.isr.toString()).toBe('797.25');
  });
  it('tramo del 20 % con cuota fija', () => {
    // RD$60,000: AFP 1,722 + SFS 1,824 → base 56,454 → anual 677,448
    // 31,216 + (677,448 − 624,329) × 20 % = 41,839.80 → /12 = 3,486.65
    const l = calcularDeduccionesLegales('60000', d(1));
    expect(l.tss.afp.toString()).toBe('1722');
    expect(l.tss.sfs.toString()).toBe('1824');
    expect(l.isr.isr.toString()).toBe('3486.65');
  });
  it('tramo del 25 % con cuota fija', () => {
    // base 100,000 mensual → 1,200,000 anual → 79,776 + (1,200,000 − 867,123) × 25 % = 162,995.25 → /12
    const isr = calcularISR('100000', 0, 0, d(1));
    expect(isr.isr.toString()).toBe('13582.94'); // 162,995.25 / 12 = 13,582.9375
  });
  it('en pago quincenal anualiza con 24 períodos', () => {
    // 20,000 quincenal = 40,000 mensual → mismo ISR mensual (797.25) → 398.63 por quincena
    const isr = calcularISR('20000', 0, 0, d(2));
    expect(isr.isr.toString()).toBe('398.63');
  });
});

describe('diagnóstico: casos de ejemplo', () => {
  it('Caso A: TSS excesivo y horas extras pagadas como horas normales', () => {
    const dx = diagnosticar(entradaDeCaso('A'));
    const ids = dx.hallazgos.map((h) => h.id);
    expect(ids).toContain('afp-excesiva');
    expect(ids).toContain('sfs-excesivo');
    expect(ids).toContain('brecha-extras');
    expect(ids).not.toContain('isr-indebida');
    expect(dx.semaforo).toBe('rojo');
    expect(dx.ingresos.extraRegulares.toString()).toBe('4956.99'); // 20 h × 183.5921 × 1.35
    expect(dx.resumen.brechaBruta.toString()).toBe('1285.15'); // 39,956.99 − 38,671.84
    expect(dx.hallazgos.find((h) => h.id === 'brecha-extras')!.monto!.toString()).toBe('1285.15');
    expect(dx.hallazgos.find((h) => h.id === 'afp-excesiva')!.monto!.toString()).toBe('590.12'); // 1,700 − 1,109.88
    expect(dx.requiereCarta).toBe(true);
  });

  it('Caso B: retención indebida de ISR en tramo exento', () => {
    const dx = diagnosticar(entradaDeCaso('B'));
    const h = dx.hallazgos.find((x) => x.id === 'isr-indebida');
    expect(h).toBeDefined();
    expect(h!.etiqueta).toBe('Alerta de Retención Indebida de ISR');
    expect(h!.monto!.toString()).toBe('1500');
    expect(dx.hallazgos.map((x) => x.id)).not.toContain('afp-excesiva');
    expect(dx.resumen.brechaBruta.toString()).toBe('0');
    expect(dx.resumen.excesoDeducciones.toString()).toBe('1500');
    expect(dx.resumen.diferenciaNeta.toString()).toBe('1500');
  });

  it('Caso C: pago conforme, sin incumplimientos ni carta', () => {
    const dx = diagnosticar(entradaDeCaso('C'));
    expect(dx.semaforo).toBe('verde');
    expect(dx.hallazgos.map((h) => h.id)).toEqual(['pago-conforme']);
    expect(dx.resumen.brechaBruta.toString()).toBe('0');
    expect(dx.resumen.excesoDeducciones.toString()).toBe('0');
    expect(dx.resumen.diferenciaNeta.toString()).toBe('0');
    expect(dx.requiereCarta).toBe(false);
  });
});

describe('diagnóstico: brechas y alertas', () => {
  const base: EntradaDiagnostico = {
    jornada: 'ordinaria',
    frecuencia: 'mensual',
    sector: 'privado',
    periodo: '2026-11',
    salarioBase: '23830',
    embarazoOFuero: false,
    conflictoActivo: false,
    brutoReportado: '23830',
    horasExtraRegulares: '0',
    horasExtraExceso68: '0',
    horasFeriadoDescanso: '0',
    horasNocturnas: '0',
    comisionesPactadas: '0',
    comisionesPagadas: '0',
    netoRecibido: '23830',
    afp: '0',
    sfs: '0',
    isr: '0',
    srl: '0',
    prestamosAutorizados: '0',
    descuentosSinSoporte: '0',
  };

  it('brecha bruta = (pactado + extras + feriados + comisiones) − reportado', () => {
    const dx = diagnosticar({
      ...base,
      horasExtraRegulares: '10',
      horasFeriadoDescanso: '4',
      comisionesPactadas: '1000',
      comisionesPagadas: '400',
      brutoReportado: '23830',
      netoRecibido: '23830',
    });
    // 23,830 + 1,687.50 + 1,000 (feriado) + 1,000 (comisiones) − 23,830
    expect(dx.resumen.brechaBruta.toString()).toBe('3687.5');
    expect(dx.hallazgos.find((h) => h.id === 'brecha-comisiones')!.monto!.toString()).toBe('600');
    expect(dx.hallazgos.find((h) => h.id === 'brecha-extras')!.monto!.toString()).toBe('2687.5');
  });

  it('salario reportado menor al pactado sin horas extras → brecha de salario', () => {
    const dx = diagnosticar({ ...base, brutoReportado: '20000', netoRecibido: '20000' });
    expect(dx.hallazgos.find((h) => h.id === 'brecha-salario')!.monto!.toString()).toBe('3830');
    expect(dx.semaforo).toBe('rojo');
  });

  it('diferencia neta = neto esperado − neto recibido', () => {
    const dx = diagnosticar({ ...base, brutoReportado: '20000', netoRecibido: '20000' });
    // neto esperado: 23,830 − AFP 683.92 − SFS 724.43 (ISR exento) = 22,421.65
    expect(dx.resumen.netoEsperado.toString()).toBe('22421.65');
    expect(dx.resumen.diferenciaNeta.toString()).toBe('2421.65');
  });

  it('SRL descontado al trabajador → alerta crítica de deducción ilegal', () => {
    const dx = diagnosticar({ ...base, srl: '300', netoRecibido: '23530' });
    const h = dx.hallazgos.find((x) => x.id === 'srl-ilegal')!;
    expect(h.etiqueta).toBe('Alerta Crítica de Deducción Ilegal');
    expect(h.monto!.toString()).toBe('300');
  });

  it('descuentos sin soporte → deducción posiblemente ilegal', () => {
    const dx = diagnosticar({ ...base, descuentosSinSoporte: '750', netoRecibido: '23080' });
    const h = dx.hallazgos.find((x) => x.id === 'descuentos-sin-soporte')!;
    expect(h.etiqueta).toBe('Deducción Posiblemente Ilegal');
    expect(h.monto!.toString()).toBe('750');
  });

  it('préstamos autorizados no se cuentan como exceso', () => {
    const dx = diagnosticar({ ...base, prestamosAutorizados: '2000', netoRecibido: '21830' });
    expect(dx.hallazgos.some((h) => h.id === 'prestamos-autorizados')).toBe(true);
    expect(dx.resumen.excesoDeducciones.toString()).toBe(
      d(0).minus(dx.deduccionesLegales.totalLegal).toString(),
    );
  });

  it('neto que no cuadra con el volante genera advertencia ámbar', () => {
    const dx = diagnosticar({ ...base, netoRecibido: '22000' });
    const h = dx.hallazgos.find((x) => x.id === 'neto-no-cuadra')!;
    expect(h.nivel).toBe('ambar');
    expect(h.monto!.toString()).toBe('1830');
  });

  it('diferencias dentro de la tolerancia de redondeo no generan hallazgos', () => {
    const dx = diagnosticar({ ...base, brutoReportado: '23829.50', netoRecibido: '23829.50' });
    expect(dx.hallazgos.some((h) => h.id === 'brecha-salario')).toBe(false);
  });

  it('topes TSS: con salario sobre el tope, AFP legal es la del tope', () => {
    const dx = diagnosticar({
      ...base,
      salarioBase: '600000',
      brutoReportado: '600000',
      netoRecibido: '600000',
    });
    expect(dx.deduccionesLegales.tss.afp.toString()).toBe('13330');
    expect(dx.avisos.some((a) => a.titulo.includes('Tope'))).toBe(true);
  });

  it('la tolerancia está en el módulo de reglas', () => {
    expect(R.toleranciaRedondeo).toBe('1.00');
    expect(r2('0.995').toString()).toBe('1');
  });
});

describe('avisos obligatorios', () => {
  const base = entradaDeCaso('C');

  it('sector distinto al privado muestra banner de régimen especial', () => {
    const av = generarAvisos({ ...base, sector: 'zona_franca' });
    expect(av.some((a) => a.titulo.includes('Régimen especial'))).toBe(true);
    expect(generarAvisos({ ...base, sector: 'privado' }).some((a) => a.titulo.includes('Régimen especial'))).toBe(false);
  });
  it('embarazo/fuero o conflicto activo muestra alerta prioritaria con el Ministerio de Trabajo', () => {
    for (const extra of [{ embarazoOFuero: true }, { conflictoActivo: true }]) {
      const av = generarAvisos({ ...base, ...extra });
      const p = av.find((a) => a.nivel === 'prioritario');
      expect(p).toBeDefined();
      expect(p!.texto).toContain('Ministerio de Trabajo');
    }
  });
  it('advierte si el período no corresponde al año de los parámetros', () => {
    expect(generarAvisos({ ...base, periodo: '2028-03' }).some((a) => a.titulo.includes('Parámetros configurados'))).toBe(true);
  });
});

describe('textos deterministas', () => {
  it('la carta incluye cifras exactas y artículos citados', () => {
    const dx = diagnosticar(entradaDeCaso('B'));
    const carta = generarCarta(dx, new Date(2026, 10, 30));
    expect(carta).toContain('RD$1,500.00');
    expect(carta).toContain('Código Tributario (Ley 11-92), Art. 296');
    expect(carta).toContain('Recursos Humanos');
  });
  it('el resumen ejecutivo es texto plano con diferencia neta', () => {
    const dx = diagnosticar(entradaDeCaso('B'));
    const txt = generarResumenEjecutivo(dx, new Date(2026, 10, 30));
    expect(txt).toContain('RD$1,500.00');
    expect(txt).toContain('30/11/2026');
  });
  it('es determinista: misma entrada, mismo texto', () => {
    const f = new Date(2026, 0, 5);
    const a = generarCarta(diagnosticar(entradaDeCaso('A')), f);
    const b = generarCarta(diagnosticar(entradaDeCaso('A')), f);
    expect(a).toBe(b);
  });
});
