import { FORMULARIO_VACIO, type FormularioState } from '../validation/schemas';

export interface CasoEjemplo {
  id: 'A' | 'B' | 'C';
  titulo: string;
  descripcion: string;
  datos: FormularioState;
}

const base: FormularioState = {
  ...FORMULARIO_VACIO,
  jornada: 'ordinaria',
  frecuencia: 'mensual',
  sector: 'privado',
  periodo: '2026-11',
};

/** Casos ficticios para probar la herramienta (no son datos de personas reales). */
export const CASOS_EJEMPLO: CasoEjemplo[] = [
  {
    id: 'A',
    titulo: 'Caso A · TSS excesivo + horas extras pagadas como normales',
    descripcion:
      'Salario RD$35,000. Trabajó 20 horas extras que le pagaron a valor normal, y le descontaron AFP y SFS por encima del porcentaje legal.',
    datos: {
      ...base,
      salarioBase: '35000.00',
      brutoReportado: '38671.84',
      horasExtraRegulares: '20',
      horasExtraExceso68: '0',
      horasFeriadoDescanso: '0',
      horasNocturnas: '0',
      comisionesPactadas: '0',
      comisionesPagadas: '0',
      netoRecibido: '35316.64',
      afp: '1700.00',
      sfs: '1400.00',
      isr: '255.20',
      srl: '0',
      prestamosAutorizados: '0',
      descuentosSinSoporte: '0',
    },
  },
  {
    id: 'B',
    titulo: 'Caso B · ISR retenido dentro del tramo exento',
    descripcion:
      'Salario RD$30,000 (RD$360,000 al año, por debajo del mínimo exento). El empleador retuvo RD$1,500 de ISR.',
    datos: {
      ...base,
      salarioBase: '30000.00',
      brutoReportado: '30000.00',
      horasExtraRegulares: '0',
      horasExtraExceso68: '0',
      horasFeriadoDescanso: '0',
      horasNocturnas: '0',
      comisionesPactadas: '0',
      comisionesPagadas: '0',
      netoRecibido: '26727.00',
      afp: '861.00',
      sfs: '912.00',
      isr: '1500.00',
      srl: '0',
      prestamosAutorizados: '0',
      descuentosSinSoporte: '0',
    },
  },
  {
    id: 'C',
    titulo: 'Caso C · Pago conforme a la ley',
    descripcion:
      'Salario RD$45,000 con 10 horas extras pagadas al 135 %. AFP, SFS e ISR descontados correctamente.',
    datos: {
      ...base,
      salarioBase: '45000.00',
      brutoReportado: '48186.63',
      horasExtraRegulares: '10',
      horasExtraExceso68: '0',
      horasFeriadoDescanso: '0',
      horasNocturnas: '0',
      comisionesPactadas: '0',
      comisionesPagadas: '0',
      netoRecibido: '43740.73',
      afp: '1382.96',
      sfs: '1464.87',
      isr: '1598.07',
      srl: '0',
      prestamosAutorizados: '0',
      descuentosSinSoporte: '0',
    },
  },
];
