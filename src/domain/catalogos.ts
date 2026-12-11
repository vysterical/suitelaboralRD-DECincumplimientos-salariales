import type { FrecuenciaPago, Sector, TipoJornada } from './labor-rules-rd';

export const JORNADAS: { valor: TipoJornada; etiqueta: string; ayuda: string }[] = [
  { valor: 'ordinaria', etiqueta: 'Ordinaria', ayuda: '8 h diarias / 44 h semanales (Art. 147)' },
  { valor: 'intermitente', etiqueta: 'Intermitente', ayuda: 'Jornada de 10 h con pausas (Art. 148)' },
  { valor: 'nocturna_mixta', etiqueta: 'Nocturna / Mixta', ayuda: 'Se aplican los divisores de la jornada ordinaria' },
];

export const FRECUENCIAS: { valor: FrecuenciaPago; etiqueta: string; periodo: string }[] = [
  { valor: 'mensual', etiqueta: 'Mensual', periodo: 'mes' },
  { valor: 'quincenal', etiqueta: 'Quincenal', periodo: 'quincena' },
  { valor: 'semanal', etiqueta: 'Semanal', periodo: 'semana' },
  { valor: 'diaria', etiqueta: 'Diaria', periodo: 'día' },
];

export const SECTORES: { valor: Sector; etiqueta: string; regimenOrdinario: boolean }[] = [
  { valor: 'privado', etiqueta: 'Privado (regulado por el Código de Trabajo)', regimenOrdinario: true },
  { valor: 'publico', etiqueta: 'Sector público (Ley de Función Pública)', regimenOrdinario: false },
  { valor: 'zona_franca', etiqueta: 'Zona franca', regimenOrdinario: false },
  { valor: 'domestico', etiqueta: 'Trabajo doméstico', regimenOrdinario: false },
  { valor: 'campo', etiqueta: 'Trabajo de campo / agrícola', regimenOrdinario: false },
  { valor: 'otro', etiqueta: 'Otro régimen especial', regimenOrdinario: false },
];

export const etiquetaFrecuencia = (f: FrecuenciaPago) =>
  FRECUENCIAS.find((x) => x.valor === f)?.etiqueta ?? f;
export const etiquetaJornada = (j: TipoJornada) =>
  JORNADAS.find((x) => x.valor === j)?.etiqueta ?? j;
export const etiquetaSector = (s: Sector) => SECTORES.find((x) => x.valor === s)?.etiqueta ?? s;
